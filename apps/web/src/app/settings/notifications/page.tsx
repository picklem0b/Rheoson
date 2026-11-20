"use client";

import { SettingsHeader } from "@/components/settings/SettingsHeader";
import { ToggleRow } from "@/components/settings/ToggleRow";
import { usePreferences } from "@/hooks/usePreferences";

export default function NotificationsPage() {
  const { preferences, update } = usePreferences();

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Notifications"
        description="Only what you opt into, nothing marketing-shaped. Your choices are saved on this device until sign-in is wired to deliver them."
      />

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

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        Delivery needs an account, so nothing is sent yet. These switches record your intent and
        start working the moment Clerk is connected.
      </p>
    </div>
  );
}
