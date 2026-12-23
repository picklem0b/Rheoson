import { spacing } from './spacing.tokens';

export const layout = {
  screenPadding: spacing[5],
  minLayoutWidth: 360,
  maxContentWidth: 680,
  minTouchTarget: 44,
  androidTouchTarget: 48,
  sheetScrimAlpha: 0.52,
  sheetMaxWidth: 640,
  sheetMaxHeightRatio: 0.85,
  sheetBottomPadding: spacing[6],
} as const;
