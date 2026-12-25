/** Tap-to-seek progress bar with elapsed and total time labels. */
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { formatDuration } from '@/lib/track/track.format';
import { useTheme } from '@/theme/provider/useTheme';
import { withAlpha } from '@/theme/tokens/color.util';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

export interface PlayerSeekBarProps {
  positionMs: number;
  durationMs: number;
  onSeek: (positionMs: number) => void;
  testID?: string;
}

const SEEK_STEP_MS = 5000;

export function PlayerSeekBar({
  positionMs,
  durationMs,
  onSeek,
  testID = 'player.seekBar',
}: PlayerSeekBarProps) {
  const theme = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const safeDuration = Math.max(0, durationMs);
  const safePosition = Math.min(Math.max(0, positionMs), safeDuration);
  const ratio = safeDuration > 0 ? safePosition / safeDuration : 0;

  const handleLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  const seekFromEvent = (event: GestureResponderEvent) => {
    if (trackWidth <= 0 || safeDuration <= 0) {
      return;
    }
    const x = Math.min(
      Math.max(0, event.nativeEvent.locationX ?? 0),
      trackWidth,
    );
    onSeek(Math.round((x / trackWidth) * safeDuration));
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

  return (
    <View style={{ gap: spacing[2] }}>
      <Pressable
        testID={testID}
        accessibilityRole="adjustable"
        accessibilityLabel="Seek"
        accessibilityValue={{
          min: 0,
          max: Math.round(safeDuration),
          now: Math.round(safePosition),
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
                left: ratio * trackWidth - 7,
                backgroundColor: theme.colors.primary,
              },
            ]}
          />
        ) : null}
      </Pressable>
      <View style={styles.times}>
        <AppText
          testID={`${testID}.current`}
          variant="labelMedium"
          color="onSurfaceVariant"
          tabular
        >
          {formatDuration(Math.floor(safePosition / 1000))}
        </AppText>
        <AppText
          testID={`${testID}.total`}
          variant="labelMedium"
          color="onSurfaceVariant"
          tabular
        >
          {formatDuration(Math.floor(safeDuration / 1000))}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hitArea: {
    height: 28,
    justifyContent: 'center',
  },
  track: {
    height: 6,
    overflow: 'hidden',
  },
  thumb: {
    position: 'absolute',
    top: 7,
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  times: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
