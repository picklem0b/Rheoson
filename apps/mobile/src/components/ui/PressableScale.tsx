/** Pressable wrapper with spring scale animation and optional haptic feedback. */
import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { springConfig } from '@/theme/tokens/motion.tokens';
import { useTheme } from '@/theme/provider/useTheme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type HapticKind =
  | 'none'
  | 'light'
  | 'selection'
  | 'medium'
  | 'success'
  | 'error';

export interface PressableScaleProps
  extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: HapticKind;
}

function fireHaptic(kind: HapticKind): void {
  switch (kind) {
    case 'light':
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
        () => undefined,
      );
      break;
    case 'medium':
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
        () => undefined,
      );
      break;
    case 'selection':
      void Haptics.selectionAsync().catch(() => undefined);
      break;
    case 'success':
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
      break;
    case 'error':
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Error,
      ).catch(() => undefined);
      break;
    case 'none':
    default:
      break;
  }
}

export function PressableScale({
  children,
  style,
  scaleTo,
  haptic = 'light',
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const theme = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const setPressed = (pressed: boolean) => {
    if (theme.reduceMotion) {
      return;
    }
    const preset = pressed
      ? theme.motion.springs.spatialFast
      : theme.motion.springs.spatialDefault;
    const target = pressed ? (scaleTo ?? theme.motion.pressScale) : 1;
    scale.set(withSpring(target, springConfig(preset)));
  };

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      accessibilityRole={rest.accessibilityRole ?? 'button'}
      accessibilityState={{ ...rest.accessibilityState, disabled: Boolean(disabled) }}
      onPressIn={(event) => {
        setPressed(true);
        if (!disabled && theme.hapticsEnabled) {
          fireHaptic(haptic);
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}
