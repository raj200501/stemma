## What changed and why

<!-- A short description. Link the issue if there is one. -->

## Checklist

- [ ] `npm run lint && npm run typecheck && npm test` pass
- [ ] UI changes: the end-to-end suite passes against a production build (`npx playwright test`)
- [ ] No family data leaves the browser: no analytics, telemetry, error reporting or third-party scripts
- [ ] A family's own tree is still written only through the vault
- [ ] Changes to `src/lib/crypto.ts` or `src/lib/vault.ts` have tests and a note in `SECURITY.md`
- [ ] Tests, screenshots and examples use made-up data only

See [CONTRIBUTING.md](https://github.com/raj200501/stemma/blob/HEAD/CONTRIBUTING.md) for the ground rules.
