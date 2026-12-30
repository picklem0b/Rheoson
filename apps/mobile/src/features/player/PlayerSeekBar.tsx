/**
 * Tap and drag-to-seek progress bar with elapsed and total time labels.
 * Tapping the right time pill switches between total duration and remaining.
 */
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import { formatDuration } from '@/lib/track/track.format';
import { useTheme } from '@/theme/provider/useTheme';
import { withAlpha } from '@/theme/tokens/color.util';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

export interface PlayerSeekBarProps {
  positionMs: number;
  durationMs: number;
  onSeek: (positionMs: number) => void;
  testID?: string;
}

const SEEK_STEP_MS = 5000;
const TRACK_HEIGHT = 5;
const THUMB_SIZE = 14;
const THUMB_SCRUB_SIZE = 20;
const HIT_AREA_HEIGHT = 32;

export function PlayerSeekBar({
  positionMs,
  durationMs,
  onSeek,
  testID = 'player.seekBar',
}: PlayerSeekBarProps) {
  const theme = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const [scrubMs, setScrubMs] = useState<number | null>(null);
  const [showRemaining, setShowRemaining] = useState(false);
  const safeDuration = Math.max(0, durationMs);
  const safePosition = Math.min(Math.max(0, positionMs), safeDuration);
  const displayPosition = scrubMs ?? safePosition;
  const ratio = safeDuration > 0 ? displayPosition / safeDuration : 0;
  const scrubbing = scrubMs !== null;
  const thumbSize = scrubbing ? THUMB_SCRUB_SIZE : THUMB_SIZE;

  const handleLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  const positionFromX = (locationX: number): number | null => {
    if (trackWidth <= 0 || safeDuration <= 0) {
      return null;
    }
    const x = Math.min(Math.max(0, locationX), trackWidth);
    return Math.round((x / trackWidth) * safeDuration);
  };

  const seekFromEvent = (event: GestureResponderEvent) => {
    const next = positionFromX(event.nativeEvent.locationX ?? 0);
    if (next !== null) {
      onSeek(next);
    }
  };

  const handleAccessibilityAction = (event: {
    nativeEvent: { actionName: string };
  }) => {
    if (safeDuration <= 0) {
      return;
    }
    if (event.nativeEvent.actionName === 'increment') {
      onSeek(Math.min(safeDuration, safePosition + SEEK_STEP_MS));
    } else if (event.nativeEvent.actionName === 'decrement') {
      onSeek(Math.max(0, safePosition - SEEK_STEP_MS));
    }
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponderCapture: () => false,
    onMoveShouldSetPanResponderCapture: (_event, gesture) =>
      trackWidth > 0 &&
      safeDuration > 0 &&
      Math.abs(gesture.dx) > 6 &&
      Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderMove: (event) => {
      const next = positionFromX(event.nativeEvent.locationX ?? 0);
      if (next !== null) {
        setScrubMs(next);
      }
    },
    onPanResponderRelease: (event) => {
      const next =
        positionFromX(event.nativeEvent.locationX ?? 0) ?? scrubMs;
      if (next !== null) {
        onSeek(next);
        void Haptics.selectionAsync().catch(() => undefined);
      }
      setScrubMs(null);
    },
    onPanResponderTerminate: () => {
      setScrubMs(null);
    },
  });

  const formatRemaining = () => {
    if (safeDuration <= 0) {
      return formatDuration(0);
    }
    const remaining = Math.max(
      0,
      safeDuration - Math.min(displayPosition, safeDuration),
    );
    return `\u2212${formatDuration(Math.floor(remaining / 1000))}`;
  };

  return (
    <View style={{ gap: spacing[2] }}>
      <View {...panResponder.panHandlers}>
        <Pressable
          testID={testID}
          accessibilityRole="adjustable"
          accessibilityLabel="Seek"
          accessibilityValue={{
            min: 0,
            max: Math.round(safeDuration),
            now: Math.round(displayPosition),
          }}
          accessibilityActions={[
            { name: 'increment', label: 'Seek forward' },
            { name: 'decrement', label: 'Seek back' },
          ]}
          onAccessibilityAction={handleAccessibilityAction}
          onLayout={handleLayout}
          onPress={seekFromEvent}
          hitSlop={{ top: spacing[4], bottom: spacing[4] }}
          style={styles.hitArea}
        >
          <View
            style={[
              styles.track,
              {
                backgroundColor: withAlpha(theme.colors.onSurface, 0.16),
                borderRadius: radii.pill,
              },
            ]}
          >
            <View
              testID={`${testID}.fill`}
              style={{
                width: `${ratio * 100}%`,
                backgroundColor: theme.colors.primary,
                borderRadius: radii.pill,
              }}
            />
          </View>
          {trackWidth > 0 ? (
            <View
              pointerEvents="none"
              testID={`${testID}.thumb`}
              style={[
                styles.thumb,
                {
                  width: thumbSize,
                  height: thumbSize,
                  borderRadius: thumbSize / 2,
                  top: (HIT_AREA_HEIGHT - thumbSize) / 2,
                  left: ratio * trackWidth - thumbSize / 2,
                  backgroundColor: theme.colors.primary,
                },
              ]}
            />
          ) : null}
        </Pressable>
      </View>
      <View style={styles.times}>
        <AppText
          testID={`${testID}.current`}
          variant="labelMedium"
          color="onSurfaceVariant"
          tabular
        >
          {formatDuration(Math.floor(displayPosition / 1000))}
        </AppText>
        <PressableScale
          testID={`${testID}.remainingToggle`}
          accessibilityRole="button"
          accessibilityLabel={
            showRemaining
              ? 'Remaining time, tap to show total'
              : 'Total time, tap to show remaining'
          }
          onPress={() => setShowRemaining((value) => !value)}
          haptic="selection"
          style={styles.timePill}
        >
          <Animated.View
            key={showRemaining ? 'remaining' : 'total'}
            entering={theme.reduceMotion ? undefined : FadeIn.duration(150)}
            exiting={theme.reduceMotion ? undefined : FadeOut.duration(110)}
          >
            <AppText
              testID={`${testID}.total`}
              variant="labelMedium"
              color={showRemaining ? 'primary' : 'onSurfaceVariant'}
              tabular
            >
              {showRemaining
                ? formatRemaining()
                : formatDuration(Math.floor(safeDuration / 1000))}
            </AppText>
          </Animated.View>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hitArea: {
    height: HIT_AREA_HEIGHT,
    justifyContent: 'center',
  },
  track: {
    height: TRACK_HEIGHT,
    overflow: 'hidden',
  },
  thumb: {
    position: 'absolute',
  },
  times: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timePill: {
    minHeight: layout.androidTouchTarget,
    minWidth: 64,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
