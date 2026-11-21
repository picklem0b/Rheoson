"use client";

import { ToggleRow } from "@/components/settings/ToggleRow";
import { usePreferences } from "@/hooks/usePreferences";

export default function PlaybackPage() {
  const { preferences, update } = usePreferences();

  return (
    <div className="settings-page flex flex-col gap-6">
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
        </ul>
      </section>

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        The queue, the track you were on, shuffle and repeat are saved on this device and restored
        when you come back. Playback itself only restarts once you press play.
      </p>
    </div>
  );
}
