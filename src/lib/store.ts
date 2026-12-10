"use client";

// Local-first store. A family's own tree lives only in this browser, encrypted with their passphrase (the vault,
// src/lib/vault.ts), and is decrypted into memory only while unlocked. The made-up demo family is kept apart, in plain
// localStorage, and only while "exploring the demo". Nothing about a family is ever sent to a server.
//
// States: "fresh" (no tree yet), "locked" (a vault exists), "unlocked", "demo". The app's screens are gated on these
// (components/vault/VaultGate.tsx); the tree API below is the same in every state.

import { useSyncExternalStore } from "react";
import { openSealed } from "./crypto";
import { blankTree, demoTree } from "./demo";
import { cleanReport, cleanTree } from "./sanitize";
import { askAbout, type ReplyPayload } from "./share";
import type { FamilyTree, Invite, Person, Relation, Report } from "./types";
import { createVault, openVault, parseVaultFile, reopenVault, rekeyVault, sealVault, WrongPassphraseError, type VaultSession } from "./vault";

/** Plaintext tree: the demo family only (and trees saved by pre-1.0 versions, which the vault setup offers to encrypt). */
const KEY = "fht:tree:v1";
/** "demo" while exploring the demo family. */
const MODE_KEY = "fht:mode";
export const VAULT_KEY = "fht:vault:v1";

const listeners = new Set<() => void>();
let cache: FamilyTree | null = null;
let cacheRaw: string | null = null;
/** Counts this tab's writes (updatedAt alone can repeat within a millisecond). */
let writes = 0;
/** The open vault (derived key, private reply key, decrypted tree), in memory only. */
let session: VaultSession | null = null;
let persisting: Promise<void> = Promise.resolve();
let pendingSaves = 0;
let saveFailed = false;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
function getItem(k: string): string | null {
  try {
    return storage()?.getItem(k) ?? null;
  } catch {
    return null;
  }
}
function setItem(k: string, v: string) {
  try {
    storage()?.setItem(k, v);
    return true;
  } catch {
    return false;
  }
}
function removeItem(k: string) {
  try {
    storage()?.removeItem(k);
  } catch {
    /* storage unavailable */
  }
}
const notify = () => listeners.forEach((l) => l());

export type VaultState = "loading" | "fresh" | "demo" | "locked" | "unlocked";

function state(): VaultState {
  if (typeof window === "undefined") return "loading";
  if (getItem(MODE_KEY) === "demo") return "demo";
  if (session) return "unlocked";
  return getItem(VAULT_KEY) ? "locked" : "fresh";
}

/** Shown while nothing may be read (fresh or locked). Screens are gated, so it is never really displayed. */
const LOCKED: FamilyTree = { ...blankTree(""), id: "locked", updatedAt: new Date(0).toISOString() };

function read(): FamilyTree {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  const st = state();
  if (st === "unlocked" && session) {
    if (cache !== session.content.tree) cache = session.content.tree;
    return cache;
  }
  if (st !== "demo") return LOCKED;
  const raw = getItem(KEY);
  if (raw && raw === cacheRaw && cache) return cache;
  if (raw) {
    try {
      const clean = cleanTree(JSON.parse(raw));
      if (clean) {
        cache = clean;
        cacheRaw = raw;
        return cache;
      }
    } catch {
      // fall through to demo
    }
  }
  if (!cache || cache.id === "locked" || !cache.synthetic) cache = demoTree();
  return cache;
}

function persist() {
  const s = session;
  if (!s) return;
  pendingSaves += 1;
  persisting = persisting
    .then(async () => {
      if (session !== s) return;
      const file = await sealVault(s);
      if (!setItem(VAULT_KEY, JSON.stringify(file))) throw new Error("storage full or blocked");
      saveFailed = false;
    })
    .catch(() => {
      saveFailed = true;
      notify();
    })
    .finally(() => {
      pendingSaves -= 1;
    });
}

/** Resolves once every change so far is encrypted and saved. */
export function flushSaves(): Promise<void> {
  return persisting;
}

/** True if the last encrypted save failed (for example, browser storage is full). */
export function lastSaveFailed(): boolean {
  return saveFailed;
}

function write(tree: FamilyTree): FamilyTree {
  const next = { ...tree, updatedAt: new Date().toISOString() };
  writes += 1;
  const st = state();
  if (st === "unlocked" && session) {
    session.content = { ...session.content, tree: { ...next, synthetic: false } };
    cache = session.content.tree;
    persist();
    notify();
    return cache;
  }
  if (st !== "demo") return next; // fresh or locked: nothing to write to (the screens are gated)
  cache = next;
  try {
    cacheRaw = JSON.stringify(next);
    window.localStorage.setItem(KEY, cacheRaw);
  } catch {
    cacheRaw = null;
  }
  notify();
  return next;
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === MODE_KEY) {
      cacheRaw = null;
      l();
    }
    if (e.key === VAULT_KEY) void syncVaultFromOtherTab(e.newValue);
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

/** Another tab saved the vault: re-read it with the key we hold, or lock if its passphrase changed or it was deleted. */
async function syncVaultFromOtherTab(raw: string | null) {
  const s = session;
  if (!s) return notify();
  const file = raw ? parseVaultFile(raw) : null;
  const next = file ? await reopenVault(s, file) : null;
  if (session !== s) return;
  session = next;
  cache = next ? next.content.tree : null;
  notify();
}

const SERVER_SNAPSHOT = demoTree();

export function useTree(): FamilyTree {
  return useSyncExternalStore(subscribe, read, () => SERVER_SNAPSHOT);
}

/** Which screen the app shows: welcome, unlock, the demo, or the family's own tree. "loading" on the server. */
export function useVaultState(): VaultState {
  return useSyncExternalStore(subscribe, state, () => "loading" as const);
}

export function getTree(): FamilyTree {
  return read();
}

export function getVaultState(): VaultState {
  return state();
}

/** True only when this browser actually holds a tree you can read now (an unlocked vault, or the saved demo). */
export function hasSavedTree(): boolean {
  const st = state();
  return st === "unlocked" || (st === "demo" && getItem(KEY) != null);
}

/** The patient's reply key (invite links carry it), only while the vault is open. */
export function replyPublicKey(): string | null {
  return state() === "unlocked" && session ? session.content.keys.publicRaw : null;
}

/** Decrypts a sealed reply link ("e1.…") with the open vault's private key. Throws if it was sealed for another tree. */
export async function openSealedReply(sealed: string): Promise<Uint8Array> {
  if (!session) throw new Error("locked");
  return openSealed(session.privateKey, session.content.keys.publicRaw, sealed);
}

/** A tree saved by a pre-1.0 version in plain localStorage (not the demo), which setup can encrypt into a vault. */
export function legacyTree(): FamilyTree | null {
  const raw = getItem(KEY);
  if (!raw) return null;
  try {
    const t = cleanTree(JSON.parse(raw));
    return t && t.id !== "demo" ? t : null;
  } catch {
    return null;
  }
}

let warnOnLeave = false;
function guardUnsavedChanges() {
  if (warnOnLeave || typeof window === "undefined") return;
  warnOnLeave = true;
  window.addEventListener("beforeunload", (e) => {
    if (pendingSaves > 0) e.preventDefault();
  });
}

function openSession(s: VaultSession) {
  session = s;
  cache = s.content.tree;
  cacheRaw = null;
  removeItem(MODE_KEY);
  guardUnsavedChanges();
  notify();
}

export type RestoreResult = "ok" | "bad-file" | "wrong-passphrase";

/** The vault: create, unlock, lock, back up, restore, change passphrase, and the switch to and from the demo. */
export const vault = {
  /** A new encrypted tree, or (migrate) the pre-1.0 plaintext tree, encrypted. Replaces any vault already here. */
  async create(passphrase: string, name: string, visit?: FamilyTree["visit"], opts: { migrate?: boolean } = {}) {
    const legacy = opts.migrate ? legacyTree() : null;
    const tree = legacy ?? blankTree(name.trim() || "You", visit);
    const { session: s, file } = await createVault(passphrase, tree);
    if (!setItem(VAULT_KEY, JSON.stringify(file))) throw new Error("This browser won't let the app save anything (private mode or storage full).");
    if (legacy || getItem(KEY)) removeItem(KEY);
    openSession(s);
  },
  /** False if the passphrase is wrong. */
  async unlock(passphrase: string): Promise<boolean> {
    const file = parseVaultFile(getItem(VAULT_KEY));
    if (!file) return false;
    try {
      openSession(await openVault(file, passphrase));
      return true;
    } catch (e) {
      if (e instanceof WrongPassphraseError) return false;
      throw e;
    }
  },
  /** Saves what's pending, then forgets the key and the decrypted tree. */
  async lock() {
    await flushSaves();
    session = null;
    cache = null;
    notify();
  },
  /** The encrypted vault as a downloadable file. Opening it needs the passphrase. */
  async backup(): Promise<string | null> {
    await flushSaves();
    return getItem(VAULT_KEY);
  },
  /** Replaces this browser's tree with a backup file, if the passphrase opens it. */
  async restore(text: string, passphrase: string): Promise<RestoreResult> {
    const file = parseVaultFile(text);
    if (!file) return "bad-file";
    let s: VaultSession;
    try {
      s = await openVault(file, passphrase);
    } catch (e) {
      return e instanceof WrongPassphraseError ? "wrong-passphrase" : "bad-file";
    }
    await flushSaves();
    if (!setItem(VAULT_KEY, JSON.stringify(file))) throw new Error("This browser won't let the app save anything (private mode or storage full).");
    openSession(s);
    return "ok";
  },
  /** False if `current` is wrong. Invites already sent keep working (the reply keys don't change). */
  async changePassphrase(current: string, next: string): Promise<boolean> {
    await flushSaves();
    const file = parseVaultFile(getItem(VAULT_KEY));
    if (!file || !session) return false;
    try {
      await openVault(file, current);
    } catch {
      return false;
    }
    const { session: s, file: sealed } = await rekeyVault(session, next);
    if (!setItem(VAULT_KEY, JSON.stringify(sealed))) throw new Error("Couldn't save the new passphrase.");
    session = s;
    notify();
    return true;
  },
  /** Explore the made-up demo family. Your own tree stays locked, untouched. */
  enterDemo() {
    setItem(MODE_KEY, "demo");
    cacheRaw = null;
    if (!getItem(KEY)) write(demoTree()); // a pre-1.0 tree stays as it was until setup encrypts it
    notify();
  },
  /** Back to your own tree (the unlock screen, or setup if there is none yet). */
  leaveDemo() {
    removeItem(MODE_KEY);
    cache = session ? session.content.tree : null;
    notify();
  },
  exists(): boolean {
    return getItem(VAULT_KEY) != null;
  },
  /** Deletes the encrypted tree in this browser (a forgotten passphrase). Only a backup file can bring it back. */
  destroy() {
    session = null;
    cache = null;
    removeItem(VAULT_KEY);
    removeItem(MODE_KEY);
    notify();
  },
};

const DEVICE_KEY = "fht:device";

/** A random per-browser id, used to tell whether an invite is opened in the patient's own browser. */
export function deviceId(): string | null {
  try {
    let id = window.localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = `d-${crypto.randomUUID()}`;
      window.localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

export type ImportResult = { added: number; error?: "different-tree" | "not-invited" };

/** The fixed slots: you, your parents and your four grandparents. They can't be removed, so a missing ancestor stays a
 *  visible gap ("Unknown" or "Not asked yet") instead of quietly disappearing. */
export const FIXED_RELATIONS: readonly Relation[] = [
  "self",
  "mother",
  "father",
  "paternal-grandfather",
  "paternal-grandmother",
  "maternal-grandfather",
  "maternal-grandmother",
];

/** Relationships that can be changed into one another (Edit details): a brother or sister, or an aunt or uncle on either
 *  side. Everyone else sits in a fixed slot. */
export const MOVABLE_RELATIONS: readonly Relation[] = ["sibling", "paternal-aunt-uncle", "maternal-aunt-uncle"];

/** Everything "Remove from tree" took off a tree, so Undo can put it back. */
export interface RemovedPerson {
  treeId: string;
  /** Where the person sat in the people list (keeps the tree's left-to-right order on undo). */
  index: number;
  person: Person;
  reports: Report[];
  invites: Invite[];
  /** The patient's review before the removal, and the write that removed them (this tab's count and the tree's
   *  updatedAt, which also catches another tab's write): an Undo with nothing written in between gives the review back. */
  reviewedAt?: string;
  removedAt: { write: number; updatedAt: string };
}

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

export const actions = {
  /** The demo family, fresh (switches to the demo if needed). */
  loadDemo() {
    setItem(MODE_KEY, "demo");
    write(demoTree());
  },
  /** Remove everything this app stored in this browser, the encrypted tree included. */
  clearAll() {
    session = null;
    for (const store of [window.localStorage, window.sessionStorage]) {
      try {
        Object.keys(store)
          .filter((k) => k.startsWith("fht:") || k === "SMART_KEY")
          .forEach((k) => store.removeItem(k));
      } catch {
        /* storage unavailable */
      }
    }
    cache = null;
    cacheRaw = null;
    listeners.forEach((l) => l());
  },
  /** A fresh, empty tree in whatever is open (the vault, or the demo slot); the start form passes the visit type. */
  startBlank(name: string, visit?: FamilyTree["visit"]) {
    write(blankTree(name.trim() || "You", visit));
  },
  setVisit(visit: FamilyTree["visit"]) {
    write({ ...read(), visit, reviewedAt: undefined });
  },
  setPatientName(name: string) {
    const t = read();
    write({
      ...t,
      patientName: name,
      people: t.people.map((p) => (p.relation === "self" ? { ...p, label: `${name} (you)` } : p)),
    });
  },
  addPerson(relation: Relation, label: string, sex: Person["sex"]) {
    const t = read();
    const person: Person = { id: uid("p"), relation, label, sex };
    write({ ...t, people: [...t.people, person], reviewedAt: undefined });
    return person.id;
  },
  /**
   * A relationship changes only among MOVABLE_RELATIONS (a forged or stray patch can't turn an uncle into a parent).
   * Reports and invites stay with the person. A reply to an invite sent before the change is checked against the new
   * relationship (importReply → askAbout), so answers about the old side's relatives are dropped.
   */
  updatePerson(id: string, patch: Partial<Person>) {
    const t = read();
    write({
      ...t,
      people: t.people.map((p) => {
        if (p.id !== id) return p;
        const relation =
          patch.relation && MOVABLE_RELATIONS.includes(p.relation) && MOVABLE_RELATIONS.includes(patch.relation) ? patch.relation : p.relation;
        return { ...p, ...patch, id, relation };
      }),
      reviewedAt: undefined,
    });
  },
  /** Takes a person, every report about them and their invites off the tree. Returns what was removed, for Undo. */
  removePerson(id: string): RemovedPerson | undefined {
    const t = read();
    const index = t.people.findIndex((x) => x.id === id);
    const p = t.people[index];
    if (!p || FIXED_RELATIONS.includes(p.relation)) return undefined;
    const after = write({
      ...t,
      people: t.people.filter((x) => x.id !== id),
      reports: t.reports.filter((r) => r.personId !== id),
      invites: t.invites.filter((i) => i.personId !== id),
      reviewedAt: undefined,
    });
    return {
      treeId: t.id,
      index,
      person: p,
      reports: t.reports.filter((r) => r.personId === id),
      invites: t.invites.filter((i) => i.personId === id),
      reviewedAt: t.reviewedAt,
      removedAt: { write: writes, updatedAt: after.updatedAt },
    };
  },
  /**
   * Undo for removePerson: puts the person back where they were, with their reports and invites. Only on the same tree,
   * and only what isn't already there. If nothing else changed since the removal, the patient's review comes back too.
   */
  restorePerson(removed: RemovedPerson) {
    const t = read();
    if (t.id !== removed.treeId) return;
    const untouched = writes === removed.removedAt.write && t.updatedAt === removed.removedAt.updatedAt;
    const people = [...t.people];
    const personBack = !people.some((x) => x.id === removed.person.id);
    if (personBack) people.splice(Math.min(removed.index, people.length), 0, removed.person);
    const reportIds = new Set(t.reports.map((r) => r.id));
    const inviteIds = new Set(t.invites.map((i) => i.id));
    const reports = removed.reports.filter((r) => !reportIds.has(r.id));
    const invites = removed.invites.filter((i) => !inviteIds.has(i.id));
    if (!personBack && !reports.length && !invites.length) return; // already undone
    write({
      ...t,
      people,
      reports: [...t.reports, ...reports],
      invites: [...t.invites, ...invites],
      reviewedAt: untouched ? removed.reviewedAt : undefined,
    });
  },
  /** Reports the patient enters themself (about a relative, or about their own history). */
  addReports(reports: Omit<Report, "id">[]) {
    const t = read();
    const known = new Set(t.people.map((p) => p.id));
    const withIds = reports
      .map(cleanReport)
      .filter((r): r is Omit<Report, "id"> => !!r && known.has(r.personId))
      .map((r) => ({ ...r, id: uid("r") }));
    write({ ...t, reports: [...t.reports, ...withIds], reviewedAt: undefined });
    return withIds.length;
  },
  /**
   * A relative's answers, from a reply link or the same-browser demo. Only an invited person can
   * reply, only about themself and the relatives they were asked about. Their newest answers about
   * a person replace their older ones.
   */
  importReply(reply: ReplyPayload): ImportResult {
    const t = read();
    if (reply.t !== t.id) return { added: 0, error: "different-tree" };
    const invitee = t.people.find((p) => p.id === reply.p);
    if (!invitee || !t.invites.some((i) => i.personId === invitee.id)) return { added: 0, error: "not-invited" };
    const allowed = new Set([invitee.id, ...askAbout(t, invitee).map((a) => a.id)]);
    const at = new Date().toISOString();
    const incoming = (Array.isArray(reply.reports) ? reply.reports : [])
      .map(cleanReport)
      .filter((r): r is Omit<Report, "id"> => !!r && allowed.has(r.personId))
      .flatMap((r): Omit<Report, "id">[] => {
        const aboutSelf = r.personId === invitee.id;
        if (!aboutSelf && r.kind === "declined") return []; // only the person themself can decline
        const source = aboutSelf ? (r.source === "record" && r.record ? "record" : "self") : "relative";
        return [{ ...r, source, record: source === "record" ? r.record : undefined, reportedBy: invitee.label, reportedById: invitee.id, reportedAt: at }];
      });
    const touched = new Set(incoming.map((r) => r.personId));
    const kept = t.reports.filter((r) => !(r.reportedById === invitee.id && r.source !== "patient" && touched.has(r.personId)));
    write({
      ...t,
      reports: [...kept, ...incoming.map((r) => ({ ...r, id: uid("r") }))],
      invites: t.invites.map((i) => (i.personId === invitee.id && !i.answeredAt ? { ...i, answeredAt: at } : i)),
      reviewedAt: undefined,
    });
    return { added: incoming.length };
  },
  removeReport(id: string) {
    const t = read();
    write({ ...t, reports: t.reports.filter((r) => r.id !== id), reviewedAt: undefined });
  },
  createInvite(personId: string): Invite {
    const t = read();
    const existing = t.invites.find((i) => i.personId === personId && !i.answeredAt);
    if (existing) return existing;
    const invite: Invite = { id: uid("i"), personId, token: uid("tok"), createdAt: new Date().toISOString() };
    write({ ...t, invites: [...t.invites, invite] });
    return invite;
  },
  markInviteAnswered(personId: string) {
    const t = read();
    write({
      ...t,
      invites: t.invites.map((i) => (i.personId === personId && !i.answeredAt ? { ...i, answeredAt: new Date().toISOString() } : i)),
    });
  },
  markReviewed(reviewed: boolean) {
    write({ ...read(), reviewedAt: reviewed ? new Date().toISOString() : undefined });
  },
  markShared() {
    write({ ...read(), sharedAt: new Date().toISOString() });
  },
};
