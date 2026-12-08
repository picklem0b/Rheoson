"use client";

import { usePathname } from "next/navigation";

import { DesktopPlayer } from "@/components/player/DesktopPlayer";
import { PlayerBar, PlayerProgress } from "@/components/player/PlayerBar";
import { PlayerPanels } from "@/components/player/PlayerPanels";
import { PreferencesEffects } from "@/components/preferences/PreferencesEffects";
import { useGlobalShortcuts } from "@/hooks/useGlobalShortcuts";
import { usePreferences } from "@/hooks/usePreferences";
import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

/* Screens that live inside a tab: the dock belongs to the tab, not to them. */
const nestedPrefixes = ["/artist/", "/library/", "/album/", "/playlist/"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { preferences } = usePreferences();
  const { track } = usePreviewPlayer();
  useGlobalShortcuts();

  /* Now Playing, the landing page and the two entrances own the whole screen:
     no header, no rail, no mini player. */
  const immersive =
    pathname.startsWith("/nowplaying") ||
    pathname.startsWith("/welcome") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/join");

  /* Search and Settings are destinations, not tabs. The dock would offer a tab
     bar and a player at once, so the player takes the dock's place. */
  const dockHidden =
    pathname.startsWith("/search") ||
    pathname.startsWith("/settings") ||
    nestedPrefixes.some((prefix) => pathname.startsWith(prefix));

  /* Chat owns its composer: the bar would cover the field the listener is
     typing in. Discover is a full-screen reel with its own transport, so the
     bar would cover the card and the Up next list. Every other tab keeps the
     player. */
  const showPlayer =
    Boolean(track) && !pathname.startsWith("/chat") && !pathname.startsWith("/discover");

  const navOnTop = preferences.navPosition === "top";
  const showDock = !dockHidden;
  const width = preferences.contentWidth === "wide" ? "max-w-7xl" : "max-w-5xl";
  /* The dock and the desktop strip have different heights: both get room to
     clear their own footprint. */
  const padding = showPlayer
    ? showDock
      ? "pb-52 lg:pb-32"
      : "pb-32 lg:pb-32"
    : showDock
      ? "pb-32 lg:pb-16"
      : "pb-16";

  if (immersive) {
    return (
      <div className="min-h-svh bg-background text-foreground">
        <PreferencesEffects />
        {children}
        <PlayerPanels />
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <PreferencesEffects />
      <Sidebar />

      <div className="flex min-h-svh flex-col lg:pl-[15.5rem]">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[2px] focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-ring"
        >
          Skip to content
        </a>
        <TopBar />
        {navOnTop && showDock ? (
          <div className="lg:hidden">
            <BottomNav placement="top" />
          </div>
        ) : null}
        <main
          id="main"
          className={`mx-auto w-full flex-1 px-3 pt-4 transition-[padding] duration-300 lg:px-8 lg:pt-6 ${padding} ${width}`}
        >
          {children}
        </main>

        <PlayerPanels />

        {/* Desktop: the transport is fixed to the floor beside the rail. */}
        {showPlayer ? <DesktopPlayer /> : null}

        {/* Screens without a dock still keep a floor player on a phone. */}
        {showPlayer && (navOnTop || !showDock) ? (
          <div className="lg:hidden">
            <PlayerBar />
          </div>
        ) : null}

        {navOnTop || !showDock ? null : (
          <div className="lg:hidden">
            <BottomNav placement="bottom">
              {showPlayer ? (
                <>
                  <PlayerBar variant="docked" />
                  <PlayerProgress />
                </>
              ) : null}
            </BottomNav>
          </div>
        )}
      </div>
    </div>
  );
}
