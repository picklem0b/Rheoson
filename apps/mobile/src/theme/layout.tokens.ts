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
  chipHeight: 36,
  toastMinHeight: 52,
  emptyStateBadge: 80,
  emptyStateIcon: 44,
  shellBrandMark: 64,
  disabledOpacity: 0.38,
} as const;
