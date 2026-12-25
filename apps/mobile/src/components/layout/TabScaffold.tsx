/** Shared screen scaffold with safe-area insets, content width cap, and a scrolling body. */
import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { usePlayerStore } from '@/stores/player/player.store';
import { layout } from '@/theme/tokens/layout.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

export interface TabScaffoldProps {
  title: string;
  subtitle?: string;
  headerRight?: ReactNode;
  children: ReactNode;
  testID?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function TabScaffold({
  title,
  subtitle,
  headerRight,
  children,
  testID,
  refreshing = false,
  onRefresh,
}: TabScaffoldProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const hasMiniPlayer = usePlayerStore(
    (state) => state.queue.length > 0 && state.currentIndex >= 0,
  );

  return (
    <ScrollView
      testID={testID}
      style={[styles.root, { backgroundColor: theme.colors.background }]}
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
            gap: spacing[6],
            paddingTop: insets.top + spacing[5],
            paddingHorizontal: spacing[5],
            paddingBottom:
              insets.bottom +
              layout.shellContentBottomPadding +
              (hasMiniPlayer ? layout.miniPlayerClearance : 0),
          },
        ]}
      >
        <View style={[styles.header, { gap: spacing[4] }]}>
          <View style={[styles.headerCopy, { gap: spacing[1] }]}>
            <AppText variant="headlineMedium" accessibilityRole="header">
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="bodySmall" color="onSurfaceVariant">
                {subtitle}
              </AppText>
            ) : null}
          </View>
          {headerRight}
        </View>
        {children}
      </View>
    </ScrollView>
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
  headerCopy: {
    flex: 1,
  },
});
