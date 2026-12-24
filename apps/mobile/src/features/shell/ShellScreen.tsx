import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { PillButton } from '@/components/ui/PillButton';
import { withAlpha } from '@/theme/color.util';
import { layout } from '@/theme/layout.tokens';
import { radii } from '@/theme/radius.tokens';
import { spacing } from '@/theme/spacing.tokens';
import { useTheme } from '@/theme/useTheme';

export interface ShellScreenProps {
  onOpenGallery?: () => void;
}

export function ShellScreen({ onOpenGallery }: ShellScreenProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: theme.colors.background,
          gap: spacing[4],
          padding: spacing[7],
        },
      ]}
    >
      <View
        style={[
          styles.brandMark,
          {
            backgroundColor: withAlpha(theme.colors.primary, 0.16),
            borderRadius: radii.pill,
          },
        ]}
      >
        <Icon name="equalizer" size={28} color="primary" />
      </View>
      <View style={[styles.copy, { gap: spacing[2] }]}>
        <AppText variant="displaySmall" align="center" accessibilityRole="header">
          Rheoson
        </AppText>
        <AppText variant="bodyLarge" color="onSurfaceVariant" align="center">
          Mobile shell
        </AppText>
      </View>
      {onOpenGallery ? (
        <PillButton
          label="Open UI gallery"
          icon="palette"
          onPress={onOpenGallery}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMark: {
    width: layout.shellBrandMark,
    height: layout.shellBrandMark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    alignItems: 'center',
  },
});
