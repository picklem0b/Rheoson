"use client";

import { APP_VERSION } from "@music/shared";
import { IconArrowRight, IconUserCircle } from "@tabler/icons-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { SettingRow } from "@/components/settings/SettingRow";
import { usePreferences } from "@/hooks/usePreferences";
import { appSettings } from "@/lib/appSettings";
import { qualityLabel } from "@/lib/preferences";
import { themeLabel } from "@/lib/themes";

export default function SettingsPage() {
  const { theme } = useTheme();
  const { preferences } = usePreferences();
  const [mounted, setMounted] = useState(false);

  /* next-themes has no theme during SSR: rendering the stored name straight
     away made the server and client disagree on this row's value. */
  useEffect(() => {
    setMounted(true);
  }, []);

  const notificationCount = [
    preferences.notifyReleases,
    preferences.notifyPlaylists,
    preferences.notifyFollowers,
  ].filter(Boolean).length;

  const values: Record<string, string> = {
    appearance: themeLabel(mounted ? theme : undefined),
    playback: qualityLabel(preferences.quality),
    discovery: `${preferences.previewLength}s previews`,
    notifications: `${notificationCount} on`,
    activity: preferences.pauseActivity
      ? "Paused"
      : preferences.activityVisibility === "friends"
        ? "Friends"
        : "Just me",
    privacy: preferences.saveSearchHistory ? "History on" : "History off",
    shortcuts: "⌘K, Alt 1–5",
    connections: "Audius",
    about: `v${APP_VERSION}`,
  };

  return (
    <div className="settings-page flex flex-col gap-6">
      <Link
        href="/profile"
        className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/40 px-3 py-2.5 text-sm outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <IconUserCircle aria-hidden stroke={1.7} className="size-[18px] text-muted-foreground" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Account settings</span>
          <span className="block text-xs text-muted-foreground">
            Profile, privacy &amp; security, subscription and devices live in the Profile tab.
          </span>
        </span>
        <IconArrowRight aria-hidden stroke={1.8} className="size-4 text-muted-foreground" />
      </Link>

      <ul className="flex flex-col gap-2">
        {appSettings.map((item) => (
          <SettingRow
            key={item.id}
            icon={item.icon}
            title={item.title}
            hint={item.hint}
            href={item.href}
            value={values[item.id]}
          />
        ))}
      </ul>
    </div>
  );
}
