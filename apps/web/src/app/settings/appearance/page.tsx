"use client";

import { IconArrowLeft, IconCheck } from "@tabler/icons-react";
import Link from "next/link";
import { useTheme } from "next-themes";

import { defaultTheme, themeClassNames, themes } from "@/lib/themes";

export default function AppearancePage() {
  const { theme, setTheme } = useTheme();
  const active = theme ?? defaultTheme;

  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-3">
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <IconArrowLeft aria-hidden stroke={2} className="size-3.5" />
          Settings
        </Link>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Appearance</h1>
          <p className="text-sm text-muted-foreground">
            Four themes, applied instantly and remembered on this device.
          </p>
        </div>
      </header>

      <ul className="grid gap-3 sm:grid-cols-2">
        {themes.map((item) => {
          const selected = active === item.name;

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
                  {selected ? (
                    <IconCheck aria-hidden stroke={2.4} className="size-4 text-primary" />
                  ) : null}
                  {selected ? <span className="sr-only">Selected</span> : null}
                </span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
