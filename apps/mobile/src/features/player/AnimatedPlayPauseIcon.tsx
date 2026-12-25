/**
 * Play/pause glyph that crossfades with a small rotation and scale spring
 * when the playback state changes.
 */
import { useEffect, useRef } from 'react';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { useTheme } from '@/theme/provider/useTheme';
import { springConfig } from '@/theme/tokens/motion.tokens';
import type { ThemeColors } from '@/theme/tokens/colors.tokens';

export interface AnimatedPlayPauseIconProps {
  isPlaying: boolean;
  size?: number;
  color?: keyof ThemeColors;
}

export function AnimatedPlayPauseIcon({
  isPlaying,
  size = 22,
  color = 'onPrimary',
}: AnimatedPlayPauseIconProps) {
  const theme = useTheme();
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (theme.reduceMotion) {
      rotation.set(0);
      scale.set(1);
      opacity.set(1);
      return;
    }
    rotation.set(isPlaying ? -22 : 22);
    scale.set(0.55);
    opacity.set(0);
    rotation.set(
      withSpring(0, springConfig(theme.motion.springs.playPauseSpin)),
    );
    scale.set(
      withSpring(1, springConfig(theme.motion.springs.playPauseScale)),
    );
    opacity.set(withTiming(1, { duration: 150 }));
  }, [
    isPlaying,
    opacity,
    rotation,
    scale,
    theme.motion.springs.playPauseScale,
    theme.motion.springs.playPauseSpin,
    theme.reduceMotion,
  ]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { rotate: `${rotation.value}deg` },
      { scale: scale.value },
    ],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Icon name={isPlaying ? 'pause' : 'play'} size={size} color={color} />
    </Animated.View>
  );
}
