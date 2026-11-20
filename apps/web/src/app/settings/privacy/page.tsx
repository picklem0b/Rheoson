"use client";

import { SettingsHeader } from "@/components/settings/SettingsHeader";
import { ToggleRow } from "@/components/settings/ToggleRow";
import { usePreferences } from "@/hooks/usePreferences";

export default function PrivacyPage() {
  const { preferences, update } = usePreferences();

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Privacy"
        description="What Rheoson remembers about your listening, and whether it is allowed to use it."
      />

      <ul className="flex flex-col gap-2">
        <ToggleRow
          title="Save listening history"
          note="Powers recent plays on Home and keeps your place in a queue."
          checked={preferences.saveHistory}
          onChange={(value) => update("saveHistory", value)}
        />
        <ToggleRow
          title="Personalised picks"
          note="Let your history shape Discover and the made-for-you rows."
          checked={preferences.personalisedPicks}
          onChange={(value) => update("personalisedPicks", value)}
        />
      </ul>

      <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card/40 px-3 py-3">
        <h2 className="text-sm font-medium">What is stored right now</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Only this browser: your theme, playback preferences and recent searches. There is no
          account yet, so no listening history leaves this device and no profile is built.
        </p>
      </div>
    </div>
  );
}
