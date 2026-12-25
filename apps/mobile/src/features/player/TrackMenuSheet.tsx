/**
 * Shared track options sheet: artwork header, playlist/queue quick actions,
 * like, sleep timer, share, copy, and optional remove-from-queue.
 */
import * as Clipboard from 'expo-clipboard';
import { Share, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Artwork } from '@/components/media/Artwork';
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
import type { ThemeColors } from '@/theme/tokens/colors.tokens';
import type { GeneratedTrack } from '@/types/library/library.types';

export interface TrackMenuSheetProps {
  track: GeneratedTrack;
  onClose: () => void;
  onAddToPlaylist: (track: GeneratedTrack) => void;
  visible?: boolean;
  showPlayAction?: boolean;
  onOpenSleepTimer?: () => void;
  onRemoveFromQueue?: () => void;
}

interface QuickActionProps {
  testID: string;
  label: string;
  icon: IconName;
  onPress: () => void;
}

function QuickAction({ testID, label, icon, onPress }: QuickActionProps) {
  const theme = useTheme();
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={label}
      onPress={onPress}
      haptic="selection"
      scaleTo={0.98}
      style={[
        styles.quickCard,
        {
          gap: spacing[2],
          paddingVertical: spacing[3],
          paddingHorizontal: spacing[2],
          borderRadius: theme.radii.trackRow,
          backgroundColor: theme.colors.surfaceContainerLow,
        },
      ]}
    >
      <Icon name={icon} size={22} color="onSurface" />
      <AppText variant="labelMedium" align="center" numberOfLines={2}>
        {label}
      </AppText>
    </PressableScale>
  );
}

interface ActionItem {
  key: string;
  testID: string;
  label: string;
  icon: IconName;
  onPress: () => void;
  danger?: boolean;
}

interface ActionGridProps {
  actions: ActionItem[];
  columns: number;
}

function menuRadii(
  position: 'top' | 'middle' | 'bottom' | 'single',
  side: 'full' | 'left' | 'right',
): object {
  const outer = 18;
  const inner = 6;
  const topOuter = position === 'top' || position === 'single';
  const bottomOuter = position === 'bottom' || position === 'single';
  if (side === 'full') {
    return {
      borderTopLeftRadius: topOuter ? outer : inner,
      borderTopRightRadius: topOuter ? outer : inner,
      borderBottomLeftRadius: bottomOuter ? outer : inner,
      borderBottomRightRadius: bottomOuter ? outer : inner,
    };
  }
  if (side === 'left') {
    return {
      borderTopLeftRadius: topOuter ? outer : inner,
      borderBottomLeftRadius: bottomOuter ? outer : inner,
      borderTopRightRadius: inner,
      borderBottomRightRadius: inner,
    };
  }
  return {
    borderTopRightRadius: topOuter ? outer : inner,
    borderBottomRightRadius: bottomOuter ? outer : inner,
    borderTopLeftRadius: inner,
    borderBottomLeftRadius: inner,
  };
}

function ActionGrid({ actions, columns }: ActionGridProps) {
  const theme = useTheme();
  const rows: ActionItem[][] = [];
  for (let index = 0; index < actions.length; index += columns) {
    rows.push(actions.slice(index, index + columns));
  }
  return (
    <View style={{ gap: spacing[1] }}>
      {rows.map((row, rowIndex) => {
        const position =
          rows.length === 1
            ? 'single'
            : rowIndex === 0
              ? 'top'
              : rowIndex === rows.length - 1
                ? 'bottom'
                : 'middle';
        return (
          <View
            key={row.map((item) => item.key).join(':')}
            style={[styles.gridRow, { gap: spacing[1] }]}
          >
            {row.map((item, columnIndex) => {
              const side =
                row.length === 1
                  ? 'full'
                  : columnIndex === 0
                    ? 'left'
                    : 'right';
              const contentColor: keyof ThemeColors = item.danger
                ? 'error'
                : 'onSurface';
              return (
                <PressableScale
                  key={item.key}
                  testID={item.testID}
                  accessibilityLabel={item.label}
                  onPress={item.onPress}
                  haptic="selection"
                  scaleTo={0.98}
                  style={[
                    styles.actionRow,
                    menuRadii(position, side),
                    {
                      flex: 1,
                      gap: spacing[3],
                      paddingHorizontal: spacing[3],
                      paddingVertical: spacing[3],
                      backgroundColor: theme.colors.surfaceContainerLow,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconBadge,
                      {
                        backgroundColor: theme.colors.surfaceContainerHighest,
                        borderRadius: theme.radii.small,
                      },
                    ]}
                  >
                    <Icon name={item.icon} size={19} color={contentColor} />
                  </View>
                  <AppText
                    variant="bodyMedium"
                    color={contentColor}
                    numberOfLines={2}
                    style={styles.actionLabel}
                  >
                    {item.label}
                  </AppText>
                </PressableScale>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

export function TrackMenuSheet({
  track,
  onClose,
  onAddToPlaylist,
  visible = true,
  showPlayAction = true,
  onOpenSleepTimer,
  onRemoveFromQueue,
}: TrackMenuSheetProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const likedSongs = useLikedSongs();
  const setLiked = useSetTrackLiked();
  const playQueue = usePlayerStore((state) => state.playQueue);
  const playNext = usePlayerStore((state) => state.playNext);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const sleepTimerMinutes = usePlayerStore(
    (state) => state.sleepTimerMinutes,
  );
  const liked = (likedSongs.data ?? []).some((item) => sameSongAs(item, track));
  const columns = width < 340 ? 1 : 2;

  const shareTrack = () => {
    const link = track.url?.trim();
    const message = link
      ? `${track.name} \u2014 ${track.artist}\n${link}`
      : `${track.name} \u2014 ${track.artist}`;
    void Share.share({ message }).catch(() => undefined);
  };

  const copyTrack = () => {
    void Clipboard.setStringAsync(
      `${track.name} \u2014 ${track.artist}`,
    ).catch(() => undefined);
  };

  const actions: ActionItem[] = [];
  if (showPlayAction) {
    actions.push({
      key: 'playNow',
      testID: 'trackMenu.playNow',
      label: 'Play now',
      icon: 'play',
      onPress: () => {
        playQueue([track], 0);
        onClose();
      },
    });
  }
  actions.push({
    key: 'like',
    testID: 'trackMenu.like',
    label: liked ? 'Unlike' : 'Like',
    icon: liked ? 'heartFilled' : 'heart',
    onPress: () => {
      setLiked.mutate({ track, liked: !liked });
      onClose();
    },
  });
  if (onOpenSleepTimer) {
    actions.push({
      key: 'sleepTimer',
      testID: 'trackMenu.sleepTimer',
      label:
        sleepTimerMinutes === null
          ? 'Sleep timer'
          : `Sleep timer \u00b7 ${sleepTimerMinutes} min`,
      icon: 'timer',
      onPress: () => {
        onOpenSleepTimer();
        onClose();
      },
    });
  }
  actions.push({
    key: 'share',
    testID: 'trackMenu.share',
    label: 'Share',
    icon: 'share',
    onPress: () => {
      shareTrack();
      onClose();
    },
  });
  actions.push({
    key: 'copy',
    testID: 'trackMenu.copy',
    label: 'Copy song',
    icon: 'copy',
    onPress: () => {
      copyTrack();
      onClose();
    },
  });
  if (onRemoveFromQueue) {
    actions.push({
      key: 'removeFromQueue',
      testID: 'trackMenu.removeFromQueue',
      label: 'Remove from Queue',
      icon: 'delete',
      danger: true,
      onPress: () => {
        onRemoveFromQueue();
        onClose();
      },
    });
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Track options"
      testID="trackMenu.sheet"
    >
      <View style={[styles.header, { gap: spacing[4] }]}>
        <Artwork
          testID="trackMenu.artwork"
          uri={track.artworkUrl}
          size={56}
          radius={theme.radii.artwork}
          fallbackIcon="music"
          fallbackIconSize={22}
        />
        <View style={[styles.headerCopy, { gap: spacing[1] }]}>
          <AppText variant="titleMedium" numberOfLines={2}>
            {track.name}
          </AppText>
          <AppText variant="bodySmall" color="onSurfaceVariant" numberOfLines={2}>
            {track.artist}
          </AppText>
        </View>
      </View>

      {track.album ? (
        <View
          testID="trackMenu.album"
          style={[
            styles.albumChip,
            {
              alignSelf: 'flex-start',
              gap: spacing[2],
              paddingHorizontal: spacing[3],
              paddingVertical: spacing[2],
              borderRadius: theme.radii.pill,
              backgroundColor: theme.colors.surfaceContainerLow,
            },
          ]}
        >
          <Icon name="album" size={16} color="onSurfaceVariant" />
          <AppText
            variant="labelMedium"
            color="onSurfaceVariant"
            numberOfLines={1}
          >
            {track.album}
          </AppText>
        </View>
      ) : null}

      <View style={[styles.quickRow, { gap: spacing[3] }]}>
        <QuickAction
          testID="trackMenu.playNext"
          label="Play next"
          icon="queuePlayNext"
          onPress={() => {
            playNext(track);
            onClose();
          }}
        />
        <QuickAction
          testID="trackMenu.addToQueue"
          label="Add to queue"
          icon="queue"
          onPress={() => {
            addToQueue(track);
            onClose();
          }}
        />
        <QuickAction
          testID="trackMenu.addToPlaylist"
          label="Add to playlist"
          icon="playlistAdd"
          onPress={() => {
            onAddToPlaylist(track);
            onClose();
          }}
        />
      </View>

      <ActionGrid actions={actions} columns={columns} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerCopy: {
    flex: 1,
  },
  albumChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  quickCard: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  actionRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    flex: 1,
  },
});
