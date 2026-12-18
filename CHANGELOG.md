# Changelog

## Unreleased

### Added

- **"History unavailable" for a relative who can't be known.** A switch in *Edit details* marks a biological relative whose health history can't be known (you were adopted or donor-conceived, or don't know who they are). The tree and the summary say "History unavailable" instead of "Not asked yet", the care team's list reads "history unavailable" instead of "unknown", and the FHIR export uses `dataAbsentReason` `subject-unknown` with a note. This was planned in the research (§3.3: "an explicit 'biological history unavailable' line, never a blank") and the MVP spec. Anything someone does report later still counts as usual.

## 1.0.0 (2026-12-10)

The first open-source release: Stemma becomes software any family can run themselves, with their data encrypted on their own device.

### Added

- **Encrypted vault.** A family's tree is encrypted with a passphrase (PBKDF2-SHA256 at 600,000 iterations → AES-256-GCM) and stored only in the browser. Welcome, setup, unlock and restore screens; a **Lock** button; the key lives only in the open tab's memory.
- **Encrypted backups.** Download the vault as a `.stemma` file and restore it in any browser with its passphrase. Change your passphrase without breaking invites already sent.
- **End-to-end encrypted replies.** Invites carry the tree's public key; a relative's answers are encrypted on their phone (ECDH P-256 + HKDF → AES-256-GCM), so only the patient's unlocked tree can read the reply link.
- **Code-locked practice links.** A link for the practice opens only with a fresh 8-character access code, shown to the patient and given to the front desk separately.
- **Self-hosting.** `npm start`, a Dockerfile and Compose file, and `npm run export` for static hosts (with a `_headers` file and a `<meta>` CSP).
- `SECURITY.md` (threat model and private reporting), `CONTRIBUTING.md`, MIT `LICENSE`, and CI.

### Changed

- The made-up demo family is now opt-in ("Explore the demo family"), kept apart from your own tree and never encrypted.
- The patient-portal step (a public SMART on FHIR sandbox with made-up patients) appears only in the demo.
- Trees saved by earlier versions in plain `localStorage` can be encrypted into a vault from the welcome screen.
- Copy across the site now describes self-hosted, local-first software instead of a startup prototype.

### Removed

- The `/pilot` and `/for-practices` pages and the startup material on How it works (pilot pricing, business model, BAAs). The pages, pitch decks, slides, demo renders and course documents are kept in `docs/archive/`.
