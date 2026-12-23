import { useWindowDimensions } from 'react-native';

import { layout } from '@/theme/layout.tokens';
import { MAX_FONT_SCALE } from '@/theme/typography.tokens';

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
