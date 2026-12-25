/** Animated on/off switch with theme-aware track and thumb colors. */
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

const THUMB_TRAVEL =
  layout.switchTrackWidth -
  layout.switchBorderWidth * 2 -
  layout.switchThumbSize -
  layout.switchThumbInset * 2;

export interface ToggleSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  testID?: string;
}

export function ToggleSwitch({
  value,
  onValueChange,
  accessibilityLabel,
  disabled = false,
  testID,
}: ToggleSwitchProps) {
  const theme = useTheme();
  const offTrack = theme.colors.surfaceContainerHighest;
  const onTrack = theme.colors.primary;
  const offThumb = theme.colors.outline;
  const onThumb = theme.colors.onPrimary;
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    const target = value ? 1 : 0;
    progress.set(
      theme.reduceMotion
        ? target
        : withTiming(target, { duration: theme.motion.durations.quick }),
    );
  }, [progress, theme.motion.durations.quick, theme.reduceMotion, value]);

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [offTrack, onTrack],
    ),
    borderColor: interpolateColor(progress.value, [0, 1], [offThumb, onTrack]),
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [offThumb, onThumb],
    ),
    transform: [
      {
        translateX: interpolate(progress.value, [0, 1], [0, THUMB_TRAVEL]),
      },
    ],
  }));

  return (
    <PressableScale
      testID={testID}
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      haptic="light"
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      style={styles.touch}
    >
      <Animated.View
        style={[
          styles.track,
          {
            borderRadius: radii.pill,
            borderWidth: layout.switchBorderWidth,
          },
          trackStyle,
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            {
              borderRadius: layout.switchThumbSize / 2,
              height: layout.switchThumbSize,
              left: layout.switchThumbInset,
              top: layout.switchThumbInset,
              width: layout.switchThumbSize,
            },
            thumbStyle,
          ]}
        >
          <Icon
            name={value ? 'check' : 'close'}
            size={layout.switchIconSize}
            color={value ? 'primary' : 'surfaceContainerHighest'}
          />
        </Animated.View>
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  touch: {
    minWidth: layout.switchTrackWidth,
    minHeight: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    width: layout.switchTrackWidth,
    height: layout.switchTrackHeight,
  },
  thumb: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
