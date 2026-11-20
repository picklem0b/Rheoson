"use client";

import { IconPlayerPlay } from "@tabler/icons-react";
import { useEffect, useState } from "react";

import { OptionGroup } from "@/components/settings/OptionGroup";
import { SettingsHeader } from "@/components/settings/SettingsHeader";
import { ToggleRow } from "@/components/settings/ToggleRow";
import { usePreferences } from "@/hooks/usePreferences";
import { playChime } from "@/lib/chime";
import { chimeVolumes, chimeVolumeValue } from "@/lib/preferences";

export default function NotificationsPage() {
  const { preferences, update } = usePreferences();
  const [played, setPlayed] = useState(false);

  useEffect(() => {
    if (!played) {
      return;
    }

    const timer = window.setTimeout(() => setPlayed(false), 2000);

    return () => window.clearTimeout(timer);
  }, [played]);

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Notifications"
        description="Sound feedback on this device, plus what you want to hear about. Nothing is delivered until sign-in is wired."
      />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Sounds
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Sound effects"
            note="Play the short chime when an action confirms. Synthesised on device — no audio is downloaded."
            checked={preferences.soundEffects}
            onChange={(value) => update("soundEffects", value)}
          />

          <li className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">
                {played ? "Played at the chosen volume" : "Test sound effect"}
              </span>
              <span className="block text-xs text-muted-foreground">
                Plays the chime now, even while sound effects are off.
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                playChime(chimeVolumeValue(preferences.chimeVolume));
                setPlayed(true);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconPlayerPlay aria-hidden stroke={1.8} className="size-3.5" />
              Play
            </button>
          </li>
        </ul>
      </section>

      <OptionGroup
        title="Chime volume"
        value={preferences.chimeVolume}
        onChange={(value) => update("chimeVolume", value)}
        options={chimeVolumes.map(({ id, label, note }) => ({ value: id, label, note }))}
        layout="grid"
      />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Activity
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="New releases"
            note="An artist you follow drops something new."
            checked={preferences.notifyReleases}
            onChange={(value) => update("notifyReleases", value)}
          />
          <ToggleRow
            title="Playlist updates"
            note="A playlist you saved or share gets new tracks."
            checked={preferences.notifyPlaylists}
            onChange={(value) => update("notifyPlaylists", value)}
          />
          <ToggleRow
            title="Follower activity"
            note="Someone follows you or saves one of your playlists."
            checked={preferences.notifyFollowers}
            onChange={(value) => update("notifyFollowers", value)}
          />
        </ul>
      </section>

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        The chime works today. Release, playlist and follower alerts need an account to deliver
        from, so these switches record your intent and start sending the moment Clerk is connected.
      </p>
    </div>
  );
}
