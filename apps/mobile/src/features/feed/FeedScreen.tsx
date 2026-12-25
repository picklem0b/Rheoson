/**
 * Feed tab showing home shelves from InnerTube with cached offline first paint.
 * Loading, empty, error, and pull-to-refresh states follow the Android feed.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TabScaffold } from '@/components/layout/TabScaffold';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { FeedLoadingSkeleton } from '@/features/feed/components/FeedLoadingSkeleton';
import { HomeShelfSection } from '@/features/feed/components/HomeShelfSection';
import { AppearanceSheet } from '@/features/settings/AppearanceSheet';
import { useHomeFeed } from '@/hooks/feed/useHomeFeed';
import { useTheme } from '@/theme/provider/useTheme';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

export function FeedScreen() {
  const theme = useTheme();
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const feed = useHomeFeed();
  const shelves = (feed.data?.page.shelves ?? []).filter(
    (shelf) => shelf.items.length > 0,
  );
  const showLoading = feed.isPending && !feed.data;
  const showError = feed.isError && !feed.data;
  const refreshing = feed.isRefetching && !feed.isPending;

  return (
    <>
      <TabScaffold
        title="Feed"
        subtitle="Your music, picked for you."
        testID="feed.screen"
        refreshing={refreshing}
        onRefresh={() => {
          void feed.refetch();
        }}
        headerRight={
          <PressableScale
            testID="feed.appearanceButton"
            accessibilityLabel="Appearance settings"
            onPress={() => setAppearanceOpen(true)}
            haptic="light"
            style={[
              styles.appearanceButton,
              {
                backgroundColor: theme.colors.surfaceContainerHigh,
                borderRadius: radii.pill,
              },
            ]}
          >
            <Icon name="palette" size={22} color="onSurface" />
          </PressableScale>
        }
      >
        {showLoading ? (
          <FeedLoadingSkeleton />
        ) : showError ? (
          <GlassSurface style={{ padding: spacing[5] }}>
            <ErrorState
              testID="feed.error"
              title="Couldn't load your feed"
              message="Check your connection and try again."
              onRetry={() => {
                void feed.refetch();
              }}
            />
          </GlassSurface>
        ) : shelves.length === 0 ? (
          <GlassSurface style={{ padding: spacing[5] }}>
            <EmptyState
              testID="feed.empty"
              icon="sparkles"
              title="Your feed is empty"
              message="Pull down to refresh, or search for music."
            />
          </GlassSurface>
        ) : (
          <View style={[styles.shelves, { gap: spacing[5] }]}>
            {shelves.map((shelf, index) => (
              <HomeShelfSection
                key={`${shelf.title}:${shelf.moreBrowseId ?? index}`}
                shelf={shelf}
                index={index}
              />
            ))}
          </View>
        )}
      </TabScaffold>
      <AppearanceSheet
        visible={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  appearanceButton: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shelves: {
    width: '100%',
  },
});
