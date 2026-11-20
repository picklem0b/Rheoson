"use client";

import { IconCheck } from "@tabler/icons-react";
import { useTheme } from "next-themes";

import { SettingsHeader } from "@/components/settings/SettingsHeader";
import {
  defaultTheme,
  modePartners,
  themeClassNames,
  themeLabel,
  themeMode,
  themes,
} from "@/lib/themes";

export default function AppearancePage() {
  const { theme, setTheme } = useTheme();
  const active = theme ?? defaultTheme;

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Appearance"
        description="Four themes, applied instantly and remembered on this device. The moon/sun button in the header flips the current theme to its partner; the sweep colours the screen as it goes."
      />

      <ul className="grid gap-3 sm:grid-cols-2">
        {themes.map((item) => {
          const selected = active === item.name;
          const mode = themeMode(item.name);
          const partner = themeLabel(modePartners[item.name]);

          return (
            <li key={item.name}>
              <button
                type="button"
                onClick={() => setTheme(item.name)}
                aria-pressed={selected}
                className={`flex w-full flex-col gap-3 rounded-2xl border p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                  selected
                    ? "border-primary/60 bg-card ring-1 ring-primary/30"
                    : "border-border/60 bg-card/60 hover:border-border hover:bg-card"
                }`}
              >
                <span
                  className={`${themeClassNames[item.name]} flex h-20 flex-col justify-end gap-1.5 rounded-xl border border-border/60 bg-background p-3`}
                >
                  <span className="h-1.5 w-10 rounded-full bg-primary" />
                  <span className="h-1.5 w-16 rounded-full bg-muted-foreground/60" />
                  <span className="h-1.5 w-12 rounded-full bg-muted-foreground/30" />
                </span>

                <span className="flex items-center gap-2">
                  <span className="text-sm font-medium">{item.label}</span>
                  <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                    {mode}
                  </span>
                  {selected ? (
                    <IconCheck aria-hidden stroke={2.4} className="ml-auto size-4 text-primary" />
                  ) : null}
                  {selected ? <span className="sr-only">Selected</span> : null}
                </span>

                <span className="text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </span>
                <span className="text-[11px] text-muted-foreground/70">
                  Mode button pairs with {partner}.
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
