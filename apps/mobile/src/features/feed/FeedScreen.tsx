/**
 * Feed tab showing home shelves from InnerTube with cached offline first paint.
 * Supports Android's pinned chips, chip pages, continuation loading, and
 * pull-to-refresh, with clear loading, empty, and error states.
 */
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { TabScaffold } from '@/components/layout/TabScaffold';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { Icon } from '@/components/ui/Icon';
import { PillButton } from '@/components/ui/PillButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { FeedLoadingSkeleton } from '@/features/feed/components/FeedLoadingSkeleton';
import { HomeChipsBar } from '@/features/feed/components/HomeChipsBar';
import { HomeShelfSection } from '@/features/feed/components/HomeShelfSection';
import { AppearanceSheet } from '@/features/settings/AppearanceSheet';
import {
  useHomeChipFeed,
  useHomeContinuationFeed,
} from '@/hooks/feed/useHomeChips';
import { useHomeFeed } from '@/hooks/feed/useHomeFeed';
import { generatedTrackFromSearch } from '@/lib/track/track.generated';
import { usePlayerStore } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import type {
  HomeChip,
  HomeShelf,
  HomeShelfItem,
  HomeTrackItem,
} from '@/types/music/music.types';

export function FeedScreen() {
  const theme = useTheme();
  const router = useRouter();
  const playQueue = usePlayerStore((state) => state.playQueue);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [selectedChip, setSelectedChip] = useState<HomeChip | null>(null);
  const feed = useHomeFeed();
  const chipFeed = useHomeChipFeed(selectedChip);
  const chips = feed.data?.page.chips ?? [];
  const chipActive = selectedChip !== null;
  const activePage = chipActive ? chipFeed.data : feed.data?.page;
  const continuation = useHomeContinuationFeed(activePage?.continuationToken);
  const pageShelves = (activePage?.shelves ?? []).filter(
    (shelf) => shelf.items.length > 0,
  );
  const shelves = [
    ...pageShelves,
    ...continuation.shelves.filter((shelf) => shelf.items.length > 0),
  ];
  const showLoading = chipActive
    ? chipFeed.isPending
    : feed.isPending && !feed.data;
  const showError = chipActive
    ? chipFeed.isError
    : feed.isError && !feed.data;
  const refreshing = chipActive
    ? chipFeed.isRefetching && !chipFeed.isPending
    : feed.isRefetching && !feed.isPending;
  const retry = chipActive ? chipFeed.refetch : feed.refetch;

  const handleShelfCardPress = (shelf: HomeShelf, item: HomeShelfItem) => {
    if (item.kind !== 'track') {
      return;
    }
    const trackItems: HomeTrackItem[] = [];
    for (const entry of shelf.items) {
      if (entry.kind === 'track') {
        trackItems.push(entry);
      }
    }
    const start = trackItems.indexOf(item);
    if (start < 0) {
      return;
    }
    playQueue(
      trackItems.map((entry) => generatedTrackFromSearch(entry.track)),
      start,
    );
  };

  return (
    <>
      <TabScaffold
        title="Feed"
        subtitle="Your music, picked for you."
        testID="feed.screen"
        refreshing={refreshing}
        onRefresh={() => {
          void retry();
        }}
        headerRight={
          <View style={[styles.headerActions, { gap: spacing[2] }]}>
            <PressableScale
              testID="feed.likedButton"
              accessibilityLabel="Liked Songs"
              onPress={() => router.push('/liked')}
              haptic="light"
              style={[
                styles.appearanceButton,
                {
                  backgroundColor: theme.colors.surfaceContainerHigh,
                  borderRadius: radii.pill,
                },
              ]}
            >
              <Icon name="heart" size={22} color="onSurface" />
            </PressableScale>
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
          </View>
        }
      >
        <View style={[styles.body, { gap: spacing[5] }]}>
          <HomeChipsBar
            chips={chips}
            selectedChip={selectedChip}
            onSelectChip={(chip) => {
              if (chip === null) {
                setSelectedChip(null);
                return;
              }
              setSelectedChip((previous) =>
                previous?.title.toLowerCase() === chip.title.toLowerCase()
                  ? null
                  : chip,
              );
            }}
          />

          {showLoading ? (
            <FeedLoadingSkeleton />
          ) : showError ? (
            <GlassSurface style={{ padding: spacing[5] }}>
              <ErrorState
                testID="feed.error"
                title="Couldn't load your feed"
                message="Check your connection and try again."
                onRetry={() => {
                  void retry();
                }}
              />
            </GlassSurface>
          ) : shelves.length === 0 ? (
            <GlassSurface style={{ padding: spacing[5] }}>
              <EmptyState
                testID="feed.empty"
                icon="sparkles"
                title={chipActive ? 'Nothing in this chip yet' : 'Your feed is empty'}
                message={
                  chipActive
                    ? 'Pull down to refresh or choose another chip.'
                    : 'Pull down to refresh, or search for music.'
                }
              />
            </GlassSurface>
          ) : (
            <>
              <View style={[styles.shelves, { gap: spacing[5] }]}>
                {shelves.map((shelf, index) => (
                  <HomeShelfSection
                    key={`${shelf.title}:${shelf.moreBrowseId ?? 'none'}:${index}`}
                    shelf={shelf}
                    index={index}
                    onCardPress={(item) => handleShelfCardPress(shelf, item)}
                    isCardPressable={(item) => item.kind === 'track'}
                  />
                ))}
              </View>
              {continuation.hasMore ? (
                <View style={styles.loadMore}>
                  {continuation.loadingMore ? (
                    <ActivityIndicator
                      testID="feed.loadingMore"
                      color={theme.colors.primary}
                    />
                  ) : (
                    <PillButton
                      testID="feed.loadMore"
                      label="Load more"
                      variant="tonal"
                      icon="chevronDown"
                      onPress={() => {
                        void continuation.loadMore();
                      }}
                    />
                  )}
                </View>
              ) : null}
            </>
          )}
        </View>
      </TabScaffold>
      <AppearanceSheet
        visible={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appearanceButton: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    width: '100%',
  },
  shelves: {
    width: '100%',
  },
  loadMore: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: layout.androidTouchTarget,
  },
});
