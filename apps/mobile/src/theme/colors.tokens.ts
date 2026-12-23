export const colors = {
  light: {
    background: '#FFFFFF',
    surface: '#F4F4F6',
    text: '#111113',
    textSecondary: '#5F6368',
    accent: '#FF1477',
  },
  dark: {
    background: '#080809',
    surface: '#151518',
    text: '#F7F7F8',
    textSecondary: '#A4A4AD',
    accent: '#FF1477',
  },
} as const;

export type ColorSchemeName = keyof typeof colors;
export type ThemeColors = (typeof colors)[ColorSchemeName];
