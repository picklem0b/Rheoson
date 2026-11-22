"use client";

import { OptionGroup } from "@/components/settings/OptionGroup";
import { ToggleRow } from "@/components/settings/ToggleRow";
import { usePreferences } from "@/hooks/usePreferences";
import { previewLengths } from "@/lib/preferences";

const previewNotes: Record<(typeof previewLengths)[number], string> = {
  15: "A short hook.",
  30: "The hook, start to finish.",
  45: "Hook plus a verse.",
};

export default function DiscoveryPage() {
  const { preferences, update } = usePreferences();

  return (
    <div className="settings-page flex flex-col gap-6">
      <OptionGroup
        title="Preview length"
        options={previewLengths.map((length) => ({
          value: length,
          label: `${length} seconds`,
          note: previewNotes[length],
        }))}
        value={preferences.previewLength}
        onChange={(value) => update("previewLength", value)}
        layout="grid"
        note="Short previews keep the free-tier catalogue budget low; 30 seconds plays a full hook."
      />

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
