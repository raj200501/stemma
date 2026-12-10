"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useVaultState, vault, type VaultState } from "@/lib/store";
import { CreateVault, GateLoading, Restore, Unlock, Welcome } from "./VaultScreens";

type Screen = "home" | "create" | "restore";

const param = (name: string) => typeof window !== "undefined" && new URLSearchParams(window.location.search).get(name) === "1";

/**
 * Wraps the app's pages (/tree, /summary, /reply). A family's tree shows only once it's unlocked; before that the page is
 * the welcome, setup, unlock or restore screen. The made-up demo family needs none of that.
 * `?demo=1` (the site's "Try the demo" links) opens the demo; `?start=1` opens setup.
 */
export function VaultGate({ children }: { children: ReactNode }) {
  const mode = useVaultState();
  // A screen choice belongs to the state it was made in, so locking or deleting the tree falls back to the start screen.
  const [pick, setPick] = useState<{ mode: VaultState; screen: Screen }>(() => ({ mode: "fresh", screen: param("start") ? "create" : "home" }));
  const screen: Screen = pick.mode === mode ? pick.screen : "home";
  const show = (s: Screen) => setPick({ mode, screen: s });

  useEffect(() => {
    const demo = param("demo");
    const start = param("start");
    if (!demo && !start) return;
    if (demo) vault.enterDemo();
    if (start) vault.leaveDemo();
    const url = new URL(window.location.href);
    url.searchParams.delete("demo");
    url.searchParams.delete("start");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  if (mode === "loading") return <GateLoading />;
  if (mode === "demo" || mode === "unlocked") return <>{children}</>;
  if (screen === "restore") return <Restore onBack={() => show("home")} />;
  if (mode === "locked") return <Unlock onRestore={() => show("restore")} />;
  if (screen === "create") return <CreateVault onBack={() => show("home")} />;
  return <Welcome onCreate={() => show("create")} onRestore={() => show("restore")} />;
}
