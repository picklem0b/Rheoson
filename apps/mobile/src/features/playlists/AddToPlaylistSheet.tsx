/** Sheet for adding a track to a saved playlist or creating a new one. */
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Artwork } from '@/components/media/Artwork';
import { AppText } from '@/components/ui/AppText';
import { ErrorState } from '@/components/ui/ErrorState';
import { PillButton } from '@/components/ui/PillButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useAddTrackToPlaylist,
  useCreatePlaylist,
  useSavedPlaylists,
} from '@/hooks/library/usePlaylists';
import { useTheme } from '@/theme/provider/useTheme';
import { spacing } from '@/theme/tokens/spacing.tokens';
import type {
  GeneratedTrack,
  SavedPlaylist,
} from '@/types/library/library.types';

export interface AddToPlaylistSheetProps {
  track: GeneratedTrack;
  onClose: () => void;
  visible?: boolean;
}

const SKELETON_ROWS = [0, 1, 2];

export function AddToPlaylistSheet({
  track,
  onClose,
  visible = true,
}: AddToPlaylistSheetProps) {
  const theme = useTheme();
  const playlistsQuery = useSavedPlaylists();
  const addTrack = useAddTrackToPlaylist();
  const createPlaylist = useCreatePlaylist();
  const [name, setName] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const playlists = playlistsQuery.data ?? [];
  const busy = addTrack.isPending || createPlaylist.isPending;

  const addTo = async (playlist: SavedPlaylist) => {
    try {
      const result = await addTrack.mutateAsync({
        playlistId: playlist.id,
        track,
      });
      setStatus(
        result.added
          ? `Added to ${result.playlistTitle}`
          : `Already in ${result.playlistTitle}`,
      );
    } catch {
      setStatus('Could not add to playlist. Try again.');
    }
  };

  const createAndAdd = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      return;
    }
    try {
      const created = await createPlaylist.mutateAsync(cleanName);
      const result = await addTrack.mutateAsync({
        playlistId: created.id,
        track,
      });
      setName('');
      setStatus(
        result.added
          ? `Added to ${result.playlistTitle}`
          : `Already in ${result.playlistTitle}`,
      );
    } catch {
      setStatus('Could not create the playlist. Try again.');
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Add to playlist"
      testID="addToPlaylist.sheet"
    >
      <View style={{ gap: spacing[1] }}>
        <AppText variant="titleMedium" numberOfLines={1}>
          {track.name}
        </AppText>
        <AppText variant="bodySmall" color="onSurfaceVariant" numberOfLines={1}>
          {track.artist}
        </AppText>
      </View>

      {playlistsQuery.isPending ? (
        <View testID="addToPlaylist.loading" style={{ gap: spacing[2] }}>
          {SKELETON_ROWS.map((row) => (
            <View key={row} style={[styles.skeletonRow, { gap: spacing[4] }]}>
              <Skeleton width={40} height={40} radius={theme.radii.cardCover} />
              <View style={{ flex: 1, gap: spacing[2] }}>
                <Skeleton width="60%" height={14} />
                <Skeleton width="35%" height={10} />
              </View>
            </View>
          ))}
        </View>
      ) : playlistsQuery.isError ? (
        <ErrorState
          testID="addToPlaylist.error"
          title="Couldn't load playlists"
          message="Check your storage and try again."
          onRetry={() => {
            void playlistsQuery.refetch();
          }}
        />
      ) : playlists.length === 0 ? (
        <View testID="addToPlaylist.empty" style={{ paddingVertical: spacing[3] }}>
          <AppText variant="bodyMedium" color="onSurfaceVariant">
            No playlists yet. Create one below.
          </AppText>
        </View>
      ) : (
        <View style={{ gap: spacing[2] }}>
          {playlists.map((playlist) => {
            const count = playlist.tracks.length;
            return (
              <PressableScale
                key={playlist.id}
                testID={`addToPlaylist.item.${playlist.id}`}
                accessibilityLabel={`Add to ${playlist.title}`}
                onPress={() => {
                  void addTo(playlist);
                }}
                disabled={busy}
                haptic="selection"
                style={[
                  styles.playlistRow,
                  {
                    gap: spacing[4],
                    padding: spacing[3],
                    borderRadius: theme.radii.medium,
                    backgroundColor: theme.colors.surfaceContainerLow,
                  },
                ]}
              >
                <Artwork
                  uri={playlist.customCoverUri ?? playlist.tracks[0]?.artworkUrl ?? null}
                  size={40}
                  fallbackIcon="queue"
                  fallbackIconSize={18}
                />
                <View style={{ flex: 1, gap: spacing[1] }}>
                  <AppText variant="titleSmall" numberOfLines={1}>
                    {playlist.title}
                  </AppText>
                  <AppText
                    variant="bodySmall"
                    color="onSurfaceVariant"
                    numberOfLines={1}
                  >
                    {`${count} ${count === 1 ? 'song' : 'songs'}`}
                  </AppText>
                </View>
              </PressableScale>
            );
          })}
        </View>
      )}

      <View style={{ gap: spacing[3], marginTop: spacing[3] }}>
        <AppText variant="titleSmall" color="onSurfaceVariant">
          New playlist
        </AppText>
        <View style={[styles.createRow, { gap: spacing[3] }]}>
          <TextInput
            testID="addToPlaylist.name"
            accessibilityLabel="New playlist name"
            value={name}
            onChangeText={setName}
            placeholder="Playlist name"
            placeholderTextColor={theme.colors.onSurfaceVariant}
            maxFontSizeMultiplier={theme.typography.maxFontScale}
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.surfaceContainerLow,
                borderColor: theme.colors.outlineVariant,
                color: theme.colors.onSurface,
                borderRadius: theme.radii.medium,
                paddingHorizontal: spacing[4],
              },
            ]}
          />
          <PillButton
            testID="addToPlaylist.create"
            label="Create"
            variant="tonal"
            disabled={busy || name.trim().length === 0}
            onPress={() => {
              void createAndAdd();
            }}
          />
        </View>
      </View>

      {status ? (
        <AppText
          testID="addToPlaylist.status"
          variant="bodySmall"
          color="primary"
          accessibilityLiveRegion="polite"
        >
          {status}
        </AppText>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  playlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  createRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
  },
});
