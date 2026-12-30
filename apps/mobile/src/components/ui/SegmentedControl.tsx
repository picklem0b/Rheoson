/** Animated segmented selector with a sliding indicator and theme-aware colors. */
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { withAlpha } from '@/theme/tokens/color.util';
import { segmentedControl } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  testID?: string;
}

interface SegmentChipProps {
  label: string;
  selected: boolean;
  pillColor: string;
  onPress: () => void;
}

function SegmentChip({
  label,
  selected,
  pillColor,
  onPress,
}: SegmentChipProps) {
  const theme = useTheme();
  const progress = useSharedValue(selected ? 1 : 0);
  const transparent = withAlpha(pillColor, 0);

  useEffect(() => {
    const target = selected ? 1 : 0;
    progress.set(
      theme.reduceMotion
        ? target
        : withTiming(target, { duration: theme.motion.durations.quick }),
    );
  }, [progress, selected, theme.motion.durations.quick, theme.reduceMotion]);

  const pillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [transparent, pillColor],
    ),
  }));

  return (
    <PressableScale
      haptic="selection"
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={[
        styles.segment,
        {
          borderRadius: theme.radii.segmentPill,
          paddingHorizontal: spacing[5],
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pill,
          {
            borderRadius: theme.radii.segmentPill,
            top: spacing[2],
            bottom: spacing[2],
          },
          pillStyle,
        ]}
      />
      <AppText
        variant="labelLarge"
        color={selected ? 'onSurface' : 'onSurfaceVariant'}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </PressableScale>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  testID,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const pillColor = theme.isDark
    ? theme.colors.surfaceBright
    : theme.colors.surface;

  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.track,
        {
          backgroundColor: theme.colors.surfaceContainerHigh,
          borderRadius: theme.radii.segmentTrack,
          padding: segmentedControl.trackPadding,
        },
      ]}
    >
      {options.map((option) => (
        <SegmentChip
          key={option.value}
          label={option.label}
          selected={value === option.value}
          pillColor={pillColor}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
  },
  segment: {
    minHeight: segmentedControl.touchTarget,
    minWidth: segmentedControl.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
