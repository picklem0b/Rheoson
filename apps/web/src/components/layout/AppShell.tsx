"use client";

import { PreferencesEffects } from "@/components/preferences/PreferencesEffects";
import { useGlobalShortcuts } from "@/hooks/useGlobalShortcuts";
import { usePreferences } from "@/hooks/usePreferences";
import { BottomNav } from "./BottomNav";
import { TopBar } from "./TopBar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { preferences } = usePreferences();
  useGlobalShortcuts();

  const navOnTop = preferences.navPosition === "top";
  const width = preferences.contentWidth === "wide" ? "max-w-7xl" : "max-w-5xl";

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <PreferencesEffects />
      <TopBar />
      {navOnTop ? <BottomNav placement="top" /> : null}
      <main className={`mx-auto w-full flex-1 px-3 pt-4 pb-32 ${width}`}>{children}</main>
      {navOnTop ? null : <BottomNav placement="bottom" />}
    </div>
  );
}
