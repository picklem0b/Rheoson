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

/** The class list next-themes writes onto <html> for each theme. */
export const themeClassNames: Record<ThemeName, string> = {
  midnight: "dark theme-midnight",
  ember: "dark theme-ember",
  frost: "theme-frost",
  clay: "theme-clay",
};

/** `dark:` utilities only apply to the two dark themes. */
export const darkThemes: ThemeName[] = ["midnight", "ember"];

export function themeLabel(name: string | null | undefined): string {
  return themes.find((theme) => theme.name === name)?.label ?? "Midnight";
}
