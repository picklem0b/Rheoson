/** Liquid glass surface on supported iOS, with a gradient fallback on other platforms. */
import { GlassView } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { withAlpha } from '@/theme/tokens/color.util';
import { useTheme } from '@/theme/provider/useTheme';

export interface GlassSurfaceProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  variant?: 'regular' | 'header';
  interactive?: boolean;
  testID?: string;
}

export function GlassSurface({
  children,
  style,
  radius,
  variant = 'regular',
  interactive = false,
  testID,
}: GlassSurfaceProps) {
  const theme = useTheme();
  const resolvedRadius = radius ?? theme.radii.large;
  const isHeader = variant === 'header';

  if (theme.glassCapable && Platform.OS === 'ios') {
    const tintAlpha = isHeader
      ? theme.glass.headerTintAlphaDark
      : theme.glass.tintAlpha;
    const tintBase = theme.isDark
      ? theme.colors.surfaceContainerHighest
      : theme.colors.surface;

    return (
      <GlassView
        testID={testID}
        glassEffectStyle="regular"
        isInteractive={interactive}
        colorScheme={theme.isDark ? 'dark' : 'light'}
        tintColor={withAlpha(tintBase, tintAlpha)}
        style={[styles.surface, { borderRadius: resolvedRadius }, style]}
      >
        {children}
      </GlassView>
    );
  }

  const borderColor = withAlpha(
    theme.colors.onSurface,
    theme.glass.fallbackBorderAlpha,
  );
  const sheenColor = withAlpha(
    theme.colors.onSurface,
    isHeader
      ? theme.glass.headerSheenAlpha
      : theme.glass.fallbackSheenAlpha,
  );
  const clear = withAlpha(theme.colors.onSurface, 0);

  return (
    <View
      testID={testID}
      style={[
        styles.surface,
        styles.fallback,
        {
          backgroundColor: withAlpha(
            theme.colors.surfaceContainerHighest,
            theme.glass.fallbackAlpha,
          ),
          borderColor,
          borderRadius: resolvedRadius,
        },
        style,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[sheenColor, clear] as const}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.sheen, { borderRadius: resolvedRadius }]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    overflow: 'hidden',
  },
  fallback: {
    borderWidth: 1,
    position: 'relative',
  },
  sheen: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
