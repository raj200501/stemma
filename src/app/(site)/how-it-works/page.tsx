import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { ArrowRight, Building, Link2, Smartphone, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import SummaryDocument from "@/components/SummaryDocument";
import { DEMO, report } from "@/components/content/demoFamily";
import { Finding } from "@/components/content/Finding";
import { PageHero } from "@/components/content/PageHero";
import { ProductSteps } from "@/components/content/ProductSteps";
import { renderResearch } from "@/components/content/researchHtml";
import { ResponsiveTable } from "@/components/content/ResponsiveTable";
import { SubNav } from "@/components/content/SubNav";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Container } from "@/components/ui/Container";
import { FlowDiagram } from "@/components/ui/FlowDiagram";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SourceChip } from "@/components/ui/SourceChip";
import { FLOW, SITE } from "@/content/site";

export const metadata: Metadata = {
  title: "How it works",
  description: "How Stemma works in four steps, then the research behind each choice: where data lives, patient portals and clinical criteria.",
};

// Every string below is fact-checked against docs/research.md (five research tracks, October 2026). The arrays and the
// prose are verbatim from the pre-revamp page; tests/fixtures/how-it-works-facts.json + site.spec.ts keep it that way.

const bottomLine = [
  {
    k: "The problem is measurable",
    v: "Self-reports caught only 57.6% of heart attacks in parents and siblings (25,302 Swedes, 2026). Only 28% of offspring reports that Dad had a heart attack before 55 were confirmed by records (Framingham). Only about 11% of positive heart family-history entries in UK primary-care records named both the relative and the age at onset.",
    cite: [87, 32, 89],
  },
  {
    k: "Guided trees fix the structure",
    v: "With MeTree, a guided side-of-family tool, 99.8% of pedigrees met quality criteria, against under 4% of chart records. Lineage was recorded for 100% of relatives, against 28.4%.",
    cite: [84],
  },
  {
    k: "MyChart works for one fact, not the whole history",
    v: "A free, read-only Epic app can reach a relative's own problem list. Epic's family-history API isn't part of USCDI, so each health system must approve it by hand. A portal date can be when a problem was listed, not diagnosed.",
    cite: [5, 7, 10, 8],
  },
  {
    k: "Alerts go to the clinician, never the patient",
    v: "Under FDA's January 2026 decision-support guidance, recommendations shown to patients make software a device. Clinician alerts stay outside device rules when they're rule-based, cite the guideline and show every source and gap.",
    cite: [95],
  },
] as const;
const finding = (k: string) => bottomLine.find((b) => b.k === k)!;


const criteria = [
  ["Early heart disease (heart attack, stent, bypass, angina)", "Parent or sibling", "Men < 55, women < 65", "ACC/AHA 2018; 2026 dyslipidemia"],
  ["Very high cholesterol / familial hypercholesterolemia", "First- or second-degree", "Any age", "Dutch Lipid Clinic, Simon Broome; ACC/AHA 2026"],
  ["Cardiomyopathy (HCM, DCM)", "Parent or sibling, or 2+ relatives", "Any age", "AHA/ACC 2024; ESC 2025"],
  ["Aortic aneurysm or dissection", "Parent or sibling", "Any age", "ACC/AHA 2022"],
  ["Named inherited arrhythmia (long QT, Brugada, CPVT)", "First- or second-degree", "Any age", "Diagnostic criteria (score not computed)"],
  ["Sudden unexplained death or cardiac arrest", "Any relative", "Before 40", "APHRS/HRS 2020"],
  ["Atrial fibrillation in a relative", "—", "—", "No verified criterion: shown as “also noted”"],
];



const roles = [
  {
    label: "Patient · free",
    icon: UserRound,
    steps: [
      "Gets the link with the practice’s new-patient paperwork.",
      "Builds the tree by side of family, with guided questions for their visit (heart questions for cardiology).",
      "Invites relatives once there’s something useful to show.",
      "Reviews, then prints or shares the summary.",
    ],
  },
  {
    label: "Relative · free, no account",
    icon: Smartphone,
    steps: [
      "Opens a single-purpose link and sees who asked and why.",
      "Answers for themself, or declines. Only they can decline.",
      "Optionally logs into their own MyChart and ticks one fact.",
      "Adds what they know about their own parents and siblings.",
    ],
  },
  {
    label: "Practice · pays",
    icon: Building,
    steps: [
      "Gets one page: guideline criteria matched, then gaps and conflicts.",
      "Sees every fact with who said it and when.",
      "Decides what matters. A “reviewed by clinician” state locks the version in the chart.",
    ],
  },
];


const SECTIONS = [
  { id: "product", label: "The product" },
  { id: "data", label: "Where data goes" },
  { id: "portals", label: "Patient portals" },
  { id: "clinical", label: "Clinical criteria" },
] as const;

/** A page band under the sticky sub-nav: anchors land below both navs. */
function Band({ id, tone = "paper", children, className }: { id: string; tone?: "paper" | "white"; children: ReactNode; className?: string }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      data-theme="paper"
      data-nav-theme="paper"
      className={cn("scroll-mt-16 py-20 text-fg lg:py-28", tone === "white" ? "bg-white" : "bg-paper", className)}
    >
      <Container>{children}</Container>
    </section>
  );
}

/** Hero aside: the five research tracks behind the page, each linking into the write-up. */
function ResearchTracks() {
  const sources = renderResearch(readFileSync(path.join(process.cwd(), "docs", "research.md"), "utf8")).sources;
  const tracks = [
    { label: "MyChart and EHR connections", href: "/research#16-how-a-mychart-connection-would-really-work" },
    { label: "Privacy and compliance", href: "/research#2-privacy-and-compliance" },
    { label: "Clinical content", href: "/research#3-clinical-content" },
    { label: "Business model", href: "/research#4-business" },
    { label: "Free hosting, and what changes in a pilot", href: "/research#15-where-data-lives-at-each-stage" },
  ];
  return (
    <div className="mx-auto max-w-[30rem] lg:mr-0">
      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-paper px-6 py-4">
          <p className="font-mono text-eyebrow text-fg-2 uppercase">The research</p>
          <p className="font-mono text-eyebrow text-fg-3 uppercase tabular-nums">{sources} numbered sources</p>
        </div>
        <ol>
          {tracks.map((t, i) => (
            <li key={t.href} className="border-b border-line last:border-b-0">
              <a
                href={t.href}
                className="group flex min-h-14 items-center gap-4 px-6 py-3 transition-colors duration-(--dur-hover) hover:bg-paper focus-visible:-outline-offset-2"
              >
                <span className="font-mono text-caption text-brand tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1 text-ui font-medium text-fg">{t.label}</span>
                <ArrowRight aria-hidden className="size-4 text-fg-3 transition-transform duration-(--dur-hover) group-hover:translate-x-0.5 group-hover:text-brand" />
              </a>
            </li>
          ))}
        </ol>
        <p className="border-t border-line bg-paper px-6 py-3.5 text-small text-fg-2">Each track was fact-checked against primary sources by an independent reviewer.</p>
      </div>
    </div>
  );
}

function SubHeading({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={cn("text-title font-strong text-fg", className)}>{children}</h3>;
}

function Note({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("max-w-[68ch] text-small text-fg-2", className)}>{children}</p>;
}

export default function HowItWorks() {
  const dev = report("r-dev-record");
  return (
    <main id="main">
      <PageHero
        eyebrow="How it works"
        title="How it works, and how it would really work."
        underline="really"
        lead="The product in four steps, then the research behind each choice: where data lives, patient portals and clinical criteria."
        aside={<ResearchTracks />}
      >
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button href={SITE.demoHref} size="lg" iconRight={<ArrowRight />} className="max-sm:w-full">
            Try the demo family
          </Button>
          <Button href="/research" variant="link" size="lg" iconRight={<ArrowRight />}>
            Read the full research
          </Button>
        </div>
      </PageHero>

      <div className="relative">
        <SubNav items={SECTIONS} label="Sections on this page" className="px-4" />

        {/* 1. The product */}
        <Band id="product" tone="white" className="pt-24 lg:pt-32">
          <SectionHeading
            id="product-title"
            eyebrow="The product"
            title="The product in four steps."
            lead="Alex’s family is made up. Each step below is a piece of the real app, with the same people and the same answers."
          />
          <ProductSteps className="mt-12" patientDoc={<SummaryDocument tree={DEMO} audience="patient" headingLevel={4} />} />

          <div className="mt-24">
            <Reveal className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <SubHeading className="font-display text-display-m font-book">Who does what</SubHeading>
              <p className="max-w-[40ch] text-body text-fg-2">Three people, three different jobs. Only one of them pays.</p>
            </Reveal>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {roles.map((r) => (
                <li key={r.label} className="flex min-w-0 flex-col rounded-lg border border-line bg-paper p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-sm border border-line bg-surface text-brand shadow-xs">
                      <r.icon className="size-5" strokeWidth={1.75} />
                    </span>
                    <p className="font-mono text-eyebrow text-fg-2 uppercase">{r.label}</p>
                  </div>
                  <ol className="mt-5 flex flex-col gap-3 border-t border-line pt-5">
                    {r.steps.map((s, i) => (
                      <li key={s} className="flex gap-3 text-body text-fg-2">
                        <span aria-hidden className="mt-px font-mono text-caption text-fg-3 tabular-nums">
                          {i + 1}
                        </span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-24">
            <SubHeading className="font-display text-display-m font-book">Why it&rsquo;s built this way</SubHeading>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {[finding("The problem is measurable"), finding("Guided trees fix the structure")].map((b) => (
                <Finding key={b.k} title={b.k} cite={b.cite}>
                  {b.v}
                </Finding>
              ))}
            </div>
          </div>
        </Band>

        {/* 2. Where data goes */}
        <Band id="data">
          <SectionHeading
            id="data-title"
            eyebrow="Where data goes"
            title="Where the data lives."
            lead="Your tree never leaves your browser. Links carry their own data after the #, and the practice gets a read-only copy."
          />
          <div className="mt-12 rounded-xl border border-line bg-surface p-5 shadow-sm sm:p-8 lg:px-12 lg:py-10 xl:px-24">
            <FlowDiagram {...FLOW} />
          </div>
          <div className="mt-16 flex max-w-[68ch] flex-col gap-4 text-body text-fg-2">
            <SubHeading>Encrypted on your device</SubHeading>
            <p>
              Your tree is encrypted with your passphrase (AES-256-GCM) before it&rsquo;s saved in this browser, and it&rsquo;s decrypted only in memory
              while you use it. A relative&rsquo;s reply is encrypted on their phone to your tree&rsquo;s key, and a practice link opens only with an
              access code you give the front desk. There&rsquo;s no server that ever sees a family&rsquo;s data, so there&rsquo;s nothing to breach.
            </p>
            <p>
              <Button href="/privacy" variant="link" iconRight={<ArrowRight />}>
                The full security model
              </Button>
            </p>
          </div>
        </Band>

        {/* 3. Patient portals */}
        <Band id="portals" tone="white">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <SectionHeading
                id="portals-title"
                eyebrow="Patient portals"
                title="One fact from a relative’s own portal."
                lead="A relative can sign in to their own patient portal and tick one condition to share. Everything else is discarded on that page."
              />
            </div>
            <div className="flex min-w-0 flex-col gap-4 lg:col-span-7 lg:pt-10">
              {[finding("MyChart works for one fact, not the whole history")].map((b) => (
                <Finding key={b.k} title={b.k} cite={b.cite}>
                  {b.v}
                </Finding>
              ))}
              <figure className="rounded-lg border border-line bg-paper p-5 sm:p-6">
                <figcaption className="font-mono text-eyebrow text-fg-3 uppercase">How a shared fact reads (demo)</figcaption>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-line bg-surface px-4 py-3 shadow-xs">
                  <span className="text-ui font-strong text-fg">
                    Uncle Dev · {dev.condition}, age {dev.ageAtOnset}
                  </span>
                  <SourceChip kind="record" date={dev.record?.recordedDate} />
                </div>
                <p className="mt-4 flex items-start gap-2 text-small text-fg-2">
                  <Link2 aria-hidden className="mt-0.5 size-4 shrink-0 text-record" strokeWidth={2} />
                  <span>
                    Labeled &ldquo;from a portal record&rdquo; with &ldquo;on problem list since 2009&rdquo;, never &ldquo;verified&rdquo;: a record date is
                    often when a problem was added to the list, not when it was diagnosed.
                  </span>
                </p>
              </figure>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <Button href="/privacy#mychart" variant="link" iconRight={<ArrowRight />}>
                  How the portal demo works
                </Button>
                <Button href="/research#16-how-a-mychart-connection-would-really-work" variant="link" iconRight={<ArrowRight />}>
                  The research on MyChart
                </Button>
              </div>
            </div>
          </div>
        </Band>


        {/* 5. Clinical criteria */}
        <Band id="clinical" tone="white">
          <SectionHeading
            id="clinical-title"
            eyebrow="Clinical criteria"
            title="What the cardiologist sees"
            lead="Guideline family-history criteria appear only on the care-team page, for a clinician to judge. The patient sees facts, gaps and questions."
          />
          <div className="mt-12 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4 lg:self-start lg:sticky lg:top-36">
              {[finding("Alerts go to the clinician, never the patient")].map((b) => (
                <Finding key={b.k} title={b.k} cite={b.cite} className="h-auto">
                  {b.v}
                </Finding>
              ))}
            </div>
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
              <Note className="text-body">
                Family-history criteria named in current guidelines. The app matches what was reported against these and lists them for the clinician to
                interpret. It never computes a risk score and never shows these to the patient as a recommendation. Only cardiology&rsquo;s criteria are
                built. For any other visit type the care-team page applies no criteria: it lists what was reported and the gaps.
              </Note>
              <ResponsiveTable
                caption="Family-history criteria in current guidelines"
                columns={[{ label: "Pattern in a relative" }, { label: "Who counts" }, { label: "Cutoff" }, { label: "Basis" }]}
                rows={criteria.map((r) => ({ head: r[0], cells: r.slice(1) }))}
              />
              <Button href="/practice" variant="link" iconRight={<ArrowRight />} className="self-start">
                Open the care-team view
              </Button>
            </div>
          </div>
        </Band>


      </div>

      <section aria-labelledby="hiw-cta" data-theme="paper" data-nav-theme="paper" className="aurora grain border-t border-line py-20 text-fg lg:py-28">
        <Container className="flex flex-col items-start gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="hiw-cta" className="max-w-[18ch] font-display text-display-l font-book text-fg">
              See it with the demo family.
            </h2>
            <p className="mt-4 max-w-[52ch] text-lead text-fg-2">Alex, Mom, Uncle Dev and the rest are made up. Every screen is the real app.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button href={SITE.demoHref} size="lg" iconRight={<ArrowRight />}>
              Try the demo family
            </Button>
            <Button href={SITE.startHref} variant="link" size="lg" iconRight={<ArrowRight />}>
              Start your own tree
            </Button>
          </div>
        </Container>
      </section>
    </main>
  );
}
