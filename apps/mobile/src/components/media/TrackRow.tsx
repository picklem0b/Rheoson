/**
 * Shared track row used by Search and later library lists.
 * Shows 48 dp artwork, title, artist/album subtitle, and duration.
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import type { IconName } from '@/components/ui/icon.map';
import { formatDuration } from '@/lib/track/track.format';
import { layout } from '@/theme/tokens/layout.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { Artwork } from './Artwork';

export interface TrackRowProps {
  title: string;
  artist: string;
  subtitle?: string | null;
  artworkUrl?: string | null;
  durationSeconds?: number | null;
  fallbackIcon?: IconName;
  onPress?: () => void;
  testID?: string;
}

function joinSubtitle(artist: string, subtitle?: string | null): string {
  const parts = [artist.trim(), subtitle?.trim() ?? ''].filter(Boolean);
  return parts.join(' \u2022 ');
}

export function TrackRow({
  title,
  artist,
  subtitle,
  artworkUrl,
  durationSeconds,
  fallbackIcon = 'music',
  onPress,
  testID,
}: TrackRowProps) {
  const theme = useTheme();
  const info = joinSubtitle(artist, subtitle);
  const duration = formatDuration(durationSeconds);

  const content = (
    <View
      style={[
        styles.row,
        {
          minHeight: layout.trackRowMinHeight,
          gap: theme.space[4],
          padding: theme.space[4],
          borderRadius: theme.radii.trackRow,
          backgroundColor: theme.colors.surfaceContainerLow,
        },
      ]}
    >
      <Artwork
        uri={artworkUrl}
        size={layout.trackRowArtworkSize}
        radius={theme.radii.cardCover}
        fallbackIcon={fallbackIcon}
        fallbackIconSize={18}
      />
      <View style={[styles.copy, { gap: theme.space[1] }]}>
        <AppText variant="titleMedium" numberOfLines={1}>
          {title}
        </AppText>
        {info ? (
          <AppText
            variant="bodySmall"
            color="onSurfaceVariant"
            numberOfLines={1}
          >
            {info}
          </AppText>
        ) : null}
      </View>
      {duration ? (
        <AppText
          variant="labelMedium"
          color="onSurfaceVariant"
          tabular
          numberOfLines={1}
        >
          {duration}
        </AppText>
      ) : null}
    </View>
  );

  if (!onPress) {
    return <View testID={testID}>{content}</View>;
  }

  const accessibilityLabel = info ? `${title}, ${info}` : title;
  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      haptic="selection"
      accessibilityLabel={accessibilityLabel}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  copy: {
    flex: 1,
  },
});
