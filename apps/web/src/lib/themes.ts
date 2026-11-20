export type ThemeMode = "dark" | "light";

export const themes = [
  {
    name: "midnight",
    label: "Midnight",
    description: "Deep blue-black with a cold sky accent.",
  },
  {
    name: "ember",
    label: "Ember",
    description: "Warm charcoal with an amber accent.",
  },
  {
    name: "frost",
    label: "Frost",
    description: "Cool white with a crisp sky accent.",
  },
  {
    name: "clay",
    label: "Clay",
    description: "Warm paper with a terracotta accent.",
  },
] as const;

export type ThemeName = (typeof themes)[number]["name"];

export type ThemeDefinition = (typeof themes)[number];

export const defaultTheme: ThemeName = "midnight";

export const themeNames: string[] = themes.map((theme) => theme.name);

/**
 * The class next-themes writes onto <html> for each theme.
 *
 * Exactly one token per theme: next-themes passes this straight to
 * `classList.add()`, and a token containing a space throws InvalidCharacterError,
 * which silently kills every theme switch. Dark mode is expressed by the theme
 * class itself, not by a separate `dark` class.
 */
export const themeClassNames: Record<ThemeName, string> = {
  midnight: "theme-midnight",
  ember: "theme-ember",
  frost: "theme-frost",
  clay: "theme-clay",
};

export const themeModes: Record<ThemeName, ThemeMode> = {
  midnight: "dark",
  ember: "dark",
  frost: "light",
  clay: "light",
};

/** Which theme the header's moon/sun button flips to: the same palette, other mode. */
export const modePartners: Record<ThemeName, ThemeName> = {
  midnight: "frost",
  ember: "clay",
  frost: "midnight",
  clay: "ember",
};

export function themeLabel(name: string | null | undefined): string {
  return themes.find((theme) => theme.name === name)?.label ?? "Midnight";
}

export function themeMode(name: string | null | undefined): ThemeMode {
  return themeModes[name as ThemeName] ?? "dark";
}

export function isDarkTheme(name: string | null | undefined): boolean {
  return themeMode(name) === "dark";
}

export function modePartner(name: string | null | undefined): ThemeName {
  return modePartners[name as ThemeName] ?? defaultTheme;
}

/**
 * The background a theme actually paints, read from its own token block so the
 * mode sweep matches globals.css without a second list of colour values.
 */
export function readThemeBackground(name: ThemeName): string {
  if (typeof document === "undefined") {
    return "var(--background)";
  }

  const probe = document.createElement("div");
  probe.className = themeClassNames[name];
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none";
  document.body.append(probe);

  const value = getComputedStyle(probe).getPropertyValue("--background").trim();
  probe.remove();

  return value || "var(--background)";
}
