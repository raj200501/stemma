// The store with an encrypted vault: setup, lock and unlock, backup and restore, the demo switch, and a relative's
// reply sealed to the patient's key, end to end. Runs against an in-memory localStorage.
// Run: npm test
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { buildInvite, readReply, replyUrl, type ReplyPayload } from "../src/lib/share";
import { actions, flushSaves, getTree, getVaultState, legacyTree, openSealedReply, replyPublicKey, vault, VAULT_KEY } from "../src/lib/store";

const data = new Map<string, string>();
const storage = {
  getItem: (k: string) => data.get(k) ?? null,
  setItem: (k: string, v: string) => void data.set(k, String(v)),
  removeItem: (k: string) => void data.delete(k),
  key: (i: number) => [...data.keys()][i] ?? null,
  get length() {
    return data.size;
  },
};
Object.assign(globalThis, { window: { localStorage: storage, sessionStorage: storage, addEventListener() {}, removeEventListener() {} } });

const PASS = "maple river lantern seven";

beforeEach(async () => {
  await vault.lock();
  data.clear();
});

test("a fresh browser has no tree: setup, not the demo", () => {
  assert.equal(getVaultState(), "fresh");
  assert.equal(getTree().id, "locked");
});

test("setup creates an encrypted tree; nothing readable is stored", async () => {
  await vault.create(PASS, "Sam", { specialty: "Cardiology", type: "cardiology", date: "" });
  assert.equal(getVaultState(), "unlocked");
  actions.addReports([
    {
      personId: "mom",
      kind: "condition",
      condition: "Heart attack",
      ageAtOnset: 52,
      reportedBy: "Sam",
      source: "patient",
      reportedAt: new Date().toISOString(),
    },
  ]);
  await flushSaves();
  const stored = [...data.values()].join("\n");
  assert.ok(!stored.includes("Heart attack"));
  assert.ok(!stored.includes("Sam (you)"));
  assert.ok(data.has(VAULT_KEY));
  assert.ok(!data.has("fht:tree:v1"), "no plaintext tree");
});

test("lock forgets the tree; only the right passphrase brings it back, changes included", async () => {
  await vault.create(PASS, "Sam");
  actions.addPerson("sibling", "Jo", "female");
  await vault.lock();
  assert.equal(getVaultState(), "locked");
  assert.equal(getTree().id, "locked");
  assert.equal(await vault.unlock("not the passphrase"), false);
  assert.equal(await vault.unlock(PASS), true);
  assert.ok(getTree().people.some((p) => p.label === "Jo"));
  assert.equal(getTree().synthetic, false);
});

test("a backup restores into a fresh browser with its passphrase, and not without it", async () => {
  await vault.create(PASS, "Sam");
  actions.addPerson("sibling", "Jo", "female");
  const backup = await vault.backup();
  assert.ok(backup);
  await vault.lock();
  data.clear();
  assert.equal(await vault.restore("{}", PASS), "bad-file");
  assert.equal(await vault.restore(backup, "wrong passphrase!"), "wrong-passphrase");
  assert.equal(getVaultState(), "fresh");
  assert.equal(await vault.restore(backup, PASS), "ok");
  assert.equal(getVaultState(), "unlocked");
  assert.ok(getTree().people.some((p) => p.label === "Jo"));
});

test("changing the passphrase needs the current one; afterwards only the new one unlocks", async () => {
  await vault.create(PASS, "Sam");
  assert.equal(await vault.changePassphrase("wrong one here", "a brand new passphrase"), false);
  assert.equal(await vault.changePassphrase(PASS, "a brand new passphrase"), true);
  await vault.lock();
  assert.equal(await vault.unlock(PASS), false);
  assert.equal(await vault.unlock("a brand new passphrase"), true);
});

test("the demo is separate: exploring it never touches the encrypted tree", async () => {
  await vault.create(PASS, "Sam");
  const before = data.get(VAULT_KEY);
  vault.enterDemo();
  assert.equal(getVaultState(), "demo");
  assert.equal(getTree().id, "demo");
  actions.addPerson("sibling", "Demo sibling", "unknown");
  assert.equal(data.get(VAULT_KEY), before);
  vault.leaveDemo();
  assert.equal(getVaultState(), "unlocked", "the open vault is still open");
  assert.ok(!getTree().people.some((p) => p.label === "Demo sibling"));
});

test("a pre-1.0 plaintext tree can be encrypted into a vault, and the plaintext copy is removed", async () => {
  data.set(
    "fht:tree:v1",
    JSON.stringify({
      id: "t-old",
      patientName: "Pat",
      people: [{ id: "self", relation: "self", label: "Pat (you)", sex: "unknown" }],
      reports: [],
      invites: [],
      synthetic: true,
      updatedAt: new Date().toISOString(),
    }),
  );
  assert.equal(legacyTree()?.patientName, "Pat");
  await vault.create(PASS, "ignored", undefined, { migrate: true });
  assert.equal(getTree().id, "t-old");
  assert.equal(getTree().synthetic, false);
  assert.ok(!data.has("fht:tree:v1"));
});

test("a relative's reply is sealed to the patient's key and imports only after unlocking", async () => {
  await vault.create(PASS, "Sam");
  const tree = getTree();
  const mom = tree.people.find((p) => p.relation === "mother")!;
  actions.createInvite(mom.id);
  const pk = replyPublicKey();
  assert.ok(pk);
  const invite = buildInvite(getTree(), mom, "d-x", pk);
  assert.equal(invite.pk, pk);

  // the relative's side: answers sealed to the key from the invite
  const reply: ReplyPayload = {
    v: 1,
    t: invite.t,
    p: invite.p,
    b: "Mother",
    at: new Date().toISOString(),
    reports: [
      {
        personId: mom.id,
        kind: "condition",
        condition: "Atrial fibrillation",
        ageAtOnset: 61,
        reportedBy: "Mother",
        source: "self",
        reportedAt: new Date().toISOString(),
      },
    ],
  };
  const url = await replyUrl("https://stemma.example", reply, invite.pk);
  const hash = url.split("#")[1];
  assert.match(hash, /^e1\./);
  assert.ok(!url.includes("fibrillation"));

  await vault.lock();
  await assert.rejects(readReply(hash, openSealedReply), "a locked tree can't read it");
  await vault.unlock(PASS);
  const opened = await readReply(hash, openSealedReply);
  assert.ok(opened);
  assert.equal(actions.importReply(opened).added, 1);
  assert.ok(getTree().reports.some((r) => r.condition === "Atrial fibrillation" && r.source === "self"));
});

test("without a key in the invite (the demo), the reply link stays plain and still imports", async () => {
  actions.loadDemo();
  const reply: ReplyPayload = { v: 1, t: "demo", p: "mgf", b: "Grandpa Luis", at: new Date().toISOString(), reports: [] };
  const url = await replyUrl("https://stemma.example", reply);
  const opened = await readReply(url.split("#")[1], openSealedReply);
  assert.equal(opened?.p, "mgf");
});
