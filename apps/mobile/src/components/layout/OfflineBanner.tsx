/** Animated banner below the status bar while offline; respects reduced motion. */
import { useNetworkState } from 'expo-network';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { withAlpha } from '@/theme/tokens/color.util';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

export interface OfflineBannerProps {
  testID?: string;
}

export function OfflineBanner({
  testID = 'shell.offlineBanner',
}: OfflineBannerProps) {
  const network = useNetworkState();
  const offline =
    network.isConnected === false || network.isInternetReachable === false;

  if (!offline) {
    return null;
  }

  return <OfflineBannerContent testID={testID} />;
}

function OfflineBannerContent({ testID }: { testID: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      theme.reduceMotion
        ? 1
        : withTiming(1, { duration: theme.motion.durations.standard }),
    );
  }, [progress, theme.motion.durations.standard, theme.reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * -spacing[3] }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.host,
        {
          paddingTop: insets.top + spacing[2],
          paddingHorizontal: spacing[5],
        },
        animatedStyle,
      ]}
    >
      <View
        testID={testID}
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.banner,
          {
            backgroundColor: theme.colors.warningContainer,
            borderColor: withAlpha(theme.colors.warning, 0.36),
            borderRadius: radii.medium,
            gap: spacing[3],
            paddingHorizontal: spacing[4],
            paddingVertical: spacing[3],
            shadowColor: theme.colors.scrim,
            shadowOffset: {
              width: 0,
              height: layout.offlineBannerShadowOffsetY,
            },
            shadowOpacity: layout.offlineBannerShadowOpacity,
            shadowRadius: layout.offlineBannerShadowRadius,
            elevation: layout.offlineBannerElevation,
          },
        ]}
      >
        <Icon name="warning" size={20} color="warning" />
        <AppText
          variant="labelMedium"
          color="onWarningContainer"
          style={styles.message}
        >
          {"You're offline. Showing saved content."}
        </AppText>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    alignItems: 'center',
    zIndex: layout.offlineBannerZIndex,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: layout.maxContentWidth,
    borderWidth: 1,
  },
  message: {
    flex: 1,
  },
});
