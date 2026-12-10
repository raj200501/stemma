"use client";

// The screens before a family's tree is open: welcome (no tree yet), create (set a passphrase), unlock, and restore
// from a backup file. Everything happens in this browser; the passphrase is never stored or sent anywhere.

import { Eye, EyeOff, KeyRound, LockKeyhole, Upload } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { legacyTree, vault } from "@/lib/store";
import type { FamilyTree } from "@/lib/types";
import { MIN_PASSPHRASE } from "@/lib/vault";
import { focusVisitType, VisitTypeField, visitFromChoice, type VisitChoice } from "../tree/VisitTypeField";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Checkbox } from "../ui/Checkbox";
import { Eyebrow } from "../ui/Eyebrow";
import { Field } from "../ui/Field";
import { Input } from "../ui/Input";

export function GateFrame({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <main id="main" tabIndex={-1} className="min-h-[calc(100dvh-var(--app-header-h))] bg-mist/50 px-4 py-10 sm:py-16">
      <Card tier="floating" className={`mx-auto flex w-full flex-col gap-6 p-5 sm:p-8 ${wide ? "max-w-[640px]" : "max-w-[520px]"}`}>
        {children}
      </Card>
    </main>
  );
}

function Title({ eyebrow, children, lead }: { eyebrow?: string; children: ReactNode; lead?: ReactNode }) {
  return (
    <header className="flex flex-col gap-2">
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <h1 className="font-display text-[1.875rem] leading-tight font-book text-fg sm:text-[2.125rem]">{children}</h1>
      {lead ? <p className="text-fg-2">{lead}</p> : null}
    </header>
  );
}

export function GateLoading() {
  return (
    <main id="main" tabIndex={-1} className="min-h-[calc(100dvh-var(--app-header-h))] bg-mist/50" aria-busy="true">
      <p className="sr-only" role="status">
        Opening…
      </p>
    </main>
  );
}

/* ------------------------------------------------------------------ welcome */

export function Welcome({ onCreate, onRestore }: { onCreate: () => void; onRestore: () => void }) {
  const legacy = legacyTree();
  return (
    <GateFrame wide>
      <Title
        eyebrow="Stemma · the family health tree"
        lead={
          <>
            Build your family&rsquo;s health tree, ask relatives to fill in what they know, and bring a one-page summary to your doctor. It&rsquo;s encrypted
            with a passphrase only you know. There&rsquo;s no account, and nothing is sent to a server.
          </>
        }
      >
        Your family&rsquo;s health history, kept on this device
      </Title>
      {legacy ? (
        <p className="rounded-md border border-brand/30 bg-evergreen-50/70 px-4 py-3 text-small text-fg-2">
          This browser has a tree from an earlier version of Stemma ({legacy.people.length} people). Create a passphrase and it will be encrypted.
        </p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg" iconLeft={<LockKeyhole />} onClick={onCreate}>
          {legacy ? "Encrypt my tree" : "Create my tree"}
        </Button>
        <Button size="lg" variant="secondary" onClick={() => vault.enterDemo()}>
          Explore the demo family
        </Button>
      </div>
      <div className="flex flex-col gap-2 border-t border-line pt-4 text-small text-fg-2">
        <Button variant="link" onClick={onRestore} className="self-start">
          Restore from a backup file
        </Button>
        <p className="text-caption text-fg-3">Stemma organizes what your family tells you. It doesn&rsquo;t give medical advice or diagnose anything.</p>
      </div>
    </GateFrame>
  );
}

/* ------------------------------------------------------------------ passphrase fields */

export function PassphraseInput({
  id,
  value,
  onChange,
  autoFocus,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
  autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, 256))}
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        spellCheck={false}
        autoCapitalize="none"
        className="min-w-0 flex-1"
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-pressed={show}
        aria-label={show ? "Hide passphrase" : "Show passphrase"}
        onClick={() => setShow((s) => !s)}
        className="h-11 w-11 shrink-0 px-0"
      >
        {show ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
      </Button>
    </div>
  );
}

/** "New passphrase" + "Type it again", with the length rule. Returns an error message or null via `check`. */
export function usePassphrasePair() {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const tooShort = first.length < MIN_PASSPHRASE;
  const mismatch = second !== first;
  return { first, setFirst, second, setSecond, problem: tooShort ? "short" : mismatch ? "mismatch" : null } as const;
}

export function PassphrasePairFields({ id, pair, showErrors }: { id: string; pair: ReturnType<typeof usePassphrasePair>; showErrors: boolean }) {
  return (
    <>
      <Field
        label="Passphrase"
        htmlFor={`${id}-pass`}
        hint={`At least ${MIN_PASSPHRASE} characters. A few unrelated words is strong and easy to remember, like “maple river lantern seven”.`}
        error={showErrors && pair.problem === "short" ? `Use at least ${MIN_PASSPHRASE} characters.` : undefined}
      >
        <PassphraseInput id={`${id}-pass`} value={pair.first} onChange={pair.setFirst} autoComplete="new-password" />
      </Field>
      <Field label="Type it again" htmlFor={`${id}-pass2`} error={showErrors && pair.problem === "mismatch" ? "The two passphrases don’t match." : undefined}>
        <PassphraseInput id={`${id}-pass2`} value={pair.second} onChange={pair.setSecond} autoComplete="new-password" />
      </Field>
    </>
  );
}

/* ------------------------------------------------------------------ create */

export function CreateVault({ onBack }: { onBack: () => void }) {
  const id = useId();
  const legacy = legacyTree();
  const [name, setName] = useState("");
  const [choice, setChoice] = useState<VisitChoice>({ type: null, other: "" });
  const [visitError, setVisitError] = useState<"type" | "other" | null>(null);
  const pair = usePassphrasePair();
  const [saved, setSaved] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const otherRef = useRef<HTMLInputElement>(null);

  return (
    <GateFrame wide>
      <Title
        eyebrow={legacy ? "Encrypt your tree" : "New tree"}
        lead={
          <>
            Your tree is encrypted with this passphrase before it&rsquo;s saved, and only this passphrase opens it. It&rsquo;s never stored or sent anywhere, so{" "}
            <strong className="font-strong text-fg">if you forget it, nobody can recover your tree</strong>. Keep a backup file too.
          </>
        }
      >
        Choose a passphrase
      </Title>
      <form
        ref={formRef}
        noValidate
        className="flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setShowErrors(true);
          setFailure(null);
          let visit: FamilyTree["visit"];
          if (!legacy) {
            const r = visitFromChoice(choice);
            if ("error" in r) {
              setVisitError(r.error);
              requestAnimationFrame(() => (r.error === "other" ? otherRef.current?.focus() : focusVisitType(formRef.current)));
              return;
            }
            visit = { ...r.visit, date: "" };
          }
          if (pair.problem || !saved) return;
          setBusy(true);
          try {
            await vault.create(pair.first, name, visit, { migrate: !!legacy });
          } catch (err) {
            setFailure(err instanceof Error ? err.message : "Couldn’t create the tree in this browser.");
            setBusy(false);
          }
        }}
      >
        {legacy ? null : (
          <>
            <Field label="Your first name" htmlFor={`${id}-name`} hint="It appears on your summary. You can change it later.">
              <Input id={`${id}-name`} value={name} autoFocus autoComplete="given-name" onChange={(e) => setName(e.target.value.slice(0, 40))} />
            </Field>
            <VisitTypeField
              id={`${id}-visit`}
              value={choice}
              onChange={(next) => {
                setChoice(next);
                setVisitError(null);
              }}
              error={visitError}
              otherRef={otherRef}
            />
          </>
        )}
        <PassphrasePairFields id={id} pair={pair} showErrors={showErrors} />
        <div className="flex flex-col gap-1">
          <Checkbox label="I’ve written my passphrase down somewhere safe." checked={saved} onChange={(e) => setSaved(e.target.checked)} />
          {showErrors && !saved ? <p className="text-small font-medium text-danger">Tick this once your passphrase is somewhere safe.</p> : null}
        </div>
        {failure ? (
          <p role="alert" className="text-small font-medium text-danger">
            {failure}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="lg" loading={busy} iconLeft={<LockKeyhole />}>
            {legacy ? "Encrypt my tree" : "Create my encrypted tree"}
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onBack} disabled={busy}>
            Back
          </Button>
        </div>
      </form>
    </GateFrame>
  );
}

/* ------------------------------------------------------------------ unlock */

export function Unlock({ onRestore }: { onRestore: () => void }) {
  const id = useId();
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);
  return (
    <GateFrame>
      <Title eyebrow="Your family tree" lead="It’s encrypted in this browser. Enter your passphrase to open it.">
        Unlock your tree
      </Title>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!pass || busy) return;
          setBusy(true);
          setWrong(false);
          const ok = await vault.unlock(pass).catch(() => false);
          if (!ok) {
            setWrong(true);
            setBusy(false);
          }
        }}
      >
        <Field label="Passphrase" htmlFor={`${id}-pass`} error={wrong ? "That passphrase doesn’t open this tree." : undefined} announceError>
          <PassphraseInput id={`${id}-pass`} value={pass} onChange={setPass} autoFocus autoComplete="current-password" />
        </Field>
        <Button type="submit" size="lg" loading={busy} iconLeft={<KeyRound />}>
          Unlock
        </Button>
      </form>
      <div className="flex flex-col items-start gap-1 border-t border-line pt-4">
        <Button variant="link" onClick={onRestore}>
          Restore from a backup file
        </Button>
        <Button variant="link" onClick={() => vault.enterDemo()}>
          Explore the demo family instead
        </Button>
        <Button
          variant="link"
          className="text-danger"
          onClick={() => {
            if (!window.confirm("Forgot your passphrase? Nobody can recover it. Delete the encrypted tree in this browser and start over?")) return;
            if (!window.confirm("Delete it for good? Only a backup file (with its passphrase) could bring it back.")) return;
            vault.destroy();
          }}
        >
          Forgot it? Delete this tree and start over
        </Button>
      </div>
    </GateFrame>
  );
}

/* ------------------------------------------------------------------ restore */

export function Restore({ onBack }: { onBack: () => void }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const replaces = vault.exists();
  return (
    <GateFrame>
      <Title eyebrow="Backup file" lead="Pick the .stemma file you downloaded, and enter the passphrase it was made with.">
        Restore your tree
      </Title>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          if (!text) return setError("Choose a backup file first.");
          if (replaces && !window.confirm("This replaces the encrypted tree in this browser with the one in the backup. Continue?")) return;
          setBusy(true);
          const r = await vault.restore(text, pass).catch(() => "bad-file" as const);
          if (r !== "ok") {
            setError(r === "wrong-passphrase" ? "That passphrase doesn’t open this backup." : "That file isn’t a Stemma backup, or it’s damaged.");
            setBusy(false);
          }
        }}
      >
        <Field label="Backup file" htmlFor={`${id}-file`} hint={fileName ? `Chosen: ${fileName}` : undefined}>
          <input
            id={`${id}-file`}
            type="file"
            accept=".stemma,.json,application/json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              setError(null);
              setFileName(f?.name ?? "");
              setText(f && f.size < 5_000_000 ? await f.text() : null);
            }}
            className="block w-full text-small text-fg-2 file:mr-3 file:h-10 file:cursor-pointer file:rounded-full file:border file:border-line-strong file:bg-surface file:px-4 file:text-small file:font-medium file:text-fg"
          />
        </Field>
        <Field label="Passphrase" htmlFor={`${id}-pass`}>
          <PassphraseInput id={`${id}-pass`} value={pass} onChange={setPass} autoComplete="current-password" />
        </Field>
        {error ? (
          <p role="alert" className="text-small font-medium text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="lg" loading={busy} iconLeft={<Upload />}>
            Restore
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onBack} disabled={busy}>
            Back
          </Button>
        </div>
      </form>
    </GateFrame>
  );
}
