import {
  amoledBlend,
  applyAmoledTheme,
  getThemeColors,
  isDarkThemeName,
  resolveSystemThemeName,
  themeNames,
  themes,
  type ThemeColors,
} from '@/theme/tokens/colors.tokens';
import {
  contrastRatio,
  ensureLuminousForDarkBackground,
  mixHex,
  relativeLuminance,
  withAlpha,
} from '@/theme/tokens/color.util';

const BODY_PAIRS: readonly [keyof ThemeColors, keyof ThemeColors][] = [
  ['onSurface', 'background'],
  ['onSurface', 'surface'],
  ['onSurface', 'surfaceContainer'],
  ['onSurface', 'surfaceContainerHigh'],
  ['onSurface', 'surfaceContainerHighest'],
  ['onSurfaceVariant', 'background'],
  ['onSurfaceVariant', 'surface'],
  ['onSurfaceVariant', 'surfaceContainer'],
  ['onSurfaceVariant', 'surfaceContainerHigh'],
  ['onSurfaceVariant', 'surfaceContainerHighest'],
  ['onPrimaryContainer', 'primaryContainer'],
  ['onSecondaryContainer', 'secondaryContainer'],
  ['onTertiaryContainer', 'tertiaryContainer'],
  ['onErrorContainer', 'errorContainer'],
  ['onError', 'error'],
  ['onSuccessContainer', 'successContainer'],
  ['onWarningContainer', 'warningContainer'],
  ['onInfoContainer', 'infoContainer'],
];

describe('color tokens', () => {
  it('defines four themes with light and dark variants', () => {
    expect(themeNames).toEqual(['light', 'dark', 'blueCity', 'darkAmber']);
    expect(isDarkThemeName('light')).toBe(false);
    expect(isDarkThemeName('blueCity')).toBe(false);
    expect(isDarkThemeName('dark')).toBe(true);
    expect(isDarkThemeName('darkAmber')).toBe(true);
  });

  it('selects the matching signature theme from the OS scheme', () => {
    expect(resolveSystemThemeName('dark')).toBe('dark');
    expect(resolveSystemThemeName('light')).toBe('light');
    expect(resolveSystemThemeName(null)).toBe('light');
    expect(resolveSystemThemeName(undefined)).toBe('light');
  });

  it.each(themeNames)('%s keeps body text at 4.5:1 or higher', (name) => {
    const colors = themes[name];
    for (const [foreground, background] of BODY_PAIRS) {
      expect(contrastRatio(colors[foreground], colors[background])).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });

  it.each(themeNames)('%s keeps accent text readable on its background', (name) => {
    const colors = themes[name];
    expect(contrastRatio(colors.primary, colors.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(3);
  });

  it('applies AMOLED black surfaces and blended containers to dark themes', () => {
    const base = themes.dark;
    const amoled = getThemeColors('dark', true);

    expect(amoled.background).toBe('#000000');
    expect(amoled.surface).toBe('#000000');
    expect(amoled.surfaceDim).toBe('#000000');
    expect(amoled.surfaceContainerLowest).toBe('#000000');
    expect(amoled.surfaceContainerLow).toBe(
      mixHex(base.surfaceContainerLow, '#000000', amoledBlend.surfaceContainerLow),
    );
    expect(amoled.surfaceContainerHighest).toBe(
      mixHex(
        base.surfaceContainerHighest,
        '#000000',
        amoledBlend.surfaceContainerHighest,
      ),
    );
    expect(amoled.onSurface).toBe(base.onSurface);
  });

  it('ignores AMOLED overrides for light themes', () => {
    expect(getThemeColors('light', true)).toEqual(themes.light);
    expect(getThemeColors('blueCity', true)).toEqual(themes.blueCity);
    expect(applyAmoledTheme(themes.darkAmber).background).toBe('#000000');
    expect(getThemeColors('darkAmber', true).primary).toBe(themes.darkAmber.primary);
  });

  it('formats transparent theme colors', () => {
    expect(withAlpha('#FF1477', 0.5)).toBe('rgba(255, 20, 119, 0.5)');
    expect(withAlpha('#000000', 0)).toBe('rgba(0, 0, 0, 0)');
  });

  it('lifts dark colors for dark backgrounds without changing bright ones', () => {
    const lifted = ensureLuminousForDarkBackground('#000000');
    expect(relativeLuminance(lifted)).toBeGreaterThanOrEqual(0.38);
    expect(ensureLuminousForDarkBackground('#FFFFFF')).toBe('#FFFFFF');
  });

  it('rejects malformed hex colors', () => {
    expect(() => mixHex('red', '#FFFFFF', 0.5)).toThrow(
      'Expected a 6-digit hex color',
    );
  });
});
