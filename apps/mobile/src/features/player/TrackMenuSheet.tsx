/** Shared track options sheet: play, queue actions, like toggle, add to playlist. */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import type { IconName } from '@/components/ui/icon.map';
import { useLikedSongs } from '@/hooks/library/useLikedSongs';
import { useSetTrackLiked } from '@/hooks/library/useSetTrackLiked';
import { sameSongAs } from '@/lib/track/track.identity';
import { usePlayerStore } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { spacing } from '@/theme/tokens/spacing.tokens';
import type { GeneratedTrack } from '@/types/library/library.types';

export interface TrackMenuSheetProps {
  track: GeneratedTrack;
  onClose: () => void;
  onAddToPlaylist: (track: GeneratedTrack) => void;
  visible?: boolean;
}

interface MenuRowProps {
  label: string;
  icon: IconName;
  onPress: () => void;
  testID: string;
}

function MenuRow({ label, icon, onPress, testID }: MenuRowProps) {
  const theme = useTheme();
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={label}
      onPress={onPress}
      haptic="selection"
      style={[
        styles.row,
        {
          gap: spacing[4],
          paddingHorizontal: spacing[4],
          paddingVertical: spacing[3],
          borderRadius: theme.radii.medium,
          backgroundColor: theme.colors.surfaceContainerLow,
        },
      ]}
    >
      <Icon name={icon} size={22} color="onSurface" />
      <AppText variant="bodyLarge" numberOfLines={1}>
        {label}
      </AppText>
    </PressableScale>
  );
}

export function TrackMenuSheet({
  track,
  onClose,
  onAddToPlaylist,
  visible = true,
}: TrackMenuSheetProps) {
  const likedSongs = useLikedSongs();
  const setLiked = useSetTrackLiked();
  const playQueue = usePlayerStore((state) => state.playQueue);
  const playNext = usePlayerStore((state) => state.playNext);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const liked = (likedSongs.data ?? []).some((item) => sameSongAs(item, track));

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Track options"
      testID="trackMenu.sheet"
    >
      <View style={{ gap: spacing[1] }}>
        <AppText variant="titleMedium" numberOfLines={1}>
          {track.name}
        </AppText>
        <AppText variant="bodySmall" color="onSurfaceVariant" numberOfLines={1}>
          {track.artist}
        </AppText>
      </View>
      <View style={{ gap: spacing[2], marginTop: spacing[3] }}>
        <MenuRow
          testID="trackMenu.playNow"
          label="Play now"
          icon="play"
          onPress={() => {
            playQueue([track], 0);
            onClose();
          }}
        />
        <MenuRow
          testID="trackMenu.playNext"
          label="Play next"
          icon="next"
          onPress={() => {
            playNext(track);
            onClose();
          }}
        />
        <MenuRow
          testID="trackMenu.addToQueue"
          label="Add to queue"
          icon="queue"
          onPress={() => {
            addToQueue(track);
            onClose();
          }}
        />
        <MenuRow
          testID="trackMenu.like"
          label={liked ? 'Unlike' : 'Like'}
          icon={liked ? 'heartFilled' : 'heart'}
          onPress={() => {
            setLiked.mutate({ track, liked: !liked });
            onClose();
          }}
        />
        <MenuRow
          testID="trackMenu.addToPlaylist"
          label="Add to playlist"
          icon="playlistAdd"
          onPress={() => {
            onAddToPlaylist(track);
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
