"use client";

import { PlayerBar } from "@/components/player/PlayerBar";
import { PreferencesEffects } from "@/components/preferences/PreferencesEffects";
import { useGlobalShortcuts } from "@/hooks/useGlobalShortcuts";
import { usePreferences } from "@/hooks/usePreferences";
import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { BottomNav } from "./BottomNav";
import { TopBar } from "./TopBar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { preferences } = usePreferences();
  const { track } = usePreviewPlayer();
  useGlobalShortcuts();

  const navOnTop = preferences.navPosition === "top";
  const width = preferences.contentWidth === "wide" ? "max-w-7xl" : "max-w-5xl";

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <PreferencesEffects />
      <TopBar />
      {navOnTop ? <BottomNav placement="top" /> : null}
      <main
        className={`mx-auto w-full flex-1 px-3 pt-4 transition-[padding] duration-300 ${
          track ? "pb-44" : "pb-32"
        } ${width}`}
      >
        {children}
      </main>
      <PlayerBar aboveNav={!navOnTop} />
      {navOnTop ? null : <BottomNav placement="bottom" />}
    </div>
  );
}
