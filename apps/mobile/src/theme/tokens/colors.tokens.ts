/** Four app themes, semantic color names, AMOLED blending, and OS scheme resolution. */
import { mixHex } from './color.util';

export const themeNames = ['light', 'dark', 'blueCity', 'darkAmber'] as const;

export type ThemeName = (typeof themeNames)[number];

export const themeLabels: Record<ThemeName, string> = {
  light: 'Signature Light',
  dark: 'Signature Dark',
  blueCity: 'Blue City',
  darkAmber: 'Dark Amber',
};

export const themeShortLabels: Record<ThemeName, string> = {
  light: 'Light',
  dark: 'Dark',
  blueCity: 'Blue City',
  darkAmber: 'Dark Amber',
};

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceDim: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  surfaceVariant: string;
  surfaceBright: string;
  onSurface: string;
  onSurfaceVariant: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  scrim: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  success: string;
  onSuccess: string;
  successContainer: string;
  onSuccessContainer: string;
  warning: string;
  onWarning: string;
  warningContainer: string;
  onWarningContainer: string;
  info: string;
  onInfo: string;
  infoContainer: string;
  onInfoContainer: string;
}

const light: ThemeColors = {
  background: '#FFF7F9',
  surface: '#FFF7F9',
  surfaceDim: '#F4E6EC',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#FDF3F7',
  surfaceContainer: '#F9EBF0',
  surfaceContainerHigh: '#F3E3E9',
  surfaceContainerHighest: '#EDDCE2',
  surfaceVariant: '#F4E2E9',
  surfaceBright: '#FFFFFF',
  onSurface: '#1E0F16',
  onSurfaceVariant: '#55404A',
  primary: '#B0004F',
  onPrimary: '#FFFFFF',
  primaryContainer: '#FFD9E4',
  onPrimaryContainer: '#3E0018',
  secondary: '#8F4A64',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#FFD9E4',
  onSecondaryContainer: '#3B071C',
  tertiary: '#7A5068',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FFD8E7',
  onTertiaryContainer: '#311024',
  outline: '#88707B',
  outlineVariant: '#DCC4CD',
  inverseSurface: '#342F33',
  inverseOnSurface: '#F8EEF2',
  inversePrimary: '#FFB1C9',
  scrim: '#000000',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',
  success: '#1B6B3A',
  onSuccess: '#FFFFFF',
  successContainer: '#A6F4B8',
  onSuccessContainer: '#00210A',
  warning: '#7A5900',
  onWarning: '#FFFFFF',
  warningContainer: '#FFDF9E',
  onWarningContainer: '#261A00',
  info: '#1F5FA8',
  onInfo: '#FFFFFF',
  infoContainer: '#D4E3FF',
  onInfoContainer: '#001B3D',
};

const dark: ThemeColors = {
  background: '#0C0C0E',
  surface: '#0C0C0E',
  surfaceDim: '#0C0C0E',
  surfaceContainerLowest: '#070709',
  surfaceContainerLow: '#111113',
  surfaceContainer: '#161619',
  surfaceContainerHigh: '#1C1C20',
  surfaceContainerHighest: '#232328',
  surfaceVariant: '#1E1E23',
  surfaceBright: '#2A2A30',
  onSurface: '#F5E9EF',
  onSurfaceVariant: '#D3BCC8',
  primary: '#FF1477',
  onPrimary: '#FFFFFF',
  primaryContainer: '#5C0F33',
  onPrimaryContainer: '#FFD8E6',
  secondary: '#FF7FB0',
  onSecondary: '#3A0018',
  secondaryContainer: '#5A1236',
  onSecondaryContainer: '#FFD8E6',
  tertiary: '#FFB0C8',
  onTertiary: '#4A0A22',
  tertiaryContainer: '#6B153C',
  onTertiaryContainer: '#FFD9E3',
  outline: '#9C8792',
  outlineVariant: '#4D3A45',
  inverseSurface: '#F5E9EF',
  inverseOnSurface: '#231A28',
  inversePrimary: '#B0004F',
  scrim: '#000000',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  success: '#7ADB95',
  onSuccess: '#00391A',
  successContainer: '#0D5127',
  onSuccessContainer: '#A6F4B8',
  warning: '#F5C14E',
  onWarning: '#402D00',
  warningContainer: '#5C4200',
  onWarningContainer: '#FFDF9E',
  info: '#A9C7FF',
  onInfo: '#003064',
  infoContainer: '#124881',
  onInfoContainer: '#D4E3FF',
};

const blueCity: ThemeColors = {
  background: '#F5F9FF',
  surface: '#F5F9FF',
  surfaceDim: '#DCE6F5',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#ECF3FD',
  surfaceContainer: '#E3EDFA',
  surfaceContainerHigh: '#D7E5F6',
  surfaceContainerHighest: '#CADCF1',
  surfaceVariant: '#D9E6F6',
  surfaceBright: '#FFFFFF',
  onSurface: '#111C2B',
  onSurfaceVariant: '#44536A',
  primary: '#0B5FCC',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D5E3FF',
  onPrimaryContainer: '#001A41',
  secondary: '#3E608C',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#D5E3FF',
  onSecondaryContainer: '#0B1C30',
  tertiary: '#006874',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#97F0FF',
  onTertiaryContainer: '#001F24',
  outline: '#74839A',
  outlineVariant: '#C3D0E4',
  inverseSurface: '#263141',
  inverseOnSurface: '#ECF1FA',
  inversePrimary: '#A9C7FF',
  scrim: '#000000',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',
  success: '#1B6B3A',
  onSuccess: '#FFFFFF',
  successContainer: '#A6F4B8',
  onSuccessContainer: '#00210A',
  warning: '#7A5900',
  onWarning: '#FFFFFF',
  warningContainer: '#FFDF9E',
  onWarningContainer: '#261A00',
  info: '#0B5FCC',
  onInfo: '#FFFFFF',
  infoContainer: '#D5E3FF',
  onInfoContainer: '#001A41',
};

const darkAmber: ThemeColors = {
  background: '#120E08',
  surface: '#120E08',
  surfaceDim: '#120E08',
  surfaceContainerLowest: '#0B0804',
  surfaceContainerLow: '#17120B',
  surfaceContainer: '#1F1810',
  surfaceContainerHigh: '#261E14',
  surfaceContainerHighest: '#30251A',
  surfaceVariant: '#2A2117',
  surfaceBright: '#3D3020',
  onSurface: '#F5E7D3',
  onSurfaceVariant: '#D8C3A9',
  primary: '#FFB951',
  onPrimary: '#452B00',
  primaryContainer: '#633F00',
  onPrimaryContainer: '#FFDEAC',
  secondary: '#E4C08A',
  onSecondary: '#422C08',
  secondaryContainer: '#5B411B',
  onSecondaryContainer: '#FFDEAC',
  tertiary: '#C8C58C',
  onTertiary: '#31320B',
  tertiaryContainer: '#48491F',
  onTertiaryContainer: '#E5E2A7',
  outline: '#A28E77',
  outlineVariant: '#554638',
  inverseSurface: '#F5E7D3',
  inverseOnSurface: '#382E22',
  inversePrimary: '#825600',
  scrim: '#000000',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  success: '#7ADB95',
  onSuccess: '#00391A',
  successContainer: '#0D5127',
  onSuccessContainer: '#A6F4B8',
  warning: '#F5C14E',
  onWarning: '#402D00',
  warningContainer: '#5C4200',
  onWarningContainer: '#FFDF9E',
  info: '#A9C7FF',
  onInfo: '#003064',
  infoContainer: '#124881',
  onInfoContainer: '#D4E3FF',
};

export const themes = {
  light,
  dark,
  blueCity,
  darkAmber,
} as const satisfies Record<ThemeName, ThemeColors>;

export const amoledBlend = {
  surfaceContainerLow: 0.72,
  surfaceContainer: 0.56,
  surfaceContainerHigh: 0.4,
  surfaceContainerHighest: 0.25,
  surfaceVariant: 0.5,
  surfaceBright: 0.4,
} as const;

export function isDarkThemeName(name: ThemeName): boolean {
  return name === 'dark' || name === 'darkAmber';
}

export function resolveSystemThemeName(
  scheme: 'light' | 'dark' | null | undefined,
): ThemeName {
  return scheme === 'dark' ? 'dark' : 'light';
}

export function applyAmoledTheme(colors: ThemeColors): ThemeColors {
  const result: ThemeColors = {
    ...colors,
    background: '#000000',
    surface: '#000000',
    surfaceDim: '#000000',
    surfaceContainerLowest: '#000000',
  };

  const blendedKeys = Object.keys(amoledBlend) as (keyof typeof amoledBlend)[];
  for (const key of blendedKeys) {
    result[key] = mixHex(colors[key], '#000000', amoledBlend[key]);
  }

  return result;
}

export function getThemeColors(name: ThemeName, amoled = false): ThemeColors {
  const base = themes[name];
  if (amoled && isDarkThemeName(name)) {
    return applyAmoledTheme(base);
  }
  return base;
}
