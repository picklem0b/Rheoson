"use client";

import { APP_VERSION } from "@music/shared";
import { useTheme } from "next-themes";

import { SettingRow } from "@/components/settings/SettingRow";
import { settingsSections } from "@/lib/settingsSections";
import { themeLabel } from "@/lib/themes";

export default function SettingsPage() {
  const { theme } = useTheme();

  const values: Record<string, string> = {
    appearance: themeLabel(theme),
    about: `v${APP_VERSION}`,
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Pick a section. Tap the <span aria-hidden>?</span> for what it controls.
        </p>
      </header>

      <ul className="flex flex-col gap-2">
        {settingsSections.map((section) => (
          <SettingRow
            key={section.id}
            icon={section.icon}
            title={section.title}
            hint={section.hint}
            href={section.href}
            value={values[section.id]}
          />
        ))}
      </ul>
    </div>
  );
}
