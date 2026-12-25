/**
 * Search tab with live suggestions, recent searches, explore chips, and
 * tabbed YouTube Music results (tracks, artists, albums, playlists).
 * Top result cards match Android's featured hero card.
 */
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { TabScaffold } from '@/components/layout/TabScaffold';
import { TrackRow } from '@/components/media/TrackRow';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { SearchField } from '@/components/ui/SearchField';
import { Skeleton } from '@/components/ui/Skeleton';
import type { IconName } from '@/components/ui/icon.map';
import { SearchEntityRow } from '@/features/search/components/SearchEntityRow';
import { SearchIdlePanel } from '@/features/search/components/SearchIdlePanel';
import { SearchSuggestionsPanel } from '@/features/search/components/SearchSuggestionsPanel';
import { SearchTopResultCard } from '@/features/search/components/SearchTopResultCard';
import { recentSearchesStore } from '@/features/search/search.history';
import { AddToPlaylistSheet } from '@/features/playlists/AddToPlaylistSheet';
import { TrackMenuSheet } from '@/features/player/TrackMenuSheet';
import {
  useSearchAlbums,
  useSearchArtists,
  useSearchPlaylists,
} from '@/hooks/search/useSearchEntities';
import { useSearchSuggestions } from '@/hooks/search/useSearchSuggestions';
import { useSearchTracks } from '@/hooks/search/useSearchTracks';
import { generatedTrackFromSearch } from '@/lib/track/track.generated';
import { usePlayerStore } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { spacing } from '@/theme/tokens/spacing.tokens';
import type { GeneratedTrack } from '@/types/library/library.types';
import type {
  YouTubeMusicEntity,
  YouTubeMusicTrack,
  YouTubePlaylistSummary,
} from '@/types/music/music.types';

const SEARCH_SKELETON_ROWS = [0, 1, 2, 3];

export type SearchTab = 'tracks' | 'artists' | 'albums' | 'playlists';

const SEARCH_TABS: readonly { value: SearchTab; label: string }[] = [
  { value: 'tracks', label: 'Tracks' },
  { value: 'artists', label: 'Artists' },
  { value: 'albums', label: 'Albums' },
  { value: 'playlists', label: 'Playlists' },
];

type SearchDisplayItem =
  | { type: 'track'; track: YouTubeMusicTrack }
  | { type: 'artist'; entity: YouTubeMusicEntity }
  | { type: 'album'; entity: YouTubeMusicEntity }
  | { type: 'playlist'; playlist: YouTubePlaylistSummary };

interface TopResultInfo {
  label: string;
  title: string;
  subtitle: string;
  artworkUrl: string | null;
  fallbackIcon: IconName;
  roundArtwork: boolean;
}

function playlistSubtitle(playlist: YouTubePlaylistSummary): string {
  return (
    [playlist.author?.trim(), playlist.trackCountText?.trim()]
      .filter(Boolean)
      .join(' \u2022 ') || 'YouTube Music playlist'
  );
}

function topResultInfo(item: SearchDisplayItem): TopResultInfo {
  switch (item.type) {
    case 'track':
      return {
        label: 'Top song',
        title: item.track.title,
        subtitle: item.track.artist,
        artworkUrl: item.track.artworkUrl ?? null,
        fallbackIcon: 'music',
        roundArtwork: false,
      };
    case 'artist':
      return {
        label: 'Top artist',
        title: item.entity.name,
        subtitle: item.entity.subtitle?.trim() || 'Artist',
        artworkUrl: item.entity.artworkUrl ?? null,
        fallbackIcon: 'artist',
        roundArtwork: true,
      };
    case 'album':
      return {
        label: 'Top album',
        title: item.entity.name,
        subtitle: item.entity.subtitle?.trim() || item.entity.artist?.trim() || 'Album',
        artworkUrl: item.entity.artworkUrl ?? null,
        fallbackIcon: 'album',
        roundArtwork: false,
      };
    case 'playlist':
      return {
        label: 'Top playlist',
        title: item.playlist.title,
        subtitle: playlistSubtitle(item.playlist),
        artworkUrl: item.playlist.artworkUrl ?? null,
        fallbackIcon: 'queue',
        roundArtwork: false,
      };
  }
}

function resultKey(item: SearchDisplayItem, index: number): string {
  switch (item.type) {
    case 'track':
      return `track:${item.track.videoId || index}`;
    case 'artist':
      return `artist:${item.entity.browseId || index}`;
    case 'album':
      return `album:${item.entity.browseId || index}`;
    case 'playlist':
      return `playlist:${item.playlist.id || index}`;
  }
}

interface ResultItemHandlers {
  onPlayTrack: (queueIndex: number) => void;
  onMenuTrack: (track: GeneratedTrack) => void;
}

function renderResultItem(
  item: SearchDisplayItem,
  index: number,
  handlers: ResultItemHandlers,
) {
  switch (item.type) {
    case 'track':
      return (
        <TrackRow
          key={resultKey(item, index)}
          testID={`search.track.${item.track.videoId}`}
          title={item.track.title}
          artist={item.track.artist}
          subtitle={item.track.album}
          artworkUrl={item.track.artworkUrl}
          durationSeconds={item.track.durationSeconds}
          onPress={() => handlers.onPlayTrack(index + 1)}
          onMenu={() =>
            handlers.onMenuTrack(generatedTrackFromSearch(item.track))
          }
          menuAccessibilityLabel={`More options for ${item.track.title}`}
        />
      );
    case 'artist':
      return (
        <SearchEntityRow
          key={resultKey(item, index)}
          testID={`search.artist.${item.entity.browseId}`}
          kind="artist"
          title={item.entity.name}
          subtitle={item.entity.subtitle?.trim() || 'Artist'}
          artworkUrl={item.entity.artworkUrl}
        />
      );
    case 'album':
      return (
        <SearchEntityRow
          key={resultKey(item, index)}
          testID={`search.album.${item.entity.browseId}`}
          kind="album"
          title={item.entity.name}
          subtitle={
            item.entity.subtitle?.trim() ||
            item.entity.artist?.trim() ||
            'Album'
          }
          artworkUrl={item.entity.artworkUrl}
        />
      );
    case 'playlist':
      return (
        <SearchEntityRow
          key={resultKey(item, index)}
          testID={`search.playlist.${item.playlist.id}`}
          kind="playlist"
          title={item.playlist.title}
          subtitle={playlistSubtitle(item.playlist)}
          artworkUrl={item.playlist.artworkUrl}
        />
      );
  }
}

export function SearchScreen() {
  const theme = useTheme();
  const playQueue = usePlayerStore((state) => state.playQueue);
  const [query, setQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState<SearchTab>('tracks');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [menuTrack, setMenuTrack] = useState<GeneratedTrack | null>(null);
  const [playlistTarget, setPlaylistTarget] = useState<GeneratedTrack | null>(
    null,
  );
  const trimmed = query.trim();
  const showSuggestions = trimmed.length > 0 && suggestionsOpen;
  const resultsActive =
    trimmed.length > 0 && !showSuggestions;

  const tracksQuery = useSearchTracks(trimmed, {
    enabled: resultsActive && selectedTab === 'tracks',
  });
  const artistsQuery = useSearchArtists(trimmed, {
    enabled: resultsActive && selectedTab === 'artists',
  });
  const albumsQuery = useSearchAlbums(trimmed, {
    enabled: resultsActive && selectedTab === 'albums',
  });
  const playlistsQuery = useSearchPlaylists(trimmed, {
    enabled: resultsActive && selectedTab === 'playlists',
  });
  const suggestionsQuery = useSearchSuggestions(trimmed, {
    enabled: showSuggestions,
  });

  useEffect(() => {
    let mounted = true;
    void recentSearchesStore.load().then((items) => {
      if (mounted) {
        setRecent(items);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const items: SearchDisplayItem[] =
    selectedTab === 'tracks'
      ? (tracksQuery.data ?? []).map((track) => ({ type: 'track', track }))
      : selectedTab === 'artists'
        ? (artistsQuery.data ?? []).map((entity) => ({ type: 'artist', entity }))
        : selectedTab === 'albums'
          ? (albumsQuery.data ?? []).map((entity) => ({ type: 'album', entity }))
          : (playlistsQuery.data ?? []).map((playlist) => ({
              type: 'playlist',
              playlist,
            }));

  const activeIsPending =
    selectedTab === 'tracks'
      ? tracksQuery.isPending
      : selectedTab === 'artists'
        ? artistsQuery.isPending
        : selectedTab === 'albums'
          ? albumsQuery.isPending
          : playlistsQuery.isPending;
  const activeIsError =
    selectedTab === 'tracks'
      ? tracksQuery.isError
      : selectedTab === 'artists'
        ? artistsQuery.isError
        : selectedTab === 'albums'
          ? albumsQuery.isError
          : playlistsQuery.isError;

  const refetchActive = () => {
    if (selectedTab === 'tracks') {
      void tracksQuery.refetch();
    } else if (selectedTab === 'artists') {
      void artistsQuery.refetch();
    } else if (selectedTab === 'albums') {
      void albumsQuery.refetch();
    } else {
      void playlistsQuery.refetch();
    }
  };

  const executeSearch = (value: string) => {
    const next = value.trim().replace(/\s+/g, ' ');
    if (!next) {
      return;
    }
    setQuery(next);
    setSuggestionsOpen(false);
    void recentSearchesStore.add(next).then(setRecent);
  };

  const handleChangeText = (value: string) => {
    setQuery(value);
    setSuggestionsOpen(value.trim().length > 0);
  };

  const removeRecent = (value: string) => {
    setRecent((previous) => previous.filter((item) => item !== value));
    void recentSearchesStore.remove(value).then(setRecent);
  };

  const clearRecent = () => {
    setRecent([]);
    void recentSearchesStore.clear();
  };

  const showLoading = resultsActive && activeIsPending;
  const showError = resultsActive && activeIsError;
  const showEmpty =
    resultsActive && !showLoading && !showError && items.length === 0;
  const topItem = items[0];
  const otherItems = items.slice(1);
  const emptyLabel = selectedTab === 'tracks' ? 'songs' : selectedTab;
  const trackQueue = (tracksQuery.data ?? []).map(generatedTrackFromSearch);
  const playTrackAt = (queueIndex: number) => {
    if (trackQueue.length === 0) {
      return;
    }
    playQueue(trackQueue, queueIndex);
  };

  return (
    <>
    <TabScaffold
      title="Search"
      subtitle="Songs, artists, albums, and playlists."
      testID="search.screen"
    >
      <SearchField
        value={query}
        onChangeText={handleChangeText}
        onSubmit={executeSearch}
        accessibilityLabel="Search music"
      />

      {trimmed.length === 0 ? (
        <SearchIdlePanel
          recent={recent}
          onSelect={executeSearch}
          onRemoveRecent={removeRecent}
          onClearRecent={clearRecent}
        />
      ) : showSuggestions ? (
        <SearchSuggestionsPanel
          query={trimmed}
          suggestions={suggestionsQuery.data ?? []}
          recent={recent}
          onSelect={executeSearch}
        />
      ) : (
        <View style={{ gap: spacing[4] }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.tabs, { gap: spacing[3] }]}
          >
            {SEARCH_TABS.map((tab) => (
              <Chip
                key={tab.value}
                testID={`search.tab.${tab.value}`}
                label={tab.label}
                selected={selectedTab === tab.value}
                onPress={() => setSelectedTab(tab.value)}
              />
            ))}
          </ScrollView>

          {showLoading ? (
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
                onRetry={refetchActive}
              />
            </GlassSurface>
          ) : showEmpty ? (
            <GlassSurface style={{ padding: spacing[5] }}>
              <EmptyState
                testID="search.empty"
                icon="search"
                title={`No ${emptyLabel} found for "${trimmed}"`}
                message="Try a different spelling or another search."
              />
            </GlassSurface>
          ) : topItem ? (
            <View testID="search.results" style={{ gap: spacing[3] }}>
              <SearchTopResultCard
                testID="search.topResult"
                {...topResultInfo(topItem)}
                onPress={
                  topItem.type === 'track'
                    ? () => playTrackAt(0)
                    : undefined
                }
              />
              {otherItems.length > 0 ? (
                <View style={{ gap: spacing[2] }}>
                  <AppText variant="titleMedium" accessibilityRole="header">
                    Results
                  </AppText>
                  {otherItems.map((item, index) =>
                    renderResultItem(item, index, {
                      onPlayTrack: playTrackAt,
                      onMenuTrack: setMenuTrack,
                    }),
                  )}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      )}
    </TabScaffold>
      {menuTrack ? (
        <TrackMenuSheet
          track={menuTrack}
          onClose={() => setMenuTrack(null)}
          onAddToPlaylist={(track) => {
            setMenuTrack(null);
            setPlaylistTarget(track);
          }}
        />
      ) : null}
      {playlistTarget ? (
        <AddToPlaylistSheet
          track={playlistTarget}
          onClose={() => setPlaylistTarget(null)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  tabs: {
    alignItems: 'center',
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skeletonCopy: {
    flex: 1,
  },
});
