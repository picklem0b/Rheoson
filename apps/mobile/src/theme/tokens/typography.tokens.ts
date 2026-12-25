/** Figtree type scale, weight mapping, bold boost, and font-scale limits. */
export const figtreeFontFamily = 'Figtree';
export const BOLD_FONT_BOOST = 120;
export const MAX_FONT_SCALE = 1.3;
export const MIN_TEXT_SIZE = 11;

export type FontWeightToken =
  | '300'
  | '400'
  | '500'
  | '600'
  | '700'
  | '800'
  | '900';

export interface TypeToken {
  fontSize: number;
  lineHeight: number;
  weight: number;
  letterSpacing: number;
}

export const typeScale = {
  displayLarge: { fontSize: 44, lineHeight: 56, weight: 760, letterSpacing: -1 },
  displayMedium: { fontSize: 36, lineHeight: 46, weight: 740, letterSpacing: -0.75 },
  displaySmall: { fontSize: 30, lineHeight: 39, weight: 720, letterSpacing: -0.5 },
  headlineLarge: { fontSize: 26, lineHeight: 33, weight: 720, letterSpacing: -0.4 },
  headlineMedium: { fontSize: 22, lineHeight: 28, weight: 700, letterSpacing: -0.3 },
  headlineSmall: { fontSize: 20, lineHeight: 26, weight: 660, letterSpacing: -0.25 },
  titleLarge: { fontSize: 19, lineHeight: 24, weight: 650, letterSpacing: -0.2 },
  titleMedium: { fontSize: 15, lineHeight: 20, weight: 600, letterSpacing: -0.1 },
  titleSmall: { fontSize: 13, lineHeight: 18, weight: 600, letterSpacing: 0 },
  bodyLarge: { fontSize: 15, lineHeight: 21, weight: 400, letterSpacing: 0 },
  bodyMedium: { fontSize: 14, lineHeight: 20, weight: 400, letterSpacing: 0 },
  bodySmall: { fontSize: 12, lineHeight: 17, weight: 400, letterSpacing: 0 },
  labelLarge: { fontSize: 13, lineHeight: 18, weight: 600, letterSpacing: 0 },
  labelMedium: { fontSize: 12, lineHeight: 16, weight: 560, letterSpacing: 0 },
  labelSmall: { fontSize: 11, lineHeight: 14, weight: 500, letterSpacing: 0 },
} as const satisfies Record<string, TypeToken>;

export type TypographyVariant = keyof typeof typeScale;

export const typography = {
  fontFamily: figtreeFontFamily,
  scale: typeScale,
  maxFontScale: MAX_FONT_SCALE,
  minSize: MIN_TEXT_SIZE,
  boldBoost: BOLD_FONT_BOOST,
} as const;

export function fontWeightFor(weight: number): FontWeightToken {
  const clamped = Math.max(300, Math.min(900, weight));
  if (clamped >= 900) return '900';
  if (clamped >= 800) return '800';
  if (clamped >= 700) return '700';
  if (clamped >= 600) return '600';
  if (clamped >= 500) return '500';
  if (clamped >= 400) return '400';
  return '300';
}
