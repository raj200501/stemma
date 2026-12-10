// `npm run export`: static files in out/ for any static host, with a _headers file carrying the security headers
// (Netlify and Cloudflare Pages read it; for nginx or Caddy, see README). Cross-platform: no shell env syntax.
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { contentSecurityPolicy, SECURITY_HEADERS } from "../src/lib/csp";

const root = path.join(__dirname, "..");
const build = spawnSync("npx", ["next", "build"], {
  cwd: root,
  shell: process.platform === "win32", // npx is npx.cmd there, which Node runs only through a shell
  stdio: "inherit",
  env: { ...process.env, STEMMA_OUTPUT: "export", NEXT_TELEMETRY_DISABLED: "1" },
});
if (build.status !== 0) process.exit(build.status ?? 1);

const headers = [`Content-Security-Policy: ${contentSecurityPolicy()}`, ...SECURITY_HEADERS.map((h) => `${h.key}: ${h.value}`)];
writeFileSync(path.join(root, "out", "_headers"), `/*\n${headers.map((h) => `  ${h}`).join("\n")}\n`);
console.log("\nStatic site written to out/ (with out/_headers). Serve it from the root of a domain or subdomain over HTTPS.");
