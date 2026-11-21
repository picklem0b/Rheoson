"use client";

import { APP_VERSION } from "@music/shared";
import { IconArrowRight, IconUserCircle } from "@tabler/icons-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { SettingRow } from "@/components/settings/SettingRow";
import { usePreferences } from "@/hooks/usePreferences";
import { appSettings, settingsGroups } from "@/lib/appSettings";
import { fontChoices, textSizes } from "@/lib/preferences";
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

  const font = fontChoices.find((choice) => choice.id === preferences.fontFamily);
  const size = textSizes.find((choice) => choice.id === preferences.textSize);

  const values: Record<string, string> = {
    appearance: `${themeLabel(mounted ? theme : undefined)} · ${font?.label ?? "Instrument"} · ${
      size?.label ?? "Medium"
    }`,
    playback: preferences.autoplay ? "Autoplay on" : "Autoplay off",
    discovery: `${preferences.previewLength}s previews`,
    sounds: preferences.soundEffects ? "On" : "Off",
    storage: preferences.saveHistory ? "History kept" : "History off",
    shortcuts: "⌘\u00A0K · Alt\u00A01–5",
    connections: "Audius",
    advanced: preferences.reduceMotion ? "Motion reduced" : "Standard",
    about: `v${APP_VERSION}`,
  };

  return (
    <div className="settings-page flex flex-col gap-8">
      <header className="flex flex-col gap-2 border-b-2 border-foreground/70 pb-4">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">This device</p>
          <p className="eyebrow text-muted-foreground">
            {appSettings.length} sections · v{APP_VERSION}
          </p>
        </div>
        <h1 className="font-display text-[34px] leading-none tracking-[-0.02em]">Settings</h1>
        <p className="max-w-prose text-[12px] leading-relaxed text-muted-foreground">
          Everything here is stored in this browser and applies the moment you change it. Your
          account — profile, privacy, devices — lives in Profile.
        </p>
      </header>

      {/* The current setup in one line, so the index never needs opening a
          section just to remember what is on. */}
      <section
        aria-label="Current setup"
        className="grid grid-cols-3 border-y border-foreground/30"
      >
        <div className="border-r border-foreground/25 py-2.5 pr-3">
          <p className="eyebrow text-[8px]">Stock</p>
          <p className="mt-1 truncate font-display text-[17px] leading-none">
            {themeLabel(mounted ? theme : undefined)}
          </p>
        </div>
        <div className="border-r border-foreground/25 px-3 py-2.5">
          <p className="eyebrow text-[8px]">Type</p>
          <p className="mt-1 truncate font-display text-[17px] leading-none">
            {font?.label ?? "Instrument"}
          </p>
        </div>
        <div className="py-2.5 pl-3">
          <p className="eyebrow text-[8px]">Size</p>
          <p className="mt-1 truncate font-display text-[17px] leading-none">
            {size?.label ?? "Medium"}
          </p>
        </div>
      </section>

      <Link
        href="/profile"
        className="group flex items-center gap-3 border-b border-foreground/40 px-1 py-3 outline-none transition-colors hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <IconUserCircle aria-hidden stroke={1.7} className="size-[18px] text-primary" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[18px] leading-none">Account settings</span>
          <span className="mt-1 block text-[11px] leading-relaxed text-muted-foreground">
            Profile, privacy &amp; security, activity and devices live in the Profile tab.
          </span>
        </span>
        <IconArrowRight
          aria-hidden
          stroke={1.8}
          className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
        />
      </Link>

      {settingsGroups.map((group, index) => {
        const rows = appSettings.filter((item) => item.group === group);

        return (
          <section key={group} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3 border-b border-foreground/55 pb-1.5">
              <h2 className="font-display text-[19px] leading-none">{group}</h2>
              <span className="eyebrow font-mono">{String(index + 1).padStart(2, "0")}</span>
            </div>

            <ul className="flex flex-col">
              {rows.map((item) => (
                <SettingRow
                  key={item.id}
                  icon={item.icon}
                  title={item.title}
                  summary={item.summary}
                  hint={item.hint}
                  href={item.href}
                  value={values[item.id]}
                />
              ))}
            </ul>
          </section>
        );
      })}

      <p className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1 text-[8px] leading-relaxed tracking-[0.14em] text-muted-foreground">
        Nothing here is an account setting, and nothing here leaves the device.
        <Link
          href="/welcome"
          className="ml-auto border-b border-foreground/40 pb-0.5 text-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          Read the front page
        </Link>
      </p>
    </div>
  );
}
