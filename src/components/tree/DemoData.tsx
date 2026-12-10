"use client";

import { Download, KeyRound, LockKeyhole } from "lucide-react";
import { useId, useState } from "react";
import { actions, useVaultState, vault } from "@/lib/store";
import type { FamilyTree } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { PassphraseInput, PassphrasePairFields, usePassphrasePair } from "@/components/vault/VaultScreens";
import { Field } from "@/components/ui/Field";

const BACKUP_AT = "fht:backup-at";

/** Kept for callers that replace the demo: the demo itself needs no confirmation. */
export function confirmReplace(tree: FamilyTree) {
  if (tree.id === "demo") return true;
  return window.confirm("This replaces the tree you're viewing. Continue?");
}

async function downloadBackup() {
  const text = await vault.backup();
  if (!text) return;
  const day = new Date().toISOString().slice(0, 10);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = `stemma-backup-${day}.stemma`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  try {
    window.localStorage.setItem(BACKUP_AT, new Date().toISOString());
  } catch {
    /* storage unavailable */
  }
  toast({ title: "Backup downloaded", body: "It's encrypted: it opens only with your passphrase. Keep it somewhere other than this device.", tone: "brand" });
}

function lastBackup(): string {
  try {
    const at = window.localStorage.getItem(BACKUP_AT);
    return at ? `Last backup: ${new Date(at).toLocaleDateString()}` : "No backup yet. If this browser's data is cleared, a backup is the only copy.";
  } catch {
    return "";
  }
}

/**
 * The "Your data" panel beside the tree. The demo: start your own tree, or reset the demo. Your own tree: back up, lock,
 * change the passphrase, look at the demo, or delete everything. (The export name is historical.)
 */
export function DemoData({ tree }: { tree: FamilyTree }) {
  const id = useId();
  const mode = useVaultState();
  const [changing, setChanging] = useState(false);

  if (mode !== "unlocked") {
    const hasOwn = vault.exists();
    return (
      <section aria-labelledby={`${id}-title`} className="rounded-lg border border-line bg-mist/70 p-4">
        <h2 id={`${id}-title`} className="font-mono text-eyebrow font-medium text-fg-3 uppercase">
          Demo data
        </h2>
        <p className="mt-1.5 text-small text-fg-2">
          You&rsquo;re exploring {tree.patientName || "Alex"}&rsquo;s made-up demo family. Nothing here is real, and it isn&rsquo;t encrypted.
        </p>
        <Button
          size="sm"
          iconLeft={<LockKeyhole />}
          onClick={() => vault.leaveDemo()}
          className="mt-3 max-lg:h-11"
        >
          {hasOwn ? "Back to my tree" : "Start my own encrypted tree"}
        </Button>
        <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
          <Button variant="ghost" size="sm" onClick={() => actions.loadDemo()} className="max-lg:h-11">
            Reset demo family
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby={`${id}-title`} className="rounded-lg border border-line bg-mist/70 p-4">
      <h2 id={`${id}-title`} className="font-mono text-eyebrow font-medium text-fg-3 uppercase">
        Your data
      </h2>
      <p className="mt-1.5 text-small text-fg-2">Encrypted in this browser with your passphrase. No account, no server.</p>
      <p className="mt-1 text-caption text-fg-3">{lastBackup()}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" iconLeft={<Download />} onClick={() => void downloadBackup()} className="max-lg:h-11">
          Download backup
        </Button>
        <Button size="sm" variant="ghost" iconLeft={<LockKeyhole />} onClick={() => void vault.lock()} className="max-lg:h-11">
          Lock
        </Button>
        <Button size="sm" variant="ghost" iconLeft={<KeyRound />} onClick={() => setChanging((c) => !c)} aria-expanded={changing} className="max-lg:h-11">
          Change passphrase
        </Button>
      </div>
      {changing ? <ChangePassphrase onDone={() => setChanging(false)} /> : null}
      <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
        <Button variant="ghost" size="sm" onClick={() => vault.enterDemo()} className="max-lg:h-11">
          Explore the demo family
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() =>
            window.confirm("Delete your encrypted tree and everything else this app stored in this browser? Without a backup file, it's gone for good.") &&
            actions.clearAll()
          }
          className="max-lg:h-11"
        >
          Delete everything stored here
        </Button>
      </div>
    </section>
  );
}

function ChangePassphrase({ onDone }: { onDone: () => void }) {
  const id = useId();
  const [current, setCurrent] = useState("");
  const pair = usePassphrasePair();
  const [showErrors, setShowErrors] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <form
      noValidate
      className="mt-3 flex flex-col gap-3 rounded-md border border-line bg-surface p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setShowErrors(true);
        setWrong(false);
        if (pair.problem || !current) return;
        setBusy(true);
        const ok = await vault.changePassphrase(current, pair.first).catch(() => false);
        setBusy(false);
        if (!ok) return setWrong(true);
        toast({ title: "Passphrase changed", body: "Download a new backup: older backups still open only with the old passphrase.", tone: "brand" });
        onDone();
      }}
    >
      <Field label="Current passphrase" htmlFor={`${id}-current`} error={wrong ? "That isn’t the current passphrase." : undefined} announceError>
        <PassphraseInput id={`${id}-current`} value={current} onChange={setCurrent} autoComplete="current-password" />
      </Field>
      <PassphrasePairFields id={id} pair={pair} showErrors={showErrors} />
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={busy}>
          Save new passphrase
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
