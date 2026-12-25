/** Featured card for the first Search result, styled like Android's top result hero. */
import { StyleSheet, View } from 'react-native';

import { Artwork } from '@/components/media/Artwork';
import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import type { IconName } from '@/components/ui/icon.map';
import { useTheme } from '@/theme/provider/useTheme';
import { withAlpha } from '@/theme/tokens/color.util';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

export interface SearchTopResultCardProps {
  label: string;
  title: string;
  subtitle?: string | null;
  artworkUrl?: string | null;
  fallbackIcon?: IconName;
  roundArtwork?: boolean;
  onPress?: () => void;
  testID?: string;
}

export function SearchTopResultCard({
  label,
  title,
  subtitle,
  artworkUrl,
  fallbackIcon = 'music',
  roundArtwork = false,
  onPress,
  testID,
}: SearchTopResultCardProps) {
  const theme = useTheme();
  const info = subtitle?.trim() ?? '';

  const content = (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surfaceContainerHigh,
          borderRadius: theme.radii.large,
          gap: spacing[4],
          padding: spacing[5],
        },
      ]}
    >
      <Artwork
        uri={artworkUrl}
        size={76}
        radius={roundArtwork ? radii.pill : theme.radii.cardCover}
        fallbackIcon={fallbackIcon}
        fallbackIconSize={30}
      />
      <View style={[styles.copy, { gap: spacing[2] }]}>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: withAlpha(theme.colors.primary, 0.15),
              borderRadius: radii.extraSmall,
              alignSelf: 'flex-start',
              paddingHorizontal: spacing[3],
              paddingVertical: spacing[1],
            },
          ]}
        >
          <AppText variant="labelSmall" color="primary">
            {label}
          </AppText>
        </View>
        <AppText variant="titleLarge" numberOfLines={2}>
          {title}
        </AppText>
        {info ? (
          <AppText variant="bodyMedium" color="onSurfaceVariant" numberOfLines={2}>
            {info}
          </AppText>
        ) : null}
      </View>
    </View>
  );

  if (!onPress) {
    return (
      <View testID={testID} style={styles.root}>
        {content}
      </View>
    );
  }

  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={`Play ${title}`}
      onPress={onPress}
      haptic="selection"
      style={styles.root}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  card: {
    width: '100%',
  },
  copy: {
    width: '100%',
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
