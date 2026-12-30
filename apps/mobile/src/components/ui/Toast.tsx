/** Transient animated toast message with auto-dismiss. */
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export interface ToastProps {
  visible: boolean;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}

export function Toast({
  visible,
  message,
  actionLabel,
  onAction,
  testID,
}: ToastProps) {
  const theme = useTheme();
  const progress = useSharedValue(visible ? 1 : 0);
  const enterOffset = spacing[5];

  useEffect(() => {
    const target = visible ? 1 : 0;
    progress.set(
      theme.reduceMotion
        ? target
        : withTiming(target, {
            duration: visible
              ? theme.motion.durations.standard
              : theme.motion.durations.quick,
          }),
    );
  }, [
    progress,
    theme.motion.durations.quick,
    theme.motion.durations.standard,
    theme.reduceMotion,
    visible,
  ]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * enterOffset }],
  }));

  return (
    <Animated.View
      testID={testID}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'yes' : 'no-hide-descendants'}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.inverseSurface,
          borderRadius: radii.medium,
          gap: spacing[4],
          paddingHorizontal: spacing[5],
        },
        animatedStyle,
      ]}
    >
      <AppText variant="bodyMedium" color="inverseOnSurface" style={styles.message}>
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <PressableScale
          onPress={onAction}
          haptic="light"
          accessibilityLabel={actionLabel}
          style={styles.action}
        >
          <AppText variant="labelLarge" color="inversePrimary" numberOfLines={1}>
            {actionLabel}
          </AppText>
        </PressableScale>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: layout.maxContentWidth,
    minHeight: layout.toastMinHeight,
  },
  message: {
    flex: 1,
  },
  action: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
  },
});
