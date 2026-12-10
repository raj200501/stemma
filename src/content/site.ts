// src/content/site.ts — shared copy and data. Owned by P1. Change it only through DESIGN.md.
export const SITE = {
  name: "Stemma",
  descriptor: "the family health tree",
  /** Where this copy is hosted (for link previews). Set NEXT_PUBLIC_SITE_URL when you deploy. */
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  demoHref: "/tree?demo=1",
  startHref: "/tree?start=1",
  repo: "https://github.com/raj200501/stemma",
} as const;

/** The one Asclepius line (BRAND.md). It appears once on the site, in the footer brand block, and nowhere louder. */
export const BRAND_LINE =
  "Named for the stemma, the ancient family-tree diagram. The mark is the Rod of Asclepius, the Greek god of medicine: in ancient Greece, medicine was a family business.";

export const HONESTY = {
  navChip: "Open source",
  navChipShort: "Open source",
  navChipLabel: "Open source and local-first: your tree stays in your browser, encrypted",
  heroPill: "Open source · local-first · encrypted in your browser",
  heroPillShort: "Open source · encrypted in your browser", // < 640 px, so the pill stays one line
  windowBadge: "Made-up demo family",
  ribbon: "Made-up demo family. Start your own tree to keep real information encrypted.",
  ribbonPersonal: "Your tree is encrypted in this browser. Lock it when you step away. Not medical advice.",
  ribbonShared: "A family history the patient chose to share. Read-only, decrypted only in this browser. Not a diagnosis.",
  ribbonRelative: "Your answers are encrypted so only the person who asked can read them.",
  docChip: "Synthetic demo data",
  footer: "Not a medical device. Stemma doesn’t diagnose or score risk. Your tree stays in your browser, encrypted with your passphrase.",
  team: "Made by Raj Kashikar, Viha Srinivas and Unser Jaffry · Open source under the MIT License",
} as const;

// research.md l.13, l.200, l.239–243, l.344
export const STATS = [
  { id: "self-report", value: 57.6, decimals: 1, suffix: "%", bar: true,
    label: "of heart attacks in parents and siblings were caught by self-report.", source: "SWEDEN · 25,302 PEOPLE", cite: 87 },
  { id: "dad-before-55", value: 28, decimals: 0, suffix: "%", bar: true,
    label: "of offspring reports that Dad had a heart attack before 55 were confirmed by medical records.", source: "FRAMINGHAM", cite: 32 },
  { id: "relative-and-age", value: 11, decimals: 0, prefix: "~", suffix: "%", bar: true,
    label: "of positive heart family-history entries in UK primary-care records named both the relative and the age at onset.", source: "UK · 1.5M PATIENTS", cite: 89 },
  { id: "minutes", value: 2.5, decimals: 1, prefix: "<", suffix: " min", bar: false,
    label: "is what primary-care physicians spend on family history, and they discuss it in only 51% of new visits.", source: "PRIMARY CARE", cite: 117 },
] as const;
// Never: "patients are right only 28% of the time" (research §2.7). Never user counts or growth metrics.

// research.md l.13, l.219, l.243
export const PROOF_POINTS = [
  { text: "The 2024 AHA/ACC hypertrophic cardiomyopathy guideline names a three-generation family history as the standard for everyone evaluated for HCM.", cite: 72 },
  { text: "A three-generation pedigree takes 15–30 minutes by hand.", cite: 83 },
  { text: "With a guided tool, 99.8% of pedigrees met quality criteria, against under 4% of charts.", cite: 84 },
] as const;

export const FLOW = {
  viewBox: "0 0 160 90",
  nodes: [
    { id: "relative", label: "Relative", sub: "text link", icon: "Smartphone", x: 16, y: 22 },
    { id: "portal", label: "Their portal", sub: "one fact · sandbox", icon: "Link2", x: 16, y: 68 },
    { id: "tree", label: "Your tree", sub: "this browser", icon: "Network", x: 56, y: 45 },
    { id: "summary", label: "One-page summary", sub: "you review", icon: "FileText", x: 110, y: 45 },
    { id: "practice", label: "Practice", sub: "read-only link or QR", icon: "QrCode", x: 146, y: 22 },
    { id: "chart", label: "Chart", sub: "FHIR FamilyMemberHistory", icon: "Download", x: 146, y: 68 },
  ],
  edges: [
    { from: "relative", to: "tree", label: "told by Mom" },
    { from: "portal", to: "tree", label: "1 fact · sandbox" },
    { from: "tree", to: "summary", label: "you review" },
    { from: "summary", to: "practice", label: "read-only" },
    { from: "summary", to: "chart", label: "FHIR" },
  ],
  caption:
    "Relatives answer from a text link and can share one fact from their own patient portal (demo sandbox). Both feed your tree, which stays in this browser. You review a one-page summary. The practice gets a read-only link or QR code, and a FHIR FamilyMemberHistory file for the chart.",
} as const;

export const MECHANISMS = [
  { icon: "ShieldCheck", title: "Nothing stored on a server.", body: "Your tree lives in this browser, encrypted with your passphrase. There's no account and no database." },
  { icon: "Link2", title: "Links carry their own data.", body: "Everything after the # in an invite or summary link stays in the browser and is never sent to a server. Pages send no referrer." },
  { icon: "Lock", title: "A strict content security policy.", body: "Scripts load only from this site. The browser may connect only to this site and the two public FHIR sandboxes the demo uses." },
  { icon: "EyeOff", title: "No analytics, ads or data sales.", body: "No third-party scripts, no tracking, nothing to sell." },
] as const;

export const PROTOTYPE_VS_PILOT = {
  today: [
    "Encrypts your tree with your passphrase (AES-256-GCM)",
    "Keeps it only in this browser: no account, no database",
    "Encrypts relatives' answers so only your tree can read them",
    "Locks practice links with a one-time access code",
  ],
  pilot: [
    "Remember your passphrase: nobody can reset it",
    "Keep a backup file somewhere other than this device",
    "Lock the app on a shared computer",
    "Give the practice the access code separately from the link",
    "Host Stemma yourself, or use a host you trust",
  ],
  refusal: "There's no such thing as “HIPAA certified”, so we'll never say it.",
} as const;

/** "Questions you could ask" on the patient's summary (and the Clearing's page). Generic: never a recommendation. */
export const PATIENT_QUESTIONS = [
  "Does my family history change which tests I should have?",
  "Should anyone else in my family be checked?",
  "Would it help to see a genetic counselor?",
  "Is there anything I should ask my relatives before my next visit?",
] as const;

export const NEVER = [
  "Sell or rent your data, or share it with insurers, employers, advertisers or brokers.",
  "Show patients risk scores or alerts.",
  "Call this “HIPAA certified”. No such certification exists.",
  "Call a portal fact “verified”. It's labeled “from a portal record”.",
] as const;

export const FDA_LINE = {
  text: "Why two versions? Under the FDA's 2026 guidance, recommendations shown to patients count as a medical device. So guideline criteria appear only on the care-team page, for a clinician to judge.",
  cite: 95,
} as const;

// research.md l.7, l.62. The PA line on today's site is NOT verbatim in research.md, so it's excluded until it's verified in Team Hub.
export const INTERVIEWS = {
  base: "21 interviews · 15 patients · 2 PAs · an ER doctor · a genetics counselor · an internist · an RN",
  quote: { text: "There has to be a human in the loop to make the judgment about what matters.", who: "Genetics counselor, interviewed by Team 709" },
  learnedTitle: "What we learned (paraphrased from interview notes)",
  learned: [
    { text: "Knowing “heart disease” was in the family was much less useful than knowing exactly what happened and when.", who: "Patient with palpitations" },
    { text: "Family history from Epic, a chatbot and paper forms is typed into a pedigree tool by hand, one relative at a time.", who: "Genetics counselor" },
    { text: "In the ER, a flagged, scannable summary is more realistic than a full chart review.", who: "Emergency medicine doctor" },
  ],
} as const;

// Words from the question cards in src/lib/packs/choices.ts (cardiology and general), display only
export const CHIP_EXAMPLES = [
  "Heart attack", "Stent", "Bypass surgery", "Angina", "AFib", "Pacemaker", "Cardiac arrest", "ICD",
  "Sudden death", "Cardiomyopathy", "Long QT", "Brugada", "Unexplained fainting", "Very high cholesterol",
  "Aortic aneurysm", "Stroke or TIA", "High blood pressure", "Diabetes", "Breast cancer", "Colon or rectal cancer",
  "Ovarian cancer", "Not sure", "I'd rather not share",
] as const;

export const FAQ = [
  { q: "Is this a medical device?", a: "No. It organizes what your family reports, with sources. It doesn't diagnose or score risk. Guideline criteria appear only on the care-team page, for a clinician to judge." },
  { q: "Where is my data stored?", a: "Only in your browser, encrypted with a passphrase only you know (AES-256-GCM). Invite, reply and summary links carry their data after the #, which browsers never send to a server, and replies and practice links are encrypted too. There's no account and no database." },
  { q: "Is it HIPAA compliant?", a: "There's no such thing as HIPAA certification. Stemma is software you run for your own family, and your tree never reaches the people who made it. If you host it for others, check what applies to you." },
  { q: "Does the patient-portal connection really work?", a: "In the demo family, yes: a real SMART on FHIR sign-in against a public sandbox with made-up patients. Real families' invites don't offer it yet, because connecting a real portal needs registration with each health system." },
  { q: "What if a relative says no?", a: "Then that's the answer. “Chose not to share” shows on the tree and the summary, and only that person can decline for themselves." },
  { q: "What does it cost?", a: "Nothing. Stemma is free, open-source software under the MIT License. You can run it on your own computer or any web host. No ads, and no data to sell." },
  { q: "What if I forget my passphrase?", a: "Nobody can recover it, including the people who made Stemma. That's what keeps your tree private. Keep the passphrase somewhere safe, and download an encrypted backup now and then." },
  { q: "Why cardiology?", a: "It's where clinician criteria start, because cardiology guidelines need the most detail: which relative, which side of the family and what age. Patients can use Stemma for any doctor's visit. They pick the visit type and the questions change with it: heart questions for cardiology, and a general set (heart disease, stroke, blood pressure, cholesterol, diabetes and common cancers) for any other visit. Only cardiology's care-team page adds guideline criteria; for other visits it lists the facts and the gaps, with no criteria applied." },
  { q: "Why not just a form?", a: "Forms flatten “I think it was 58?” into a checkbox. We keep who said it, how they know and what nobody knows yet, and relatives answer for themselves." },
] as const;
