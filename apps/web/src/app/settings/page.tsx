"use client";

import { APP_VERSION } from "@music/shared";
import { useTheme } from "next-themes";

import { SettingRow } from "@/components/settings/SettingRow";
import { usePreferences } from "@/hooks/usePreferences";
import { qualityLabel } from "@/lib/preferences";
import { settingsGroups } from "@/lib/settingsGroups";
import { themeLabel } from "@/lib/themes";

export default function SettingsPage() {
  const { theme } = useTheme();
  const { preferences } = usePreferences();

  const values: Record<string, string> = {
    appearance: themeLabel(theme),
    playback: qualityLabel(preferences.quality),
    about: `v${APP_VERSION}`,
  };

  return (
    <div className="flex flex-col gap-7">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Account settings live with your sign-in and follow you around. App settings stay on this
          device. Tap the <span aria-hidden>?</span> on any row to see what it controls.
        </p>
      </header>

      {settingsGroups.map((group) => (
        <section key={group.id} className="flex flex-col gap-2">
          <div className="space-y-0.5 px-1">
            <h2 className="text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {group.title}
            </h2>
            <p className="text-xs text-muted-foreground/80">{group.note}</p>
          </div>

          <ul className="flex flex-col gap-2">
            {group.items.map((item) => (
              <SettingRow
                key={item.id}
                icon={item.icon}
                title={item.title}
                hint={item.hint}
                href={item.href}
                value={item.href ? values[item.id] : undefined}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
