import type { NextConfig } from "next";
import { contentSecurityPolicy, SECURITY_HEADERS } from "./src/lib/csp";

const isDev = process.env.NODE_ENV === "development";

// How the app is built (see README, "Run it yourself"):
//   (unset)     `npm start`: a Node server that sends the security headers below
//   standalone  the Docker image: the same server, packaged small
//   export      static files in out/ for any static host. Headers can't be set from here, so the CSP is also a <meta> tag
//               and `npm run export` writes out/_headers (Netlify, Cloudflare Pages); see README for nginx and Caddy.
const raw = process.env.STEMMA_OUTPUT;
if (raw && raw !== "standalone" && raw !== "export") throw new Error(`STEMMA_OUTPUT must be "standalone" or "export", not "${raw}"`);
const output = raw as "standalone" | "export" | undefined;

const nextConfig: NextConfig = {
  ...(output ? { output } : {}),
  ...(output === "export"
    ? { trailingSlash: true } // /tree/index.html: works on every static host
    : {
        async headers() {
          return [{ source: "/:path*", headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy({ dev: isDev }) }, ...SECURITY_HEADERS] }];
        },
      }),
};

export default nextConfig;
