// Encryption: sealed reply links, code-locked practice links and the passphrase vault.
// Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { generateKeyPair, importPrivateKey, lockWithCode, normalizeCode, openSealed, randomCode, sealTo, unlockWithCode } from "../src/lib/crypto";
import { demoTree } from "../src/lib/demo";
import { createVault, openVault, parseVaultFile, rekeyVault, reopenVault, WrongPassphraseError } from "../src/lib/vault";

const FAST = 100_000; // the minimum the vault accepts; production uses 600,000
const bytes = (s: string) => new TextEncoder().encode(s);
const text = (b: Uint8Array) => new TextDecoder().decode(b);

test("a sealed reply opens only with the recipient's private key", async () => {
  const alex = await generateKeyPair();
  const other = await generateKeyPair();
  const sealed = await sealTo(alex.publicRaw, bytes("Grandpa Luis: atrial fibrillation, 69"));
  assert.match(sealed, /^e1\.[\w-]+\.[\w-]+\.[\w-]+$/);
  assert.ok(!sealed.includes("Luis"));
  assert.equal(text(await openSealed(await importPrivateKey(alex.privateJwk), alex.publicRaw, sealed)), "Grandpa Luis: atrial fibrillation, 69");
  await assert.rejects(openSealed(await importPrivateKey(other.privateJwk), other.publicRaw, sealed));
});

test("a sealed reply that was changed on the way is rejected", async () => {
  const alex = await generateKeyPair();
  const sealed = await sealTo(alex.publicRaw, bytes("no history"));
  const [head, eph, iv, ct] = sealed.split(".");
  const flipped = `${head}.${eph}.${iv}.${ct.slice(0, -2)}${ct.slice(-2) === "AA" ? "AB" : "AA"}`;
  await assert.rejects(openSealed(await importPrivateKey(alex.privateJwk), alex.publicRaw, flipped));
  await assert.rejects(openSealed(await importPrivateKey(alex.privateJwk), alex.publicRaw, "e1.nope"));
});

test("every reply uses a fresh ephemeral key, so the same answers never look alike", async () => {
  const alex = await generateKeyPair();
  const a = await sealTo(alex.publicRaw, bytes("same"));
  const b = await sealTo(alex.publicRaw, bytes("same"));
  assert.notEqual(a, b);
});

test("access codes: 8 Crockford characters, read back forgivingly", () => {
  for (let i = 0; i < 50; i++) assert.match(randomCode(), /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
  assert.equal(normalizeCode(" 7kq2-m9xd "), "7KQ2M9XD");
  assert.equal(normalizeCode("O1lI"), "0111");
});

test("a code-locked practice link opens with the code, typed any reasonable way, and not without it", async () => {
  const locked = await lockWithCode("7KQ2-M9XD", bytes("summary"), FAST);
  assert.match(locked, /^c1\./);
  assert.equal(text(await unlockWithCode("7kq2 m9xd", locked, FAST)), "summary");
  await assert.rejects(unlockWithCode("7KQ2-M9XE", locked, FAST));
});

test("a vault opens with its passphrase only, and holds no readable names", async () => {
  const { file, session } = await createVault("correct horse battery staple", demoTree(), FAST);
  const raw = JSON.stringify(file);
  for (const name of ["Alex", "Grandpa Luis", "Atrial fibrillation", "Uncle Dev"]) assert.ok(!raw.includes(name), name);
  const parsed = parseVaultFile(raw);
  assert.ok(parsed);
  const opened = await openVault(parsed, "correct horse battery staple");
  assert.equal(opened.content.tree.patientName, "Alex");
  assert.equal(opened.content.tree.synthetic, false, "a vault tree is never labeled as demo data");
  assert.equal(opened.content.keys.publicRaw, session.content.keys.publicRaw);
  await assert.rejects(openVault(parsed, "wrong horse"), WrongPassphraseError);
});

test("weakened KDF settings in a vault file are refused, or break decryption", async () => {
  const { file } = await createVault("correct horse battery staple", demoTree(), FAST);
  assert.equal(parseVaultFile({ ...file, kdf: { ...file.kdf, iterations: 1 } }), null);
  assert.equal(parseVaultFile({ ...file, format: "other" }), null);
  assert.equal(parseVaultFile("not json"), null);
  // a plausible but different iteration count is bound into the ciphertext (AAD), so it fails to open
  await assert.rejects(openVault({ ...file, kdf: { ...file.kdf, iterations: FAST + 1 } }, "correct horse battery staple"));
});

test("a new passphrase keeps the tree and the reply keys; the old passphrase stops working", async () => {
  const { session } = await createVault("first passphrase here", demoTree(), FAST);
  const { file } = await rekeyVault(session, "second passphrase here", FAST);
  const opened = await openVault(file, "second passphrase here");
  assert.equal(opened.content.keys.publicRaw, session.content.keys.publicRaw);
  await assert.rejects(openVault(file, "first passphrase here"), WrongPassphraseError);
  assert.equal(await reopenVault(session, file), null, "another tab with the old key locks instead of reading");
});
