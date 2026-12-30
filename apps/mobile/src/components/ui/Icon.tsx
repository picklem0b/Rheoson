/** Renders a logical icon with platform symbol selection and theme tinting. */
import { SymbolView } from 'expo-symbols';

import type { ThemeColors } from '@/theme/tokens/colors.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { iconMap, type IconName } from './icon.map';

export type IconWeight = 'regular' | 'medium' | 'semibold' | 'bold';

export interface IconProps {
  name: IconName;
  size?: number;
  color?: keyof ThemeColors;
  weight?: IconWeight;
  accessibilityLabel?: string;
  testID?: string;
}

export function Icon({
  name,
  size = 24,
  color = 'onSurfaceVariant',
  weight = 'regular',
  accessibilityLabel,
  testID,
}: IconProps) {
  const theme = useTheme();
  const glyph = iconMap[name];
  const tintColor = theme.colors[color];
  const decorative = !accessibilityLabel;

  return (
    <SymbolView
      name={{ ios: glyph.ios, android: glyph.android, web: glyph.android }}
      size={size}
      tintColor={tintColor}
      weight={weight}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'}
      style={{ width: size, height: size }}
    />
  );
}
