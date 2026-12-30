/** Shimmer placeholder block that falls back to a static tint when motion is reduced. */
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import {
  StyleSheet,
  View,
  useWindowDimensions,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { withAlpha } from '@/theme/tokens/color.util';
import { useTheme } from '@/theme/provider/useTheme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Skeleton({
  width = '100%',
  height,
  radius,
  style,
  testID,
}: SkeletonProps) {
  const theme = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const progress = useSharedValue(0);
  const shimmerWidth = Math.max(1, windowWidth * 0.6);
  const animated = !theme.reduceMotion;
  const resolvedHeight = height ?? theme.space[5];
  const resolvedRadius = radius ?? theme.radii.small;

  useEffect(() => {
    if (!animated) {
      progress.set(0);
      return undefined;
    }
    progress.set(0);
    progress.set(
      withRepeat(
        withTiming(1, {
          duration: theme.motion.durations.shimmer,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(progress);
  }, [animated, progress, theme.motion.durations.shimmer]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          -shimmerWidth + progress.value * (windowWidth + shimmerWidth),
      },
    ],
  }));

  const highlight = theme.isDark
    ? theme.colors.surfaceBright
    : theme.colors.surfaceContainerLowest;
  const clear = withAlpha(highlight, 0);

  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width,
          height: resolvedHeight,
          borderRadius: resolvedRadius,
          backgroundColor: theme.colors.surfaceContainerHighest,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {animated ? (
        <Animated.View
          style={[
            styles.shimmer,
            { width: shimmerWidth },
            shimmerStyle,
          ]}
        >
          <LinearGradient
            colors={[clear, withAlpha(highlight, 0.55), clear] as const}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
});
