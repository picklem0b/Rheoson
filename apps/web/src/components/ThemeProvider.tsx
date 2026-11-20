"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

import { defaultTheme, themeClassNames, themeNames } from "@/lib/themes";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={defaultTheme}
      disableTransitionOnChange
      enableSystem={false}
      storageKey="cadence-theme"
      themes={themeNames}
      value={themeClassNames}
    >
      {children}
    </NextThemesProvider>
  );
}
