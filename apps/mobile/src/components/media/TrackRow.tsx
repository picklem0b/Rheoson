/**
 * Shared track row used by Search and later library lists.
 * Shows 48 dp artwork, title, artist/album subtitle, duration, and an optional
 * overflow menu button.
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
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
  onLongPress?: () => void;
  onMenu?: () => void;
  menuAccessibilityLabel?: string;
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
  onLongPress,
  onMenu,
  menuAccessibilityLabel,
  testID,
}: TrackRowProps) {
  const theme = useTheme();
  const info = joinSubtitle(artist, subtitle);
  const duration = formatDuration(durationSeconds);
  const interactive = Boolean(onPress || onLongPress);

  const mainContent = (
    <>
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
    </>
  );

  const accessibilityLabel = info ? `${title}, ${info}` : title;

  return (
    <View testID={testID}>
      <View
        style={[
          styles.row,
          {
            minHeight: layout.trackRowMinHeight,
            gap: theme.space[3],
            padding: theme.space[4],
            borderRadius: theme.radii.trackRow,
            backgroundColor: theme.colors.surfaceContainerLow,
          },
        ]}
      >
        {interactive ? (
          <PressableScale
            testID={testID ? `${testID}.main` : undefined}
            onPress={onPress}
            onLongPress={onLongPress}
            haptic="selection"
            accessibilityLabel={accessibilityLabel}
            style={[styles.main, { gap: theme.space[4] }]}
          >
            {mainContent}
          </PressableScale>
        ) : (
          <View style={[styles.main, { gap: theme.space[4] }]}>
            {mainContent}
          </View>
        )}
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
        {onMenu ? (
          <PressableScale
            testID={testID ? `${testID}.menu` : undefined}
            onPress={onMenu}
            haptic="light"
            accessibilityLabel={menuAccessibilityLabel ?? `More options for ${title}`}
            style={styles.menuButton}
          >
            <Icon name="more" size={20} color="onSurfaceVariant" />
          </PressableScale>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  copy: {
    flex: 1,
  },
  menuButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
