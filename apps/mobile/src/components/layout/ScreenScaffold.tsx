/** Shared pushed-screen scaffold with a back header, safe areas, and scrolling body. */
import type { ReactNode } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { usePlayerStore } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { layout } from '@/theme/tokens/layout.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

export interface ScreenScaffoldProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  headerRight?: ReactNode;
  children: ReactNode;
  testID?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function ScreenScaffold({
  title,
  subtitle,
  onBack,
  headerRight,
  children,
  testID,
  refreshing = false,
  onRefresh,
}: ScreenScaffoldProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const hasMiniPlayer = usePlayerStore(
    (state) => state.queue.length > 0 && state.currentIndex >= 0,
  );

  return (
    <View
      testID={testID}
      style={[styles.root, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          ) : undefined
        }
      >
        <View
          style={[
            styles.content,
            {
              gap: spacing[5],
              paddingTop: insets.top + spacing[4],
              paddingHorizontal: spacing[5],
              paddingBottom:
                insets.bottom +
                spacing[9] +
                (hasMiniPlayer ? layout.miniPlayerClearance : 0),
            },
          ]}
        >
          <View style={[styles.header, { gap: spacing[3] }]}>
            <PressableScale
              testID={testID ? `${testID}.back` : undefined}
              accessibilityLabel="Go back"
              onPress={onBack}
              haptic="light"
              style={[
                styles.backButton,
                {
                  backgroundColor: theme.colors.surfaceContainerHigh,
                  borderRadius: theme.radii.pill,
                },
              ]}
            >
              <Icon name="back" size={22} color="onSurface" />
            </PressableScale>
            <View style={[styles.headerCopy, { gap: spacing[1] }]}>
              <AppText variant="headlineMedium" accessibilityRole="header" numberOfLines={1}>
                {title}
              </AppText>
              {subtitle ? (
                <AppText variant="bodySmall" color="onSurfaceVariant" numberOfLines={1}>
                  {subtitle}
                </AppText>
              ) : null}
            </View>
            {headerRight}
          </View>
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  content: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
  },
});
