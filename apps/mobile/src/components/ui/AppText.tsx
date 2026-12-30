/** Theme-aware text with typography variants, semantic colors, and font-scale handling. */
import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import type { ThemeColors } from '@/theme/tokens/colors.tokens';
import { fontWeightFor, type TypographyVariant } from '@/theme/tokens/typography.tokens';
import { useTheme } from '@/theme/provider/useTheme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: keyof ThemeColors;
  tabular?: boolean;
  bold?: boolean;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
}

export function AppText({
  variant = 'bodyMedium',
  color = 'onSurface',
  tabular = false,
  bold = false,
  align,
  style,
  numberOfLines,
  ellipsizeMode,
  maxFontSizeMultiplier,
  ...rest
}: AppTextProps) {
  const theme = useTheme();
  const token = theme.typography.scale[variant];
  const weight = token.weight + (bold ? theme.typography.boldBoost : 0);

  return (
    <Text
      {...rest}
      numberOfLines={numberOfLines}
      ellipsizeMode={
        ellipsizeMode ?? (numberOfLines !== undefined ? 'tail' : undefined)
      }
      maxFontSizeMultiplier={
        maxFontSizeMultiplier ?? theme.typography.maxFontScale
      }
      style={[
        {
          color: theme.colors[color],
          fontFamily: theme.fontsReady ? theme.typography.fontFamily : undefined,
          fontSize: token.fontSize,
          fontWeight: fontWeightFor(weight),
          letterSpacing: token.letterSpacing,
          lineHeight: token.lineHeight,
          textAlign: align,
          fontVariant: tabular ? ['tabular-nums'] : undefined,
        },
        style,
      ]}
    />
  );
}
