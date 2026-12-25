/**
 * Full now-playing screen: ambient artwork background, header actions,
 * gesture artwork, title and like row, scrub seek bar, transport controls,
 * and the shuffle/sleep/repeat utility rail. Uses the engine-free player store.
 */
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Artwork } from '@/components/media/Artwork';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { AddToPlaylistSheet } from '@/features/playlists/AddToPlaylistSheet';
import { PlayerSeekBar } from '@/features/player/PlayerSeekBar';
import { PlayerTransport } from '@/features/player/PlayerTransport';
import { PlayerUtilityRail } from '@/features/player/PlayerUtilityRail';
import { SleepTimerSheet } from '@/features/player/SleepTimerSheet';
import { TrackMenuSheet } from '@/features/player/TrackMenuSheet';
import { QueuePanel } from '@/features/queue/QueuePanel';
import { useLikedSongs } from '@/hooks/library/useLikedSongs';
import { useSetTrackLiked } from '@/hooks/library/useSetTrackLiked';
import {
  artworkTapSide,
  resolveArtworkTap,
  type ArtworkTapSide,
} from '@/features/player/fullPlayer.gesture';
import { sameSongAs } from '@/lib/track/track.identity';
import { usePlayerStore } from '@/stores/player/player.store';
import type { GeneratedTrack } from '@/types/library/library.types';
import { useTheme } from '@/theme/provider/useTheme';
import { withAlpha } from '@/theme/tokens/color.util';
import { layout } from '@/theme/tokens/layout.tokens';
import { springConfig } from '@/theme/tokens/motion.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

const ARTWORK_SWIPE_DISTANCE = 88;

export function FullPlayer() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const track = usePlayerStore((state) => state.queue[state.currentIndex] ?? null);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const queueLength = usePlayerStore((state) => state.queue.length);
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
  const [tab, setTab] = useState<'nowPlaying' | 'queue'>('nowPlaying');
  const [sleepOpen, setSleepOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [playlistTarget, setPlaylistTarget] = useState<GeneratedTrack | null>(
    null,
  );
  const [seekFeedback, setSeekFeedback] = useState<string | null>(null);
  const artworkX = useSharedValue(0);
  const lastTapSide = useSharedValue<'none' | ArtworkTapSide>('none');
  const lastTapAt = useSharedValue(0);
  const liked =
    track !== null &&
    (likedSongs.data ?? []).some((item) => sameSongAs(item, track));

  useEffect(() => {
    if (seekFeedback === null) {
      return;
    }
    const timer = setTimeout(() => setSeekFeedback(null), 700);
    return () => clearTimeout(timer);
  }, [seekFeedback]);

  useEffect(() => {
    artworkX.set(0);
    lastTapSide.set('none');
    lastTapAt.set(0);
  }, [artworkX, lastTapAt, lastTapSide, track?.url, track?.name]);

  const artworkPan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          Math.abs(gesture.dx) > 12 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderMove: (_event, gesture) => {
          artworkX.set(gesture.dx);
        },
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dx <= -ARTWORK_SWIPE_DISTANCE) {
            next();
          } else if (gesture.dx >= ARTWORK_SWIPE_DISTANCE) {
            previous();
          }
          artworkX.set(
            withSpring(0, springConfig(theme.motion.springs.spatialDefault)),
          );
        },
        onPanResponderTerminate: () => {
          artworkX.set(
            withSpring(0, springConfig(theme.motion.springs.spatialDefault)),
          );
        },
      }),
    [artworkX, next, previous, theme.motion.springs.spatialDefault],
  );

  const artworkDragStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: artworkX.value },
      { rotate: `${artworkX.value / 80}deg` },
    ],
  }));

  const artSize = Math.max(
    180,
    Math.min(
      Math.min(width, layout.maxContentWidth) - spacing[5] * 2,
      height * 0.32,
      340,
    ),
  );

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleArtworkPress = (event: GestureResponderEvent) => {
    if (!track) {
      return;
    }
    const side = artworkTapSide(event.nativeEvent.locationX ?? 0, artSize);
    const previousTap =
      lastTapSide.value === 'none'
        ? null
        : { side: lastTapSide.value, atMs: lastTapAt.value };
    const resolved = resolveArtworkTap(previousTap, side, Date.now());
    if (resolved.next) {
      lastTapSide.set(resolved.next.side);
      lastTapAt.set(resolved.next.atMs);
    } else {
      lastTapSide.set('none');
      lastTapAt.set(0);
    }
    if (resolved.action.action === 'like') {
      if (!liked) {
        setLiked.mutate({ track, liked: true });
      }
    } else if (resolved.action.action === 'seek') {
      const state = usePlayerStore.getState();
      const maxPosition = state.durationMs > 0 ? state.durationMs : 0;
      const target = state.positionMs + resolved.action.deltaMs;
      state.seekTo(
        maxPosition > 0
          ? Math.min(Math.max(0, target), maxPosition)
          : Math.max(0, target),
      );
      setSeekFeedback(resolved.action.deltaMs > 0 ? '+5s' : '\u22125s');
    }
  };

  return (
    <View
      testID="player.screen"
      style={[styles.root, { backgroundColor: theme.colors.background }]}
    >
      {track?.artworkUrl ? (
        <Image
          testID="player.backgroundArtwork"
          source={{ uri: track.artworkUrl }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={60}
          cachePolicy="memory-disk"
          accessible={false}
        />
      ) : null}
      <LinearGradient
        pointerEvents="none"
        colors={[
          withAlpha(theme.colors.background, 0.5),
          withAlpha(theme.colors.background, 0.82),
          theme.colors.background,
        ]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.headerOuter,
          {
            paddingTop: insets.top + spacing[4],
            paddingHorizontal: spacing[5],
          },
        ]}
      >
        <View style={[styles.header, { gap: spacing[2] }]}>
          <View style={styles.headerSlot}>
            <PressableScale
              testID="player.close"
              accessibilityLabel={
                tab === 'queue' ? 'Back to Now Playing' : 'Close player'
              }
              onPress={tab === 'queue' ? () => setTab('nowPlaying') : handleClose}
              haptic="light"
              style={[
                styles.headerButton,
                {
                  backgroundColor: theme.colors.surfaceContainerHigh,
                  borderRadius: radii.pill,
                },
              ]}
            >
              <Icon
                name={tab === 'queue' ? 'back' : 'chevronDown'}
                size={24}
                color="onSurface"
              />
            </PressableScale>
          </View>
          <View style={styles.headerCopy}>
            <AppText
              variant="labelMedium"
              color="onSurfaceVariant"
              align="center"
              style={styles.headerTitle}
            >
              {tab === 'queue' ? 'Playing queue' : 'Now Playing'}
            </AppText>
            {track ? (
              <AppText
                testID="player.headerSubtitle"
                variant="labelSmall"
                color="onSurfaceVariant"
                align="center"
                numberOfLines={1}
              >
                {`${currentIndex + 1} of ${queueLength}`}
              </AppText>
            ) : null}
          </View>
          <View
            style={[
              styles.headerSlot,
              styles.headerSlotRight,
              { gap: spacing[3] },
            ]}
          >
            {track ? (
              <>
                {tab === 'nowPlaying' ? (
                  <PressableScale
                    testID="player.queueButton"
                    accessibilityLabel="Open queue"
                    onPress={() => setTab('queue')}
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
                ) : null}
                <PressableScale
                  testID="player.moreButton"
                  accessibilityLabel="Track options"
                  onPress={() => setMenuOpen(true)}
                  haptic="light"
                  style={[
                    styles.headerButton,
                    {
                      backgroundColor: theme.colors.surfaceContainerHigh,
                      borderRadius: radii.pill,
                    },
                  ]}
                >
                  <Icon name="moreVert" size={22} color="onSurface" />
                </PressableScale>
              </>
            ) : null}
          </View>
        </View>
      </View>

      {!track ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            testID="player.empty"
            icon="music"
            title="Nothing playing"
            message="Play a song to start listening."
          />
        </View>
      ) : tab === 'queue' ? (
        <View style={[styles.queueWrap, { paddingBottom: insets.bottom }]}>
          <QueuePanel />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              gap: spacing[5],
              paddingTop: spacing[4],
              paddingBottom: insets.bottom + spacing[8],
              paddingHorizontal: spacing[5],
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            {...artworkPan.panHandlers}
            style={[styles.artworkWrap, artworkDragStyle]}
          >
            <Pressable
              testID="player.artworkTouch"
              accessibilityRole="image"
              accessibilityLabel={`${track.name} artwork. Double tap the center to like, or the edges to seek.`}
              onPress={handleArtworkPress}
            >
              <Artwork
                testID="player.artwork"
                uri={track.artworkUrl}
                size={artSize}
                radius={radii.large}
                fallbackIcon="music"
                fallbackIconSize={64}
              />
              {seekFeedback ? (
                <View
                  testID="player.seekFeedback"
                  style={[
                    styles.seekFeedback,
                    {
                      backgroundColor: withAlpha(
                        theme.colors.inverseSurface,
                        0.94,
                      ),
                      borderRadius: radii.pill,
                    },
                  ]}
                >
                  <AppText variant="labelLarge" color="inverseOnSurface">
                    {seekFeedback}
                  </AppText>
                </View>
              ) : null}
            </Pressable>
          </Animated.View>

          <View style={[styles.titleRow, { gap: spacing[3] }]}>
            <View style={[styles.titleCopy, { gap: spacing[1] }]}>
              <AppText
                testID="player.title"
                variant="headlineSmall"
                bold
                numberOfLines={2}
              >
                {track.name}
              </AppText>
              <AppText
                testID="player.artist"
                variant="bodyLarge"
                color="onSurfaceVariant"
                numberOfLines={2}
              >
                {track.artist}
              </AppText>
              {track.album ? (
                <AppText
                  testID="player.album"
                  variant="bodySmall"
                  color="onSurfaceVariant"
                  numberOfLines={1}
                >
                  {track.album}
                </AppText>
              ) : null}
            </View>
            <PressableScale
              testID="player.like"
              accessibilityLabel={liked ? 'Unlike' : 'Like'}
              accessibilityState={{ selected: liked }}
              onPress={() => {
                setLiked.mutate({ track, liked: !liked });
              }}
              haptic="selection"
              style={[
                styles.likeButton,
                {
                  backgroundColor: theme.colors.surfaceContainerHigh,
                  borderRadius: radii.pill,
                },
              ]}
            >
              <Icon
                name={liked ? 'heartFilled' : 'heart'}
                size={24}
                color={liked ? 'primary' : 'onSurface'}
              />
            </PressableScale>
          </View>

          <View style={{ gap: spacing[5] }}>
            <PlayerSeekBar
              testID="player.seekBar"
              positionMs={positionMs}
              durationMs={durationMs}
              onSeek={seekTo}
            />
            <PlayerTransport
              isPlaying={isPlaying}
              onPrevious={previous}
              onPlayPause={togglePlay}
              onNext={next}
              canSkip={queueLength > 1}
            />
            <PlayerUtilityRail
              shuffleEnabled={shuffleEnabled}
              repeatMode={repeatMode}
              sleepTimerMinutes={sleepTimerMinutes}
              onToggleShuffle={toggleShuffle}
              onCycleRepeat={cycleRepeat}
              onOpenSleepTimer={() => setSleepOpen(true)}
            />
          </View>
        </ScrollView>
      )}
      {sleepOpen && track ? (
        <SleepTimerSheet onClose={() => setSleepOpen(false)} />
      ) : null}
      {menuOpen && track ? (
        <TrackMenuSheet
          track={track}
          showPlayAction={false}
          onClose={() => setMenuOpen(false)}
          onOpenSleepTimer={() => setSleepOpen(true)}
          onAddToPlaylist={(nextTrack) => {
            setMenuOpen(false);
            setPlaylistTarget(nextTrack);
          }}
        />
      ) : null}
      {playlistTarget ? (
        <AddToPlaylistSheet
          track={playlistTarget}
          onClose={() => setPlaylistTarget(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerOuter: {
    width: '100%',
  },
  header: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSlot: {
    width: 112,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerSlotRight: {
    justifyContent: 'flex-end',
  },
  headerCopy: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    letterSpacing: 0.6,
  },
  queueWrap: {
    flex: 1,
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingTop: spacing[2],
    paddingHorizontal: spacing[4],
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    flexGrow: 1,
  },
  artworkWrap: {
    alignItems: 'center',
  },
  seekFeedback: {
    position: 'absolute',
    top: spacing[3],
    right: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleCopy: {
    flex: 1,
  },
  likeButton: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
