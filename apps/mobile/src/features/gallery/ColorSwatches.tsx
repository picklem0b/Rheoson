import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { withAlpha } from '@/theme/color.util';
import type { ThemeColors } from '@/theme/colors.tokens';
import { radii } from '@/theme/radius.tokens';
import { spacing } from '@/theme/spacing.tokens';
import { useTheme } from '@/theme/useTheme';

interface Swatch {
  token: keyof ThemeColors;
  label: string;
}

const SWATCHES: readonly Swatch[] = [
  { token: 'primary', label: 'primary' },
  { token: 'secondary', label: 'secondary' },
  { token: 'tertiary', label: 'tertiary' },
  { token: 'surfaceContainer', label: 'surfaceContainer' },
  { token: 'surfaceContainerHigh', label: 'surfaceContainerHigh' },
  { token: 'surfaceContainerHighest', label: 'surfaceContainerHighest' },
  { token: 'success', label: 'success' },
  { token: 'warning', label: 'warning' },
  { token: 'info', label: 'info' },
  { token: 'error', label: 'error' },
];

export function ColorSwatches() {
  const theme = useTheme();

  return (
    <View style={[styles.grid, { gap: spacing[3] }]}>
      {SWATCHES.map((swatch) => {
        const color = theme.colors[swatch.token];
        return (
          <View key={swatch.token} style={{ gap: spacing[1] }}>
            <View
              style={{
                backgroundColor: color,
                borderColor: withAlpha(theme.colors.onSurface, 0.14),
                borderRadius: radii.artwork,
                borderWidth: 1,
                height: spacing[9],
              }}
            />
            <AppText variant="labelSmall" numberOfLines={2}>
              {swatch.label}
            </AppText>
            <AppText variant="labelSmall" color="onSurfaceVariant" tabular>
              {color}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
