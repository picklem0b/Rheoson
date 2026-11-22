"use client";

import { IconArrowRight, IconUserCircle } from "@tabler/icons-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { SettingRow } from "@/components/settings/SettingRow";
import { usePreferences } from "@/hooks/usePreferences";
import { appSettings, settingsGroups } from "@/lib/appSettings";
import { fontChoices, glassModes, textSizes } from "@/lib/preferences";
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
    about: "Free and open",
  };

  return (
    <div className="settings-page flex flex-col gap-7">
      <header className="flex flex-col gap-2 border-b border-foreground/50 pb-4">
        <p className="eyebrow text-primary">On this device</p>
        <h1 className="font-display text-[38px] leading-none tracking-[-0.025em]">Settings</h1>
        <p className="max-w-prose text-[12.5px] leading-relaxed text-muted-foreground">
          Everything here applies the moment you change it and stays in this browser. Your profile,
          privacy and devices live in the Profile tab.
        </p>
      </header>

      {/* The current setup in one line, so the index never needs opening a
          section just to remember what is on. */}
      <section
        aria-label="Current setup"
        className="glass grid grid-cols-2 gap-y-3 rounded-[18px] px-4 py-3 sm:grid-cols-4 sm:gap-y-0"
      >
        <div className="border-foreground/15 pr-3 sm:border-r">
          <p className="eyebrow text-[8px] text-muted-foreground">Stock</p>
          <p className="mt-1 truncate font-display text-[18px] leading-none">
            {themeLabel(mounted ? theme : undefined)}
          </p>
        </div>
        <div className="border-foreground/15 px-0 sm:border-r sm:px-3">
          <p className="eyebrow text-[8px] text-muted-foreground">Type</p>
          <p className="mt-1 truncate font-display text-[18px] leading-none">
            {font?.label ?? "Instrument"}
          </p>
        </div>
        <div className="border-foreground/15 pr-3 sm:border-r sm:px-3">
          <p className="eyebrow text-[8px] text-muted-foreground">Size</p>
          <p className="mt-1 truncate font-display text-[18px] leading-none">
            {size?.label ?? "Medium"}
          </p>
        </div>
        <Link href="/settings/appearance" className="group min-w-0 pl-0 outline-none sm:pl-3">
          <p className="eyebrow text-[8px] text-muted-foreground">Glass</p>
          <p className="mt-1 flex items-center gap-1 truncate font-display text-[18px] leading-none transition-colors group-hover:text-primary">
            {glassModes.find((mode) => mode.id === preferences.glassMode)?.label ?? "Liquid glass"}
            <IconArrowRight
              aria-hidden
              stroke={1.8}
              className="size-3 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
            />
          </p>
        </Link>
      </section>

      <Link
        href="/profile"
        className="group flex items-center gap-3 rounded-[18px] border border-foreground/15 bg-card/60 px-3 py-3 outline-none transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
          <IconUserCircle aria-hidden stroke={1.7} className="size-[18px]" />
        </span>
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

      {settingsGroups.map((group) => {
        const rows = appSettings.filter((item) => item.group === group);

        return (
          <section key={group} className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h2 className="font-display text-[21px] leading-none tracking-[-0.015em]">{group}</h2>
              <span className="eyebrow text-[8px] tracking-[0.16em] text-muted-foreground">
                {rows.length} {rows.length === 1 ? "setting" : "settings"}
              </span>
            </div>

            <ul className="flex flex-col overflow-hidden rounded-[18px] border border-foreground/15 pane">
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

      <nav aria-label="Legal" className="flex flex-wrap gap-2">
        {[
          { label: "Privacy policy", href: "/privacy" },
          { label: "Terms of service", href: "/terms" },
          { label: "Open source licence", href: "/licence" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-full border border-border/70 px-3 py-1.5 text-[12px] font-medium text-muted-foreground outline-none transition-colors hover:border-border hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <p className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1 text-[8px] leading-relaxed tracking-[0.14em] text-muted-foreground">
        Saved on this device.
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
