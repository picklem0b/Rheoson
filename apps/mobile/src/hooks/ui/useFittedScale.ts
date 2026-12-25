/**
 * Clamps system font scaling and computes a layout scale for narrow screens.
 * Keeps text readable without letting extreme accessibility settings break layout.
 */
import { useWindowDimensions } from 'react-native';

import { layout } from '@/theme/tokens/layout.tokens';
import { MAX_FONT_SCALE } from '@/theme/tokens/typography.tokens';

export function useFittedScale() {
  const { fontScale, width } = useWindowDimensions();
  const clampedFontScale = Math.min(Math.max(fontScale || 1, 1), MAX_FONT_SCALE);
  const layoutScale =
    width > 0 && width < layout.minLayoutWidth
      ? width / layout.minLayoutWidth
      : 1;

  return {
    fontScale: clampedFontScale,
    layoutScale,
    maxFontSizeMultiplier: MAX_FONT_SCALE,
  };
}
