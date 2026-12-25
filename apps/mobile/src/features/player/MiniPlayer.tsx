/**
 * Compact now-playing bar docked above the tab bar.
 * Reads the shared player store, toggles play, skips to the next track, and
 * opens the full player route.
 */
import { usePathname, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Artwork } from '@/components/media/Artwork';
import { AppText } from '@/components/ui/AppText';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { usePlayerStore } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { withAlpha } from '@/theme/tokens/color.util';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

const TAB_ROUTES = new Set(['/', '/stats', '/library', '/search']);
const TAB_BAR_CLEARANCE = 76;

export function MiniPlayer() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const track = usePlayerStore((state) => state.queue[state.currentIndex] ?? null);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const positionMs = usePlayerStore((state) => state.positionMs);
  const durationMs = usePlayerStore((state) => state.durationMs);
  const queueLength = usePlayerStore((state) => state.queue.length);
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const next = usePlayerStore((state) => state.next);

  if (!track || pathname === '/player') {
    return null;
  }

  const progressRatio =
    durationMs > 0
      ? Math.min(1, Math.max(0, positionMs / durationMs))
      : 0;
  const bottom =
    insets.bottom +
    (TAB_ROUTES.has(pathname) ? TAB_BAR_CLEARANCE : spacing[4]);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.host,
        { bottom, paddingHorizontal: spacing[4] },
      ]}
    >
      <View
        testID="miniPlayer.root"
        style={[
          styles.cardHost,
          {
            maxWidth: layout.maxContentWidth,
            shadowColor: theme.colors.scrim,
          },
        ]}
      >
        <GlassSurface radius={radii.miniPlayer}>
          <View
            style={[
              styles.row,
              {
                gap: spacing[3],
                padding: spacing[2],
                paddingLeft: spacing[3],
              },
            ]}
          >
            <PressableScale
              testID="miniPlayer.expand"
              accessibilityLabel={`Open player for ${track.name}`}
              onPress={() => router.push('/player')}
              haptic="light"
              style={[styles.info, { gap: spacing[3] }]}
            >
              <Artwork
                testID="miniPlayer.artwork"
                uri={track.artworkUrl}
                size={48}
                radius={theme.radii.cardCover}
                fallbackIcon="music"
                fallbackIconSize={18}
              />
              <View style={[styles.copy, { gap: spacing[1] }]}>
                <AppText
                  testID="miniPlayer.title"
                  variant="titleMedium"
                  numberOfLines={1}
                >
                  {track.name}
                </AppText>
                <AppText
                  testID="miniPlayer.artist"
                  variant="bodySmall"
                  color="onSurfaceVariant"
                  numberOfLines={1}
                >
                  {track.artist}
                </AppText>
              </View>
            </PressableScale>
            <PressableScale
              testID="miniPlayer.playPause"
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
              onPress={togglePlay}
              haptic="selection"
              style={[
                styles.control,
                {
                  backgroundColor: theme.colors.primary,
                  borderRadius: radii.pill,
                },
              ]}
            >
              <Icon
                name={isPlaying ? 'pause' : 'play'}
                size={22}
                color="onPrimary"
              />
            </PressableScale>
            <PressableScale
              testID="miniPlayer.next"
              accessibilityLabel="Next track"
              onPress={next}
              disabled={queueLength <= 1}
              haptic="selection"
              style={[
                styles.control,
                {
                  backgroundColor: theme.colors.secondaryContainer,
                  borderRadius: radii.pill,
                  opacity: queueLength <= 1 ? layout.disabledOpacity : 1,
                },
              ]}
            >
              <Icon name="next" size={20} color="onSecondaryContainer" />
            </PressableScale>
          </View>
          <View
            testID="miniPlayer.progress"
            accessibilityRole="progressbar"
            accessibilityValue={{
              min: 0,
              max: Math.round(durationMs),
              now: Math.round(positionMs),
            }}
            style={{
              height: 2,
              backgroundColor: withAlpha(theme.colors.onSurface, 0.12),
            }}
          >
            <View
              testID="miniPlayer.progressFill"
              style={{
                width: `${progressRatio * 100}%`,
                height: 2,
                backgroundColor: theme.colors.primary,
              }}
            />
          </View>
        </GlassSurface>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  cardHost: {
    width: '100%',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  copy: {
    flex: 1,
  },
  control: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
