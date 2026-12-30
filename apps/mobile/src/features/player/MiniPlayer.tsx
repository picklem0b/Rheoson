/**
 * Compact now-playing bar docked above the tab dock.
 * Reads the shared player store, toggles play, skips tracks, expands the full
 * player, and supports swipe left/right to change tracks, swipe up to expand,
 * and swipe down to stop and clear the queue.
 */
import * as Haptics from 'expo-haptics';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AnimatedReanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Artwork } from '@/components/media/Artwork';
import { AppText } from '@/components/ui/AppText';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { usePlayerStore } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { withAlpha } from '@/theme/tokens/color.util';
import { layout } from '@/theme/tokens/layout.tokens';
import { springConfig } from '@/theme/tokens/motion.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

import { AnimatedPlayPauseIcon } from './AnimatedPlayPauseIcon';
import {
  miniPlayerDragAxis,
  miniPlayerDragProgress,
  MINI_SWIPE_START,
  resolveMiniPlayerSwipe,
  type MiniPlayerSwipeAxis,
} from './miniPlayer.gesture';

const TAB_ROUTES = new Set(['/', '/stats', '/library', '/search']);

function fireHaptic(kind: 'selection' | 'impact'): void {
  if (kind === 'selection') {
    void Haptics.selectionAsync().catch(() => undefined);
  } else {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => undefined,
    );
  }
}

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
  const previous = usePlayerStore((state) => state.previous);
  const stopAndClear = usePlayerStore((state) => state.stopAndClear);

  const [pan] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const [dragAlpha] = useState(() => new Animated.Value(1));
  const dragAxis = useSharedValue<MiniPlayerSwipeAxis>('none');
  const dragDx = useSharedValue(0);
  const dragDy = useSharedValue(0);
  const artworkScale = useSharedValue(1);
  const playCorner = useSharedValue(22);

  useEffect(() => {
    if (theme.reduceMotion) {
      artworkScale.set(isPlaying ? 1 : 0.92);
      playCorner.set(isPlaying ? 14 : 22);
      return;
    }
    artworkScale.set(
      withSpring(
        isPlaying ? 1 : 0.92,
        springConfig(theme.motion.springs.spatialDefault),
      ),
    );
    playCorner.set(
      withSpring(
        isPlaying ? 14 : 22,
        springConfig(theme.motion.springs.spatialDefault),
      ),
    );
  }, [
    artworkScale,
    isPlaying,
    playCorner,
    theme.motion.springs.spatialDefault,
    theme.reduceMotion,
  ]);

  const artworkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: artworkScale.value }],
  }));
  const playShapeStyle = useAnimatedStyle(() => ({
    borderRadius: playCorner.value,
  }));

  const panResponder = useMemo(() => {
    const spring = springConfig(theme.motion.springs.spatialDefault);
    const settle = () => {
      dragAxis.set('none');
      dragDx.set(0);
      dragDy.set(0);
      Animated.spring(pan, {
        toValue: { x: 0, y: 0 },
        ...spring,
        useNativeDriver: true,
      }).start();
      Animated.timing(dragAlpha, {
        toValue: 1,
        duration: theme.motion.durations.quick,
        useNativeDriver: true,
      }).start();
    };
    const handleRelease = (
      _event: GestureResponderEvent,
      gesture: PanResponderGestureState,
    ) => {
      const action = resolveMiniPlayerSwipe({
        axis: dragAxis.value,
        dx: dragDx.value,
        dy: dragDy.value,
        velocityY: gesture.vy,
      });
      if (action === 'next') {
        if (usePlayerStore.getState().queue.length > 1) {
          fireHaptic('selection');
          next();
        }
      } else if (action === 'previous') {
        if (usePlayerStore.getState().queue.length > 1) {
          fireHaptic('selection');
          previous();
        }
      } else if (action === 'dismiss') {
        fireHaptic('impact');
        stopAndClear();
      } else if (action === 'expand') {
        fireHaptic('selection');
        router.push('/player');
      }
      settle();
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_event, gesture) =>
        Math.abs(gesture.dx) > MINI_SWIPE_START ||
        Math.abs(gesture.dy) > MINI_SWIPE_START,
      onPanResponderGrant: () => {
        dragAxis.set('none');
        dragDx.set(0);
        dragDy.set(0);
      },
      onPanResponderMove: (_event, gesture) => {
        const { dx, dy } = gesture;
        let axis = dragAxis.value;
        if (axis === 'none') {
          if (Math.abs(dx) <= MINI_SWIPE_START && Math.abs(dy) <= MINI_SWIPE_START) {
            return;
          }
          axis = miniPlayerDragAxis(dx, dy);
          dragAxis.set(axis);
        }
        if (axis === 'horizontal') {
          dragDx.set(dx);
          dragDy.set(0);
          pan.setValue({ x: dx, y: 0 });
        } else {
          dragDx.set(0);
          dragDy.set(dy);
          pan.setValue({ x: 0, y: Math.max(0, dy) });
        }
        dragAlpha.setValue(
          miniPlayerDragProgress(
            axis === 'horizontal' ? dx : 0,
            axis === 'vertical' ? dy : 0,
          ),
        );
      },
      onPanResponderRelease: handleRelease,
      onPanResponderTerminate: () => settle(),
      onPanResponderTerminationRequest: () => true,
    });
  }, [
    dragAlpha,
    dragAxis,
    dragDx,
    dragDy,
    next,
    pan,
    previous,
    router,
    stopAndClear,
    theme.motion.durations.quick,
    theme.motion.springs.spatialDefault,
  ]);

  if (!track || pathname === '/player') {
    return null;
  }

  const progressRatio =
    durationMs > 0
      ? Math.min(1, Math.max(0, positionMs / durationMs))
      : 0;
  const bottom =
    insets.bottom +
    (TAB_ROUTES.has(pathname)
      ? layout.miniPlayerDockOffset
      : layout.miniPlayerStandaloneOffset);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.host,
        {
          bottom,
          paddingHorizontal: layout.miniPlayerHorizontalMargin,
        },
      ]}
    >
      <Animated.View
        testID="miniPlayer.root"
        {...panResponder.panHandlers}
        style={[
          styles.cardHost,
          {
            maxWidth: layout.maxContentWidth,
            shadowColor: theme.colors.scrim,
            transform: pan.getTranslateTransform(),
            opacity: dragAlpha,
          },
        ]}
      >
        <GlassSurface radius={radii.miniPlayer}>
          <View
            style={[
              styles.row,
              {
                paddingLeft: spacing[4],
                paddingRight: spacing[4],
                paddingVertical: spacing[3],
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
              <AnimatedReanimated.View style={artworkStyle}>
                <Artwork
                  testID="miniPlayer.artwork"
                  uri={track.artworkUrl}
                  size={layout.miniPlayerArtworkSize}
                  radius={12}
                  fallbackIcon="music"
                  fallbackIconSize={18}
                />
              </AnimatedReanimated.View>
              <View style={[styles.copy, { gap: spacing[1] }]}>
                <AppText
                  testID="miniPlayer.title"
                  variant="titleMedium"
                  numberOfLines={1}
                  style={styles.title}
                >
                  {track.name}
                </AppText>
                <AppText
                  testID="miniPlayer.artist"
                  variant="labelMedium"
                  color="onSurfaceVariant"
                  numberOfLines={1}
                  style={styles.artist}
                >
                  {track.artist}
                </AppText>
              </View>
            </PressableScale>
            <AnimatedReanimated.View
              style={[
                styles.playShape,
                { backgroundColor: theme.colors.primary },
                playShapeStyle,
              ]}
            >
              <PressableScale
                testID="miniPlayer.playPause"
                accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
                onPress={togglePlay}
                haptic="selection"
                style={styles.playButtonFill}
              >
                <AnimatedPlayPauseIcon
                  isPlaying={isPlaying}
                  size={22}
                  color="onPrimary"
                />
              </PressableScale>
            </AnimatedReanimated.View>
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
                  marginLeft: spacing[2],
                  opacity: queueLength <= 1 ? 0.45 : 1,
                },
              ]}
            >
              <Icon name="next" size={22} color="onSecondaryContainer" />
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
            style={[
              styles.progressTrack,
              {
                backgroundColor: withAlpha(theme.colors.onSurface, 0.14),
                marginHorizontal: spacing[4],
                marginBottom: spacing[2],
              },
            ]}
          >
            <View
              testID="miniPlayer.progressFill"
              style={{
                width: `${progressRatio * 100}%`,
                height: 2,
                borderRadius: radii.pill,
                backgroundColor: theme.colors.primary,
              }}
            />
          </View>
        </GlassSurface>
      </Animated.View>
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
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.androidTouchTarget,
  },
  copy: {
    flex: 1,
  },
  title: {
    fontWeight: '600',
  },
  artist: {
    fontWeight: '500',
  },
  playShape: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  playButtonFill: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  control: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
});
