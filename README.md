<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/stemma-lockup-night-1200.png">
    <img src="public/brand/stemma-lockup-1200.png" alt="Stemma, the family health tree" width="440">
  </picture>
</h1>

<p align="center">
  <strong>Turn "it runs in the family" into who, what, and at what age, before any doctor's visit.</strong>
</p>

<p align="center">
  <a href="https://github.com/raj200501/stemma/actions/workflows/ci.yml"><img src="https://github.com/raj200501/stemma/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="https://github.com/raj200501/stemma/releases/latest"><img src="https://img.shields.io/github/v/release/raj200501/stemma?color=0E6B57" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0E6B57" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/data-encrypted%20in%20your%20browser-0E6B57" alt="Data encrypted in your browser">
</p>

<p align="center">
  <a href="https://stemmahealth.vercel.app"><strong>Live demo</strong></a> ·
  <a href="#run-it-yourself">Run it yourself</a> ·
  <a href="SECURITY.md">Security</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

Stemma is a free, open-source app for keeping your family's health history. You build a three-generation family tree, relatives answer for themselves from a text link, every answer keeps who said it and how sure they are, and you walk into your appointment with a one-page summary your doctor can use.

It's **local-first and encrypted**: your tree lives only in your browser, locked with a passphrase only you know. There's no account, no database, and no server that ever sees a family's data. You can run it on your own computer, a home server, or any static web host. 

> Stemma organizes what your family tells you. It is not a medical device, it doesn't diagnose anything, and it doesn't score risk.

<p align="center">
  <img src="docs/screenshots/tree.png" alt="A family tree in Stemma: each relative shows what's known, what's disputed and who said it" width="900">
</p>

## What it does

- **A family tree that keeps its sources.** Parents, grandparents, siblings, aunts and uncles. Every fact records who told you, when, and whether it came from a record. When two relatives disagree, both answers stay, with names.
- **Relatives answer for themselves.** Send one private link by text. They answer on their own phone: no app, no account, and "I'd rather not share" is always an option.
- **A one-page summary for your visit.** Print it, save it as a PDF, or give the practice a link or a check-in QR code. For cardiology visits, the care team's copy lists guideline family-history criteria (with their sources) for the clinician to judge.
- **Any kind of visit.** Cardiology has its own questions and clinician criteria; every other visit gets a general set (heart disease, stroke, blood pressure, cholesterol, diabetes, common cancers).
- **Into the chart.** Copy the history as chart text, or download it as a FHIR `FamilyMemberHistory` bundle.

## How your data stays private

| | |
| --- | --- |
| **Your tree** | Encrypted with your passphrase (PBKDF2-SHA256, 600,000 rounds → AES-256-GCM) before it's saved in the browser. Decrypted only in memory while unlocked. |
| **Relatives' answers** | Encrypted on the relative's phone to your tree's public key (ECDH P-256 + HKDF → AES-256-GCM). The reply link is unreadable to anyone but your unlocked tree. |
| **Links for your practice** | Locked with a fresh 8-character access code you give the front desk separately. The link alone opens nothing. |
| **Backups** | A download of the same encrypted record. It opens only with the passphrase it was made with. |
| **The server** | Serves static files and never receives a family's data. Link payloads ride after the `#`, which browsers never send. Strict Content-Security-Policy, no analytics, no third-party scripts. |

If you forget your passphrase, **nobody can recover your tree**, including us. Keep a backup file. The full threat model, including what encryption doesn't protect against, is in [SECURITY.md](SECURITY.md).

## Run it yourself

You need [Node.js](https://nodejs.org) 20.9 or newer (or Docker).

### On your computer

```bash
git clone https://github.com/raj200501/stemma.git
cd stemma
npm ci
npm run build
npm start          # → http://localhost:3000
```

That's enough to keep your own tree and print summaries. **To invite relatives**, they need to open the app too, so it has to be reachable at a public HTTPS address: use one of the options below.

### With Docker

```bash
docker compose up -d          # → http://localhost:3000
```

Or without Compose: `docker build -t stemma . && docker run -p 3000:3000 stemma`. Put it behind HTTPS (Caddy, nginx, Cloudflare Tunnel, Tailscale Funnel…) before you share links.

### On any static host (free)

Every page is static, so Stemma can be hosted as plain files:

```bash
npm run export     # → out/  (with out/_headers carrying the security headers)
```

Upload `out/` to the **root of a domain or subdomain** (not a sub-path) on Netlify, Cloudflare Pages, Vercel, GitHub Pages with a custom domain, or your own web server. Netlify and Cloudflare Pages read `out/_headers` automatically. For other servers, copy those headers into your config. For example, with Caddy:

```
stemma.example.com {
  root * /srv/stemma/out
  file_server
  header {
    Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://launch.smarthealthit.org https://fhir.epic.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
    Referrer-Policy "no-referrer"
    X-Frame-Options "DENY"
    X-Content-Type-Options "nosniff"
  }
}
```

Each [release](https://github.com/raj200501/stemma/releases) also has a ready-made `stemma-static.zip` of `out/`.

**HTTPS matters.** Browsers allow the encryption APIs only on HTTPS (or `localhost`), and whoever hosts the files controls the code your browser runs. Host it yourself, or use a host you trust.

### Settings

| Variable | What it does |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Your public address (e.g. `https://stemma.example.com`), used for link previews. Set it at build time. |

## Using it

1. **Create your tree.** Open the app, choose **Create my tree**, and pick a passphrase (a few unrelated words is strong and easy to remember). Write it down.
2. **Add what you know**, relative by relative. Unsure ages and "nobody knows" are real answers.
3. **Ask a relative directly.** Tap them, then **Ask … directly**, and text them the message. When they reply, open their link (unlock if asked) and **Add to my tree**.
4. **Before your visit**, open **Pre-visit summary**, check it, and print it, or **Make a link for the practice** and give the front desk the access code.
5. **Back up** from **Your data** beside the tree, now and then. **Lock** when you step away; closing the tab locks it too.

Want to look around first? **Explore the demo family** (Alex's made-up family, not encrypted) from the welcome screen.

## Limits, honestly

- **One browser, one tree.** There's no sync. To move to another device, download a backup and restore it there.
- **Invite links don't expire** and can't be revoked. They carry first names, relationships and your public key, never anyone's answers.
- **Patient-portal import is demo-only.** The demo connects to a public SMART on FHIR sandbox with made-up patients. Connecting real portals needs registration with each health system.
- **Clinician criteria are cardiology-only**, and they're for a clinician to judge, never advice for patients.
- **No passphrase recovery**, by design.

## Develop

```bash
npm ci
npm run dev         # http://localhost:3000
npm run lint
npm run typecheck
npm test            # unit tests (node:test + tsx), including the crypto and vault
npx playwright install chromium   # once
npx playwright test  # end-to-end, accessibility, CSP, print (builds and starts the app itself)
```

Stack: Next.js 16 (App Router, all routes static), React 19, TypeScript, Tailwind CSS v4, the Web Crypto API (no crypto dependencies), `fhirclient` (demo portal step), `qrcode`. Read `AGENTS.md` before changing Next.js code.

```
src/app/            routes: / (landing), /tree, /summary, /invite (relative), /reply, /view (care team), /practice (demo)…
src/lib/crypto.ts   passphrase keys, sealed replies, access-code links
src/lib/vault.ts    the encrypted vault format
src/lib/store.ts    the local store: vault, demo, and every tree action
src/components/     ui/, vault/ (welcome, unlock, restore), tree/, relative/, summary/, landing/…
docs/research.md    the research behind the product (also at /research)
docs/archive/       class material from the project's origins (see below)
tests/              unit tests and tests/e2e (Playwright)
```

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). Please report security problems privately, as described in [SECURITY.md](SECURITY.md).

## Where it came from

Stemma started as a student project in the TECH 5900 Product Studio course (fall 2026, New York City), by Raj Kashikar, Viha Srinivas and Unser Jaffry. The name: a *stemma* is the ancient family-tree diagram, and the mark is a pedigree couple whose line of descent becomes the Rod of Asclepius. The story of the course, the idea and the team is in [`docs/product-studio.md`](docs/product-studio.md), and the interviews, pitch decks and course material are kept in [`docs/archive/`](docs/archive/README.md).

## License

[MIT](LICENSE). Stemma comes with no warranty, and it is not medical advice.

