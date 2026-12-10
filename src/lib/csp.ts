// The Content-Security-Policy, in one place: next.config.ts sends it as a header (npm start, Docker), and static exports
// (STEMMA_OUTPUT=export) get it as a <meta> tag plus a _headers file for hosts that read one (Netlify, Cloudflare Pages).
// connect-src allows only the public SMART sandboxes the demo's patient-portal step talks to; nothing else leaves the browser.

export function contentSecurityPolicy({ dev = false, meta = false }: { dev?: boolean; meta?: boolean } = {}): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' https://launch.smarthealthit.org https://fhir.epic.com${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // frame-ancestors is ignored in a <meta> policy (browsers allow it only as a header)
    ...(meta ? [] : ["frame-ancestors 'none'"]),
    "upgrade-insecure-requests",
  ].join("; ");
}

export const SECURITY_HEADERS: { key: string; value: string }[] = [
  // Invite and summary data live in the URL fragment; never leak page URLs to other sites.
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];
