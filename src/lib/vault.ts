// The vault: a family's tree, encrypted with a passphrase only they know, kept in this browser's localStorage.
// The passphrase never leaves the device and is never stored. Without it the vault can't be opened by anyone,
// including whoever hosts the app. A backup file is the same encrypted record, downloaded.

import {
  aesDecrypt,
  aesEncrypt,
  deriveKey,
  fromB64Url,
  generateKeyPair,
  importPrivateKey,
  PBKDF2_ITERATIONS,
  randomBytes,
  toB64Url,
  type KeyPair,
} from "./crypto";
import { cleanTree } from "./sanitize";
import type { FamilyTree } from "./types";

export const VAULT_FORMAT = "stemma-vault";
export const MIN_PASSPHRASE = 10;

/** What localStorage (and a backup file) holds. Everything except the KDF settings and IV is ciphertext. */
export interface VaultFile {
  format: typeof VAULT_FORMAT;
  v: 1;
  kdf: { name: "PBKDF2-SHA256"; iterations: number; salt: string };
  iv: string;
  data: string;
  savedAt: string;
}

/** What the ciphertext decrypts to. */
export interface VaultContent {
  v: 1;
  tree: FamilyTree;
  /** The patient's reply key pair: relatives encrypt their answers to `publicRaw`, so only this vault can read them. */
  keys: KeyPair;
}

/** An open vault: the derived key and the private reply key, kept in memory only, until the vault is locked. */
export interface VaultSession {
  key: CryptoKey;
  salt: Uint8Array;
  iterations: number;
  content: VaultContent;
  privateKey: CryptoKey;
}

export class WrongPassphraseError extends Error {
  constructor() {
    super("That passphrase doesn't open this tree.");
  }
}

const enc = new TextEncoder();
const dec = new TextDecoder();
/** The KDF settings are bound to the ciphertext, so they can't be swapped for weaker ones without breaking it. */
const aadFor = (iterations: number, salt: string) => enc.encode(`${VAULT_FORMAT}/1/${iterations}/${salt}`);

export function parseVaultFile(raw: unknown): VaultFile | null {
  const v = typeof raw === "string" ? safeParse(raw) : raw;
  if (!v || typeof v !== "object") return null;
  const f = v as Partial<VaultFile>;
  const kdf = f.kdf as Partial<VaultFile["kdf"]> | undefined;
  if (f.format !== VAULT_FORMAT || f.v !== 1 || !kdf || kdf.name !== "PBKDF2-SHA256") return null;
  if (typeof kdf.iterations !== "number" || kdf.iterations < 100_000 || kdf.iterations > 10_000_000) return null;
  if (typeof kdf.salt !== "string" || typeof f.iv !== "string" || typeof f.data !== "string") return null;
  return {
    format: VAULT_FORMAT,
    v: 1,
    kdf: { name: "PBKDF2-SHA256", iterations: kdf.iterations, salt: kdf.salt },
    iv: f.iv,
    data: f.data,
    savedAt: typeof f.savedAt === "string" ? f.savedAt : "",
  };
}

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

function cleanContent(raw: unknown): VaultContent | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Partial<VaultContent>;
  const tree = cleanTree(c.tree);
  const keys = c.keys as Partial<KeyPair> | undefined;
  if (!tree || !keys || typeof keys.publicRaw !== "string" || !keys.privateJwk || typeof keys.privateJwk !== "object") return null;
  return { v: 1, tree: { ...tree, synthetic: false }, keys: { privateJwk: keys.privateJwk, publicRaw: keys.publicRaw } };
}

export async function sealVault(s: VaultSession): Promise<VaultFile> {
  const salt = toB64Url(s.salt);
  const { iv, ct } = await aesEncrypt(s.key, enc.encode(JSON.stringify(s.content)), aadFor(s.iterations, salt));
  return {
    format: VAULT_FORMAT,
    v: 1,
    kdf: { name: "PBKDF2-SHA256", iterations: s.iterations, salt },
    iv: toB64Url(iv),
    data: toB64Url(ct),
    savedAt: new Date().toISOString(),
  };
}

/** A new vault for `tree`, with a fresh salt and reply key pair. */
export async function createVault(passphrase: string, tree: FamilyTree, iterations = PBKDF2_ITERATIONS): Promise<{ session: VaultSession; file: VaultFile }> {
  const salt = randomBytes(16);
  const keys = await generateKeyPair();
  const session: VaultSession = {
    key: await deriveKey(passphrase, salt, iterations),
    salt,
    iterations,
    content: { v: 1, tree: { ...tree, synthetic: false }, keys },
    privateKey: await importPrivateKey(keys.privateJwk),
  };
  return { session, file: await sealVault(session) };
}

async function decryptWith(key: CryptoKey, file: VaultFile): Promise<VaultContent> {
  let plain: Uint8Array;
  try {
    plain = await aesDecrypt(key, fromB64Url(file.iv), fromB64Url(file.data), aadFor(file.kdf.iterations, file.kdf.salt));
  } catch {
    throw new WrongPassphraseError();
  }
  const content = cleanContent(safeParse(dec.decode(plain)));
  if (!content) throw new Error("The tree inside this file is damaged.");
  return content;
}

/** Opens a vault with its passphrase. Throws WrongPassphraseError if it doesn't fit. */
export async function openVault(file: VaultFile, passphrase: string): Promise<VaultSession> {
  const salt = fromB64Url(file.kdf.salt);
  const key = await deriveKey(passphrase, salt, file.kdf.iterations);
  const content = await decryptWith(key, file);
  return { key, salt, iterations: file.kdf.iterations, content, privateKey: await importPrivateKey(content.keys.privateJwk) };
}

/** Re-reads a vault another tab saved, with the key this tab already holds. Null if it was re-keyed (new passphrase). */
export async function reopenVault(s: VaultSession, file: VaultFile): Promise<VaultSession | null> {
  if (file.kdf.salt !== toB64Url(s.salt) || file.kdf.iterations !== s.iterations) return null;
  try {
    const content = await decryptWith(s.key, file);
    return { ...s, content, privateKey: await importPrivateKey(content.keys.privateJwk) };
  } catch {
    return null;
  }
}

/** The same content under a new passphrase (new salt). The reply keys stay, so invites already sent still work. */
export async function rekeyVault(s: VaultSession, passphrase: string, iterations = PBKDF2_ITERATIONS): Promise<{ session: VaultSession; file: VaultFile }> {
  const salt = randomBytes(16);
  const session: VaultSession = { ...s, key: await deriveKey(passphrase, salt, iterations), salt, iterations };
  return { session, file: await sealVault(session) };
}
