/**
 * Search tab with live song results from InnerTube.
 * Blank queries show the search prompt; results use the shared TrackRow card.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TabScaffold } from '@/components/layout/TabScaffold';
import { TrackRow } from '@/components/media/TrackRow';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { SearchField } from '@/components/ui/SearchField';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSearchTracks } from '@/hooks/search/useSearchTracks';
import { useTheme } from '@/theme/provider/useTheme';
import { spacing } from '@/theme/tokens/spacing.tokens';

const SEARCH_SKELETON_ROWS = [0, 1, 2, 3];

export function SearchScreen() {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const trimmed = query.trim();
  const search = useSearchTracks(query);
  const results = search.data ?? [];
  const showLoading = trimmed.length > 0 && search.isPending;
  const showError = trimmed.length > 0 && search.isError;
  const showEmpty =
    trimmed.length > 0 && !showLoading && !showError && results.length === 0;

  return (
    <TabScaffold
      title="Search"
      subtitle="Songs, artists, albums, and playlists."
      testID="search.screen"
    >
      <SearchField
        value={query}
        onChangeText={setQuery}
        accessibilityLabel="Search music"
      />
      {trimmed.length === 0 ? (
        <GlassSurface style={{ padding: spacing[5] }}>
          <EmptyState
            testID="search.prompt"
            icon="music"
            title="Search Rheoson"
            message="Type a song, artist, or album to begin."
          />
        </GlassSurface>
      ) : showLoading ? (
        <View testID="search.loading" style={{ gap: spacing[2] }}>
          {SEARCH_SKELETON_ROWS.map((row) => (
            <View
              key={row}
              style={[
                styles.skeletonRow,
                {
                  gap: theme.space[4],
                  padding: theme.space[4],
                  borderRadius: theme.radii.trackRow,
                  backgroundColor: theme.colors.surfaceContainerLow,
                },
              ]}
            >
              <Skeleton
                width={48}
                height={48}
                radius={theme.radii.cardCover}
              />
              <View style={[styles.skeletonCopy, { gap: theme.space[3] }]}>
                <Skeleton width="70%" height={16} />
                <Skeleton width="45%" height={12} />
              </View>
            </View>
          ))}
        </View>
      ) : showError ? (
        <GlassSurface style={{ padding: spacing[5] }}>
          <ErrorState
            testID="search.error"
            title="Search failed"
            message="Could not load results. Check your connection and try again."
            onRetry={() => {
              void search.refetch();
            }}
          />
        </GlassSurface>
      ) : showEmpty ? (
        <GlassSurface style={{ padding: spacing[5] }}>
          <EmptyState
            testID="search.empty"
            icon="search"
            title={`No songs found for "${trimmed}"`}
            message="Try a different spelling or another search."
          />
        </GlassSurface>
      ) : (
        <View testID="search.results" style={{ gap: spacing[2] }}>
          <AppText variant="titleMedium" accessibilityRole="header">
            Songs
          </AppText>
          {results.map((track) => (
            <TrackRow
              key={track.videoId}
              testID={`search.track.${track.videoId}`}
              title={track.title}
              artist={track.artist}
              subtitle={track.album}
              artworkUrl={track.artworkUrl}
              durationSeconds={track.durationSeconds}
            />
          ))}
        </View>
      )}
    </TabScaffold>
  );
}

const styles = StyleSheet.create({
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skeletonCopy: {
    flex: 1,
  },
});
