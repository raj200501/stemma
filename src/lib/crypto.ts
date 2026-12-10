// Browser cryptography for Stemma, built only on the Web Crypto API (no dependencies). Keys are created, used and kept on
// the device; nothing here talks to a network. Node 20+ has the same API, so the unit tests run these functions as-is.
//
//  - Passphrase keys: PBKDF2-HMAC-SHA256 (600,000 iterations, the OWASP 2023 figure) → AES-256-GCM. Used for the vault
//    (src/lib/vault.ts) and for code-locked practice links.
//  - Reply links: ECDH P-256 + HKDF-SHA256 → AES-256-GCM to the patient's public key, so only the patient's own browser can
//    read a relative's answers, whatever app or inbox the link passes through.

export const PBKDF2_ITERATIONS = 600_000;

const subtle = () => globalThis.crypto.subtle;
const enc = new TextEncoder();

type Bytes = Uint8Array<ArrayBuffer>;

export function randomBytes(n: number): Bytes {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return b;
}

export function toB64Url(bytes: Uint8Array): string {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Throws on anything that isn't base64url. */
export function fromB64Url(s: string): Bytes {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error("not base64url");
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

function concat(...parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/* ---------------------------------------------------------------- passphrase keys */

/** An AES-256-GCM key from a passphrase. The key can't be exported. */
export async function deriveKey(secret: string, salt: Uint8Array, iterations = PBKDF2_ITERATIONS): Promise<CryptoKey> {
  const base = await subtle().importKey("raw", enc.encode(secret.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return subtle().deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations }, base, { name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function aesEncrypt(key: CryptoKey, plain: Uint8Array, aad?: Uint8Array): Promise<{ iv: Bytes; ct: Bytes }> {
  const iv = randomBytes(12);
  const params: AesGcmParams = { name: "AES-GCM", iv, ...(aad ? { additionalData: aad as BufferSource } : {}) };
  const ct = new Uint8Array(await subtle().encrypt(params, key, plain as BufferSource));
  return { iv, ct };
}

/** Throws if the key is wrong or a single byte was changed (AES-GCM is authenticated). */
export async function aesDecrypt(key: CryptoKey, iv: Uint8Array, ct: Uint8Array, aad?: Uint8Array): Promise<Bytes> {
  const params: AesGcmParams = { name: "AES-GCM", iv: iv as BufferSource, ...(aad ? { additionalData: aad as BufferSource } : {}) };
  return new Uint8Array(await subtle().decrypt(params, key, ct as BufferSource));
}

/* ---------------------------------------------------------------- reply links: sealed to the patient's public key */

export interface KeyPair {
  privateJwk: JsonWebKey;
  /** Uncompressed P-256 point (65 bytes), base64url. Rides in invite links. */
  publicRaw: string;
}

export async function generateKeyPair(): Promise<KeyPair> {
  const kp = (await subtle().generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const privateJwk = await subtle().exportKey("jwk", kp.privateKey);
  const publicRaw = toB64Url(new Uint8Array(await subtle().exportKey("raw", kp.publicKey)));
  return { privateJwk, publicRaw };
}

export function importPrivateKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return subtle().importKey("jwk", jwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
}

function importPublicKey(raw: Uint8Array): Promise<CryptoKey> {
  return subtle().importKey("raw", raw as BufferSource, { name: "ECDH", namedCurve: "P-256" }, false, []);
}

const REPLY_INFO = enc.encode("stemma reply v1");

async function replyKey(privateKey: CryptoKey, otherPublic: Uint8Array, ephemeralRaw: Uint8Array, recipientRaw: Uint8Array) {
  const bits = await subtle().deriveBits({ name: "ECDH", public: await importPublicKey(otherPublic) }, privateKey, 256);
  const ikm = await subtle().importKey("raw", bits, "HKDF", false, ["deriveKey"]);
  return subtle().deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: concat(ephemeralRaw, recipientRaw), info: REPLY_INFO },
    ikm,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export const SEALED_PREFIX = "e1.";

/** Encrypts to the recipient's public key with a fresh ephemeral key: "e1.<ephemeral>.<iv>.<ciphertext>". */
export async function sealTo(recipientPublicRaw: string, plain: Uint8Array): Promise<string> {
  const recipient = fromB64Url(recipientPublicRaw);
  const eph = (await subtle().generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const ephRaw = new Uint8Array(await subtle().exportKey("raw", eph.publicKey));
  const key = await replyKey(eph.privateKey, recipient, ephRaw, recipient);
  const { iv, ct } = await aesEncrypt(key, plain, ephRaw);
  return `${SEALED_PREFIX}${toB64Url(ephRaw)}.${toB64Url(iv)}.${toB64Url(ct)}`;
}

/** Opens what sealTo made for this key pair. Throws if it was sealed to someone else or changed on the way. */
export async function openSealed(privateKey: CryptoKey, ownPublicRaw: string, sealed: string): Promise<Bytes> {
  const parts = sealed.startsWith(SEALED_PREFIX) ? sealed.slice(SEALED_PREFIX.length).split(".") : [];
  if (parts.length !== 3) throw new Error("not a sealed reply");
  const [ephRaw, iv, ct] = parts.map(fromB64Url);
  const key = await replyKey(privateKey, ephRaw, ephRaw, fromB64Url(ownPublicRaw));
  return aesDecrypt(key, iv, ct, ephRaw);
}

/* ---------------------------------------------------------------- practice links: locked with a spoken access code */

// Crockford base32: no I, L, O or U, so a code read aloud or typed from paper survives. 8 characters = 40 bits.
const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** "7KQ2-M9XD": a random 40-bit code, shown to the patient and told to the practice separately from the link. */
export function randomCode(): string {
  const chars = Array.from(randomBytes(8), (b) => CODE_ALPHABET[b & 31]).join("");
  return `${chars.slice(0, 4)}-${chars.slice(4)}`;
}

/** Forgiving input: case, spaces and dashes don't matter, and O/I/L read as 0/1/1. */
export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
}

export const LOCKED_PREFIX = "c1.";

export async function lockWithCode(code: string, plain: Uint8Array, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const salt = randomBytes(16);
  const key = await deriveKey(normalizeCode(code), salt, iterations);
  const { iv, ct } = await aesEncrypt(key, plain, salt);
  return `${LOCKED_PREFIX}${toB64Url(salt)}.${toB64Url(iv)}.${toB64Url(ct)}`;
}

/** Throws on a wrong code or a damaged link. */
export async function unlockWithCode(code: string, locked: string, iterations = PBKDF2_ITERATIONS): Promise<Bytes> {
  const parts = locked.startsWith(LOCKED_PREFIX) ? locked.slice(LOCKED_PREFIX.length).split(".") : [];
  if (parts.length !== 3) throw new Error("not a locked link");
  const [salt, iv, ct] = parts.map(fromB64Url);
  const key = await deriveKey(normalizeCode(code), salt, iterations);
  return aesDecrypt(key, iv, ct, salt);
}
