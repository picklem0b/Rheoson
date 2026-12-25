/** Liked Songs screen backed by the local SQLite liked playlist. */
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ScreenScaffold } from '@/components/layout/ScreenScaffold';
import { TrackRow } from '@/components/media/TrackRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { Skeleton } from '@/components/ui/Skeleton';
import { AddToPlaylistSheet } from '@/features/playlists/AddToPlaylistSheet';
import { TrackMenuSheet } from '@/features/player/TrackMenuSheet';
import { useLikedSongs } from '@/hooks/library/useLikedSongs';
import {
  queueTrackId,
  trackDurationSeconds,
} from '@/lib/track/track.generated';
import { usePlayerStore } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { spacing } from '@/theme/tokens/spacing.tokens';
import type { GeneratedTrack } from '@/types/library/library.types';

const SKELETON_ROWS = [0, 1, 2, 3];

export function LikedSongsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const liked = useLikedSongs();
  const playQueue = usePlayerStore((state) => state.playQueue);
  const [menuTrack, setMenuTrack] = useState<GeneratedTrack | null>(null);
  const [playlistTarget, setPlaylistTarget] = useState<GeneratedTrack | null>(
    null,
  );
  const tracks = liked.data ?? [];
  const countLabel = `${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}`;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <>
      <ScreenScaffold
        testID="liked.screen"
        title="Liked Songs"
        subtitle={liked.isSuccess ? countLabel : undefined}
        onBack={handleBack}
        refreshing={liked.isRefetching && !liked.isPending}
        onRefresh={() => {
          void liked.refetch();
        }}
      >
        {liked.isPending ? (
          <View testID="liked.loading" style={{ gap: spacing[2] }}>
            {SKELETON_ROWS.map((row) => (
              <View
                key={row}
                style={[
                  styles.skeletonRow,
                  {
                    gap: spacing[4],
                    padding: spacing[4],
                    borderRadius: theme.radii.trackRow,
                    backgroundColor: theme.colors.surfaceContainerLow,
                  },
                ]}
              >
                <Skeleton width={48} height={48} radius={theme.radii.cardCover} />
                <View style={{ flex: 1, gap: spacing[3] }}>
                  <Skeleton width="70%" height={16} />
                  <Skeleton width="45%" height={12} />
                </View>
              </View>
            ))}
          </View>
        ) : liked.isError ? (
          <GlassSurface style={{ padding: spacing[5] }}>
            <ErrorState
              testID="liked.error"
              title="Couldn't load Liked Songs"
              message="Check your storage and try again."
              onRetry={() => {
                void liked.refetch();
              }}
            />
          </GlassSurface>
        ) : tracks.length === 0 ? (
          <GlassSurface style={{ padding: spacing[5] }}>
            <EmptyState
              testID="liked.empty"
              icon="heart"
              title="No liked songs yet"
              message="Tap the heart on a song to save it here."
            />
          </GlassSurface>
        ) : (
          <View testID="liked.list" style={{ gap: spacing[2] }}>
            {tracks.map((track, index) => (
              <TrackRow
                key={`${queueTrackId(track)}:${index}`}
                testID={`liked.track.${index}`}
                title={track.name}
                artist={track.artist}
                subtitle={track.album}
                artworkUrl={track.artworkUrl}
                durationSeconds={trackDurationSeconds(track)}
                onPress={() => playQueue(tracks, index)}
                onMenu={() => setMenuTrack(track)}
                menuAccessibilityLabel={`More options for ${track.name}`}
              />
            ))}
          </View>
        )}
      </ScreenScaffold>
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
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
