"use client";

import { APP_VERSION } from "@music/shared";
import { IconArrowRight, IconUserCircle } from "@tabler/icons-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { SettingRow } from "@/components/settings/SettingRow";
import { usePreferences } from "@/hooks/usePreferences";
import { appSettings } from "@/lib/appSettings";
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

  const values: Record<string, string> = {
    appearance: themeLabel(mounted ? theme : undefined),
    playback: preferences.autoplay ? "Autoplay on" : "Autoplay off",
    discovery: `${preferences.previewLength}s previews`,
    shortcuts: "⌘\u00A0K, Alt\u00A01–5",
    connections: "Audius",
    about: `v${APP_VERSION}`,
  };

  return (
    <div className="settings-page flex flex-col gap-7">
      <header className="flex flex-col gap-2 border-b-2 border-foreground/70 pb-4">
        <p className="eyebrow">This device</p>
        <h1 className="font-display text-[34px] leading-none tracking-[-0.02em]">Settings</h1>
        <p className="max-w-prose text-[12px] leading-relaxed text-muted-foreground">
          Playback, appearance and storage, kept in this browser. Account details live in Profile.
        </p>
      </header>

      <Link
        href="/profile"
        className="group flex items-center gap-3 border-b border-foreground/40 px-1 py-3 outline-none transition-colors hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <IconUserCircle aria-hidden stroke={1.7} className="size-[18px] text-primary" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[18px] leading-none">Account settings</span>
          <span className="mt-1 block text-[11px] leading-relaxed text-muted-foreground">
            Profile, privacy &amp; security, activity, subscription and devices live in the Profile
            tab.
          </span>
        </span>
        <IconArrowRight
          aria-hidden
          stroke={1.8}
          className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
        />
      </Link>

      <p className="eyebrow">Sections</p>

      <ul className="flex flex-col">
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
