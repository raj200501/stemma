# Contributing

Thanks for helping. Stemma holds families' health histories, so a few rules matter more than usual.

## Ground rules

- **Never send family data anywhere.** No analytics, telemetry, error reporting or third-party scripts. A family's data leaves the browser only inside a link the user chooses to send.
- **Keep it encrypted.** A family's own tree must only ever be written through the vault (`src/lib/store.ts` → `src/lib/vault.ts`). Only the made-up demo family may be stored in plain text.
- **No patient-facing advice.** Guideline criteria belong on the care team's copy only. Don't add risk scores, alerts or recommendations for patients, and never call anything "verified", "diagnosed" or "HIPAA certified".
- **Use the Web Crypto API.** Don't add cryptography dependencies, and don't weaken parameters. Changes to `src/lib/crypto.ts` or `src/lib/vault.ts` need tests and a note in `SECURITY.md`.
- **Use made-up data** in tests, screenshots and issues. Never real health information.

## Workflow

```bash
npm ci
npm run dev
npm run lint && npm run typecheck && npm test
```

For UI changes, also run the end-to-end suite against a production build (see the README). Read `AGENTS.md` before writing Next.js code: this project uses Next.js 16, whose APIs differ from older versions.

Open a pull request with a short description of what changed and why. For security issues, don't open a pull request or issue: follow [SECURITY.md](SECURITY.md).
