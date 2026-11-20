"use client";

import { IconCheck } from "@tabler/icons-react";

import { SettingsHeader } from "@/components/settings/SettingsHeader";
import { ToggleRow } from "@/components/settings/ToggleRow";
import { usePreferences } from "@/hooks/usePreferences";
import { previewLengths } from "@/lib/preferences";

export default function DiscoveryPage() {
  const { preferences, update } = usePreferences();

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Discovery"
        description="How the Discover reels behave once that tab ships. Saved on this device."
      />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Preview length
        </h2>

        <ul className="grid grid-cols-3 gap-2">
          {previewLengths.map((length) => {
            const selected = preferences.previewLength === length;

            return (
              <li key={length}>
                <button
                  type="button"
                  onClick={() => update("previewLength", length)}
                  aria-pressed={selected}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                    selected
                      ? "border-primary/50 bg-card text-foreground"
                      : "border-border/60 bg-card/60 text-muted-foreground hover:border-border hover:bg-card"
                  }`}
                >
                  {selected ? (
                    <IconCheck aria-hidden stroke={2.4} className="size-3.5 text-primary" />
                  ) : null}
                  {length}s
                </button>
              </li>
            );
          })}
        </ul>

        <p className="px-1 text-xs text-muted-foreground/80">
          Short previews keep the free-tier catalogue budget low; 30s shows a full hook.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Reels
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Auto-advance"
            note="Roll into the next reel when a preview ends instead of waiting for a tap."
            checked={preferences.reelAutoplay}
            onChange={(value) => update("reelAutoplay", value)}
          />
          <ToggleRow
            title="Mood backdrop"
            note="Blur the artwork behind each reel to set the scene."
            checked={preferences.moodBackdrop}
            onChange={(value) => update("moodBackdrop", value)}
          />
        </ul>
      </section>
    </div>
  );
}
