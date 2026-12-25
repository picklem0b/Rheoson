/**
 * Full now-playing screen: artwork, title, seek bar, transport controls,
 * shuffle/repeat, and like. Uses the engine-free player store.
 */
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Artwork } from '@/components/media/Artwork';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { PlayerSeekBar } from '@/features/player/PlayerSeekBar';
import { SleepTimerSheet } from '@/features/player/SleepTimerSheet';
import { QueuePanel } from '@/features/queue/QueuePanel';
import { useLikedSongs } from '@/hooks/library/useLikedSongs';
import { useSetTrackLiked } from '@/hooks/library/useSetTrackLiked';
import { sameSongAs } from '@/lib/track/track.identity';
import { usePlayerStore } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

export function FullPlayer() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const track = usePlayerStore((state) => state.queue[state.currentIndex] ?? null);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const positionMs = usePlayerStore((state) => state.positionMs);
  const durationMs = usePlayerStore((state) => state.durationMs);
  const repeatMode = usePlayerStore((state) => state.repeatMode);
  const shuffleEnabled = usePlayerStore((state) => state.shuffleEnabled);
  const sleepTimerMinutes = usePlayerStore(
    (state) => state.sleepTimerMinutes,
  );
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const seekTo = usePlayerStore((state) => state.seekTo);
  const next = usePlayerStore((state) => state.next);
  const previous = usePlayerStore((state) => state.previous);
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
  const cycleRepeat = usePlayerStore((state) => state.cycleRepeat);
  const likedSongs = useLikedSongs();
  const setLiked = useSetTrackLiked();
  const [queueOpen, setQueueOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const liked =
    track !== null &&
    (likedSongs.data ?? []).some((item) => sameSongAs(item, track));

  const artSize = Math.max(
    180,
    Math.min(
      Math.min(width, layout.maxContentWidth) - spacing[5] * 2,
      height * 0.36,
      420,
    ),
  );

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <View
      testID="player.screen"
      style={[styles.root, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            gap: spacing[6],
            paddingTop: insets.top + spacing[4],
            paddingBottom: insets.bottom + spacing[8],
            paddingHorizontal: spacing[5],
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.header, { gap: spacing[3] }]}>
          <PressableScale
            testID="player.close"
            accessibilityLabel="Close player"
            onPress={handleClose}
            haptic="light"
            style={[
              styles.headerButton,
              {
                backgroundColor: theme.colors.surfaceContainerHigh,
                borderRadius: radii.pill,
              },
            ]}
          >
            <Icon name="chevronDown" size={24} color="onSurface" />
          </PressableScale>
          <AppText
            variant="titleSmall"
            color="onSurfaceVariant"
            align="center"
            style={styles.headerTitle}
          >
            Now Playing
          </AppText>
          {track ? (
            <PressableScale
              testID="player.queueButton"
              accessibilityLabel="Open queue"
              onPress={() => setQueueOpen(true)}
              haptic="light"
              style={[
                styles.headerButton,
                {
                  backgroundColor: theme.colors.surfaceContainerHigh,
                  borderRadius: radii.pill,
                },
              ]}
            >
              <Icon name="queue" size={22} color="onSurface" />
            </PressableScale>
          ) : (
            <View style={styles.headerButton} />
          )}
        </View>

        {!track ? (
          <EmptyState
            testID="player.empty"
            icon="music"
            title="Nothing playing"
            message="Play a song to start listening."
          />
        ) : (
          <>
            <View style={styles.artworkWrap}>
              <Artwork
                testID="player.artwork"
                uri={track.artworkUrl}
                size={artSize}
                radius={radii.large}
                fallbackIcon="music"
                fallbackIconSize={64}
              />
            </View>

            <View style={{ gap: spacing[1] }}>
              <AppText
                testID="player.title"
                variant="headlineSmall"
                numberOfLines={2}
                align="center"
              >
                {track.name}
              </AppText>
              <AppText
                testID="player.artist"
                variant="bodyLarge"
                color="onSurfaceVariant"
                numberOfLines={1}
                align="center"
              >
                {track.artist}
              </AppText>
              {track.album ? (
                <AppText
                  testID="player.album"
                  variant="bodySmall"
                  color="onSurfaceVariant"
                  numberOfLines={1}
                  align="center"
                >
                  {track.album}
                </AppText>
              ) : null}
            </View>

            <View style={{ gap: spacing[5] }}>
              <PlayerSeekBar
                testID="player.seekBar"
                positionMs={positionMs}
                durationMs={durationMs}
                onSeek={seekTo}
              />

              <View style={[styles.controls, { gap: spacing[4] }]}>
                <PressableScale
                  testID="player.shuffle"
                  accessibilityLabel={`Shuffle ${shuffleEnabled ? 'on' : 'off'}`}
                  accessibilityState={{ selected: shuffleEnabled }}
                  onPress={toggleShuffle}
                  haptic="selection"
                  style={styles.sideControl}
                >
                  <Icon
                    name="shuffle"
                    size={22}
                    color={shuffleEnabled ? 'primary' : 'onSurfaceVariant'}
                  />
                </PressableScale>
                <PressableScale
                  testID="player.previous"
                  accessibilityLabel="Previous track"
                  onPress={previous}
                  haptic="selection"
                  style={styles.skipControl}
                >
                  <Icon name="previous" size={28} color="onSurface" />
                </PressableScale>
                <PressableScale
                  testID="player.playPause"
                  accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
                  onPress={togglePlay}
                  haptic="selection"
                  style={[
                    styles.playButton,
                    {
                      backgroundColor: theme.colors.primary,
                      borderRadius: radii.pill,
                    },
                  ]}
                >
                  <Icon
                    name={isPlaying ? 'pause' : 'play'}
                    size={30}
                    color="onPrimary"
                  />
                </PressableScale>
                <PressableScale
                  testID="player.next"
                  accessibilityLabel="Next track"
                  onPress={next}
                  haptic="selection"
                  style={styles.skipControl}
                >
                  <Icon name="next" size={28} color="onSurface" />
                </PressableScale>
                <PressableScale
                  testID="player.repeat"
                  accessibilityLabel={`Repeat ${repeatMode}`}
                  accessibilityState={{ selected: repeatMode !== 'off' }}
                  onPress={cycleRepeat}
                  haptic="selection"
                  style={styles.sideControl}
                >
                  <View>
                    <Icon
                      name="repeat"
                      size={22}
                      color={
                        repeatMode !== 'off' ? 'primary' : 'onSurfaceVariant'
                      }
                    />
                    {repeatMode === 'one' ? (
                      <View
                        testID="player.repeatOneBadge"
                        style={[
                          styles.repeatBadge,
                          {
                            backgroundColor: theme.colors.primary,
                            borderRadius: radii.pill,
                          },
                        ]}
                      >
                        <AppText
                          variant="labelSmall"
                          color="onPrimary"
                          style={styles.repeatBadgeText}
                        >
                          1
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                </PressableScale>
              </View>

              <View style={[styles.actions, { gap: spacing[3] }]}>
                <PressableScale
                  testID="player.like"
                  accessibilityLabel={liked ? 'Unlike' : 'Like'}
                  onPress={() => {
                    setLiked.mutate({ track, liked: !liked });
                  }}
                  haptic="selection"
                  style={[
                    styles.actionButton,
                    {
                      backgroundColor: theme.colors.surfaceContainerLow,
                      borderRadius: radii.pill,
                      gap: spacing[3],
                      paddingHorizontal: spacing[5],
                    },
                  ]}
                >
                  <Icon
                    name={liked ? 'heartFilled' : 'heart'}
                    size={20}
                    color={liked ? 'primary' : 'onSurfaceVariant'}
                  />
                  <AppText
                    variant="labelLarge"
                    color={liked ? 'primary' : 'onSurfaceVariant'}
                  >
                    {liked ? 'Liked' : 'Like'}
                  </AppText>
                </PressableScale>
                <PressableScale
                  testID="player.sleepTimer"
                  accessibilityLabel={
                    sleepTimerMinutes === null
                      ? 'Sleep timer'
                      : `Sleep timer, ${sleepTimerMinutes} minutes`
                  }
                  onPress={() => setSleepOpen(true)}
                  haptic="selection"
                  style={[
                    styles.actionButton,
                    {
                      backgroundColor: theme.colors.surfaceContainerLow,
                      borderRadius: radii.pill,
                      gap: spacing[3],
                      paddingHorizontal: spacing[5],
                    },
                  ]}
                >
                  <Icon
                    name="clock"
                    size={20}
                    color={
                      sleepTimerMinutes === null
                        ? 'onSurfaceVariant'
                        : 'primary'
                    }
                  />
                  <AppText
                    variant="labelLarge"
                    color={
                      sleepTimerMinutes === null
                        ? 'onSurfaceVariant'
                        : 'primary'
                    }
                  >
                    {sleepTimerMinutes === null
                      ? 'Sleep timer'
                      : `Sleep timer \u00b7 ${sleepTimerMinutes} min`}
                  </AppText>
                </PressableScale>
              </View>
            </View>
          </>
        )}
      </ScrollView>
      {queueOpen && track ? (
        <QueuePanel onClose={() => setQueueOpen(false)} />
      ) : null}
      {sleepOpen && track ? (
        <SleepTimerSheet onClose={() => setSleepOpen(false)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
  },
  artworkWrap: {
    alignItems: 'center',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideControl: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipControl: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatBadge: {
    position: 'absolute',
    right: -6,
    top: -4,
    minWidth: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  repeatBadgeText: {
    fontSize: 9,
    lineHeight: 11,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  actionButton: {
    minHeight: layout.androidTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
