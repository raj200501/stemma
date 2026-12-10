import { HONESTY } from "@/content/site";

export type RibbonVariant = "demo" | "personal" | "shared" | "relative";

const TEXT: Record<RibbonVariant, string> = {
  demo: HONESTY.ribbon,
  personal: HONESTY.ribbonPersonal,
  shared: HONESTY.ribbonShared,
  relative: HONESTY.ribbonRelative,
};

/** The notice on app routes, /invite and /view: the demo warning, or (a family's own tree) what keeps it private.
 *  Render it inside <header> so axe's `region` rule passes. */
export function HonestyRibbon({ variant = "demo" }: { variant?: RibbonVariant }) {
  return (
    <div role="note" className="flex min-h-8 items-center justify-center bg-mist px-4 py-1.5 text-left text-caption text-ink-2 sm:text-center print:hidden">
      <p className="flex items-baseline gap-2">
        <span aria-hidden className="relative -top-px inline-block size-1.5 shrink-0 rounded-full bg-evergreen-600" />
        <span>{TEXT[variant]}</span>
      </p>
    </div>
  );
}
