# Security

Stemma holds one of the most private things a family has. This page explains exactly how it protects that data, what it can't protect against, and how to report a problem.

## Reporting a vulnerability

Please **don't open a public issue**. Use GitHub's private reporting instead: **Security → Report a vulnerability** on this repository. Include steps to reproduce and the version (see `package.json`). We'll reply as soon as we can, fix confirmed issues, and credit you if you'd like.

## Design in one paragraph

Stemma is a static web app. Every page is plain files; there is no backend, account or database. A family's tree is encrypted in the browser with a key derived from a passphrase, stored in `localStorage`, and decrypted only into the memory of an open tab. Data that has to travel between people (invites, replies, summaries for a practice) travels inside links, after the `#`, which browsers never send to a server. Replies and practice links are encrypted.

## Cryptography

Everything uses the browser's Web Crypto API (`src/lib/crypto.ts`, `src/lib/vault.ts`). There are no third-party crypto libraries.

| What | How |
| --- | --- |
| **Vault key** | PBKDF2-HMAC-SHA256, 600,000 iterations, 16-byte random salt → non-extractable AES-256-GCM key. Passphrases must be at least 10 characters. |
| **Vault record** (`fht:vault:v1`, also the backup file) | AES-256-GCM with a fresh 12-byte IV on every save. The format, version, iteration count and salt are bound in as additional authenticated data, so they can't be swapped for weaker values. |
| **Reply key pair** | ECDH P-256, generated with the vault; the private key is stored only inside the encrypted vault. Invite links carry the public key. |
| **Reply links** (`/reply#e1.…`) | A fresh ephemeral ECDH key per reply → shared secret → HKDF-SHA256 (salt: both public keys; info `stemma reply v1`) → AES-256-GCM, with the ephemeral key as additional data. |
| **Practice links** (`/view#c1.…`) | A random 8-character Crockford base32 access code (40 bits) → PBKDF2-HMAC-SHA256, 600,000 iterations, random salt → AES-256-GCM. The code is shown to the patient and given to the practice separately from the link. |

## What it protects against

- **Someone who gets a copy of the browser's storage or a backup file** (a stolen laptop, a synced profile, a cloud drive) but not the passphrase. Offline guessing has to run PBKDF2 at 600,000 iterations per guess.
- **A reply link seen by anyone else** (in a chat log, an email, a screenshot). It can only be read by the tree it was made for.
- **A practice link seen without its code.** It's useless without the code. The code is 40 bits behind 600,000 PBKDF2 iterations, which makes guessing it impractical for anyone without serious hardware; treat it like a one-time door code, not a password.
- **The host.** The server never receives family data (link data stays after the `#`, and pages send no referrer).
- **Other sites and injected scripts.** A strict Content-Security-Policy allows scripts only from the app's own origin and network requests only to itself and the two public FHIR sandboxes the demo uses. No analytics or third-party scripts.

## What it does not protect against

- **A malicious or compromised host.** Like every web app, Stemma runs whatever code the server sends. A host that serves altered JavaScript could read a tree as you unlock it. Run Stemma yourself, or use a host you trust, and pin a release.
- **A compromised device.** Malware or a hostile browser extension on an unlocked device can read what you can read.
- **A weak or shared passphrase.** Use several unrelated words, and don't reuse a passphrase from elsewhere.
- **Invite links.** They're not encrypted. They carry the patient's first name, relatives' names as the patient labels them, relationships, the kind of visit, and the public reply key, never anyone's answers. They don't expire and can't be revoked.
- **Losing your passphrase.** There is deliberately no recovery. Keep a backup file and the passphrase somewhere safe.
- **The demo family.** It's made-up and stored unencrypted. Don't type real information into the demo.
- **Metadata** such as when you used the app, which a host's ordinary access logs can show (page loads, not family data).

## Deploying safely

- Serve over **HTTPS**. Browsers allow Web Crypto only in secure contexts (HTTPS or `localhost`).
- Keep the security headers (`npm start` and the Docker image send them; `npm run export` writes `out/_headers`). See the README for other servers.
- Host at the **root** of a domain or subdomain, so no other app shares the origin (and its `localStorage`).
- Rebuild with dependency updates from new releases.

## Not a medical device

Stemma organizes what a family reports, with sources. It doesn't diagnose, score risk, or show patients recommendations. Guideline criteria appear only on the care team's copy, for a clinician to judge. There is no such thing as "HIPAA certified" software, and Stemma doesn't claim it. If you run Stemma for other people, check which privacy laws apply to you.
