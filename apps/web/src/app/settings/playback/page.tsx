"use client";

import { IconCheck } from "@tabler/icons-react";

import { SettingsHeader } from "@/components/settings/SettingsHeader";
import { ToggleRow } from "@/components/settings/ToggleRow";
import { usePreferences } from "@/hooks/usePreferences";
import { audioQualities } from "@/lib/preferences";

export default function PlaybackPage() {
  const { preferences, update } = usePreferences();

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Playback"
        description="How audio is fetched and what the queue does when a track ends. Saved on this device."
      />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Audio quality
        </h2>

        <ul className="flex flex-col gap-2">
          {audioQualities.map((quality) => {
            const selected = preferences.quality === quality.id;

            return (
              <li key={quality.id}>
                <button
                  type="button"
                  onClick={() => update("quality", quality.id)}
                  aria-pressed={selected}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                    selected
                      ? "border-primary/50 bg-card"
                      : "border-border/60 bg-card/60 hover:border-border hover:bg-card"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{quality.label}</span>
                    <span className="block text-xs text-muted-foreground">{quality.note}</span>
                  </span>
                  {selected ? (
                    <IconCheck aria-hidden stroke={2.4} className="size-4 shrink-0 text-primary" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Queue
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Autoplay next track"
            note="Keep playing when the queue runs out instead of stopping."
            checked={preferences.autoplay}
            onChange={(value) => update("autoplay", value)}
          />
          <ToggleRow
            title="Normalise volume"
            note="Evens out loud and quiet masters so nothing jumps."
            checked={preferences.normalizeVolume}
            onChange={(value) => update("normalizeVolume", value)}
          />
        </ul>
      </section>

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        Quality is a request to the catalogue, not a guarantee: Audius serves what it has, so “best
        available” can still be a modest bitrate.
      </p>
    </div>
  );
}
