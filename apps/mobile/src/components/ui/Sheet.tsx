/** Modal sheet with backdrop, scrollable body, and header actions. */
import { useEffect, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { withAlpha } from '@/theme/tokens/color.util';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { springConfig } from '@/theme/tokens/motion.tokens';
import { useTheme } from '@/theme/provider/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  testID?: string;
}

export function Sheet({
  visible,
  onClose,
  title,
  children,
  testID,
}: SheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!visible) {
      return;
    }
    if (theme.reduceMotion) {
      progress.set(1);
      return;
    }
    progress.set(0);
    progress.set(
      withSpring(
        1,
        springConfig(theme.motion.springs.playerSheetOpen),
      ),
    );
  }, [
    progress,
    theme.motion.springs.playerSheetOpen,
    theme.reduceMotion,
    visible,
  ]);

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * windowHeight }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.scrim,
            {
              backgroundColor: withAlpha(
                theme.colors.scrim,
                layout.sheetScrimAlpha,
              ),
            },
            scrimStyle,
          ]}
        />
        <Pressable
          style={styles.dismissArea}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Dismiss sheet"
        />
        <Animated.View
          testID={testID}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surfaceContainerHigh,
              borderTopLeftRadius: radii.playerSheet,
              borderTopRightRadius: radii.playerSheet,
              maxWidth: layout.sheetMaxWidth,
              maxHeight: windowHeight * layout.sheetMaxHeightRatio,
              paddingBottom: insets.bottom + layout.sheetBottomPadding,
              paddingHorizontal: spacing[6],
              paddingTop: spacing[3],
            },
            sheetStyle,
          ]}
        >
          <View
            style={[
              styles.grabber,
              {
                backgroundColor: theme.colors.outlineVariant,
                borderRadius: radii.pill,
                height: spacing[2],
                marginBottom: spacing[4],
                width: spacing[9],
              },
            ]}
          />
          {title ? (
            <View style={[styles.header, { gap: spacing[4], marginBottom: spacing[4] }]}>
              <AppText
                variant="headlineSmall"
                numberOfLines={1}
                style={styles.headerTitle}
              >
                {title}
              </AppText>
              <PressableScale
                onPress={onClose}
                haptic="light"
                accessibilityLabel="Close sheet"
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color="onSurfaceVariant" />
              </PressableScale>
            </View>
          ) : null}
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: spacing[4], paddingBottom: spacing[2] }}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  dismissArea: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    width: '100%',
    overflow: 'hidden',
  },
  grabber: {
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
  },
  closeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
