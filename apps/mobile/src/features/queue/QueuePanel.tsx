/**
 * Embedded full-player queue tab: grouped rows with artwork and numbers,
 * swipe left to remove (with Undo), swipe right to add to a playlist,
 * drag handle reorder, row menu, lock, clear-upcoming, and save-as-playlist.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Animated,
  PanResponder,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Artwork } from '@/components/media/Artwork';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Toast } from '@/components/ui/Toast';
import { AddToPlaylistSheet } from '@/features/playlists/AddToPlaylistSheet';
import { TrackMenuSheet } from '@/features/player/TrackMenuSheet';
import {
  clampQueueSwipeOffset,
  queueDropIndex,
  queueSwipeDirection,
  QUEUE_ROW_STRIDE,
  resolveQueueSwipe,
} from '@/features/queue/queue.gesture';
import { SaveQueueSheet } from '@/features/queue/SaveQueueSheet';
import { queueTrackId } from '@/lib/track/track.generated';
import { usePlayerStore } from '@/stores/player/player.store';
import type { GeneratedTrack } from '@/types/library/library.types';
import { useTheme } from '@/theme/provider/useTheme';
import { spacing } from '@/theme/tokens/spacing.tokens';

const OUTER_RADIUS = 18;
const INNER_RADIUS = 6;

interface Notice {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

function groupRadii(index: number, count: number) {
  if (count <= 1) {
    return {
      borderTopLeftRadius: OUTER_RADIUS,
      borderTopRightRadius: OUTER_RADIUS,
      borderBottomLeftRadius: OUTER_RADIUS,
      borderBottomRightRadius: OUTER_RADIUS,
    };
  }
  const isFirst = index === 0;
  const isLast = index === count - 1;
  return {
    borderTopLeftRadius: isFirst ? OUTER_RADIUS : INNER_RADIUS,
    borderTopRightRadius: isFirst ? OUTER_RADIUS : INNER_RADIUS,
    borderBottomLeftRadius: isLast ? OUTER_RADIUS : INNER_RADIUS,
    borderBottomRightRadius: isLast ? OUTER_RADIUS : INNER_RADIUS,
  };
}

interface QueueRowProps {
  track: GeneratedTrack;
  index: number;
  count: number;
  isCurrent: boolean;
  locked: boolean;
  onPlay: (index: number) => void;
  onRemove: (index: number) => void;
  onSwipePlaylist: (track: GeneratedTrack) => void;
  onMenu: (index: number) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
}

function QueueRow({
  track,
  index,
  count,
  isCurrent,
  locked,
  onPlay,
  onRemove,
  onSwipePlaylist,
  onMenu,
  onReorder,
}: QueueRowProps) {
  const theme = useTheme();
  const [translateX] = useState(() => new Animated.Value(0));
  const [dragY] = useState(() => new Animated.Value(0));
  const [swipeDirection, setSwipeDirection] = useState<
    'none' | 'remove' | 'playlist'
  >('none');
  const [dragging, setDragging] = useState(false);
  const radii = groupRadii(index, count);
  const contentColor = isCurrent ? 'onPrimaryContainer' : 'onSurface';

  const resetSwipe = useCallback(() => {
    setSwipeDirection('none');
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  }, [translateX]);

  const moveDirection = (
    _event: GestureResponderEvent,
    gesture: PanResponderGestureState,
  ) => {
    const clamped = clampQueueSwipeOffset(gesture.dx);
    translateX.setValue(clamped);
    const nextDirection = queueSwipeDirection(clamped);
    setSwipeDirection((previous) =>
      previous === nextDirection ? previous : nextDirection,
    );
  };

  const finishSwipe = (
    _event: GestureResponderEvent,
    gesture: PanResponderGestureState,
  ) => {
    const result = resolveQueueSwipe(gesture.dx, locked);
    resetSwipe();
    if (result === 'remove') {
      onRemove(index);
    } else if (result === 'playlist') {
      onSwipePlaylist(track);
    }
  };

  const swipePan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_event, gesture) =>
          !dragging &&
          Math.abs(gesture.dx) > 12 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
        onPanResponderMove: moveDirection,
        onPanResponderRelease: finishSwipe,
        onPanResponderTerminate: resetSwipe,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dragging, index, locked, resetSwipe, track],
  );

  const finishDrag = (
    _event: GestureResponderEvent,
    gesture: PanResponderGestureState,
  ) => {
    const target = queueDropIndex(index, gesture.dy, count, QUEUE_ROW_STRIDE);
    setDragging(false);
    dragY.setValue(0);
    if (target !== index) {
      onReorder(index, target);
    }
  };

  const dragPan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !locked,
        onMoveShouldSetPanResponder: () => !locked,
        onPanResponderGrant: () => setDragging(true),
        onPanResponderMove: (_event, gesture) => {
          dragY.setValue(gesture.dy);
        },
        onPanResponderRelease: finishDrag,
        onPanResponderTerminate: () => {
          setDragging(false);
          dragY.setValue(0);
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dragY, index, count, locked, onReorder],
  );

  const handleReorderAction = (event: AccessibilityActionEvent) => {
    if (locked) {
      return;
    }
    if (event.nativeEvent.actionName === 'increment' && index < count - 1) {
      onReorder(index, index + 1);
    } else if (event.nativeEvent.actionName === 'decrement' && index > 0) {
      onReorder(index, index - 1);
    }
  };

  return (
    <Animated.View
      testID={`queue.row.${index}`}
      style={[
        styles.rowWrap,
        radii,
        {
          zIndex: dragging ? 10 : 0,
          transform: [{ translateY: dragY }],
        },
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          radii,
          {
            backgroundColor:
              swipeDirection === 'remove'
                ? theme.colors.errorContainer
                : swipeDirection === 'playlist'
                  ? theme.colors.primaryContainer
                  : 'transparent',
            alignItems:
              swipeDirection === 'playlist' ? 'flex-start' : 'flex-end',
            justifyContent: 'center',
            paddingHorizontal: spacing[5],
          },
        ]}
      >
        {swipeDirection !== 'none' ? (
          <Icon
            name={
              swipeDirection === 'remove' ? 'delete' : 'playlistAdd'
            }
            size={24}
            color={
              swipeDirection === 'remove'
                ? 'onErrorContainer'
                : 'onPrimaryContainer'
            }
          />
        ) : null}
      </View>
      <Animated.View
        {...swipePan.panHandlers}
        style={[
          styles.row,
          radii,
          {
            gap: spacing[2],
            padding: spacing[2],
            backgroundColor: isCurrent
              ? theme.colors.primaryContainer
              : theme.colors.surfaceContainerLow,
            transform: [{ translateX }],
          },
        ]}
      >
        <View style={styles.numberCol}>
          <View testID={isCurrent ? `queue.current.${index}` : undefined}>
            <AppText
              variant="labelSmall"
              bold={isCurrent}
              color={isCurrent ? 'primary' : 'onSurfaceVariant'}
              align="center"
              style={{ opacity: isCurrent ? 1 : 0.65 }}
            >
              {`${index + 1}`}
            </AppText>
          </View>
        </View>
        <PressableScale
          testID={`queue.row.${index}.main`}
          accessibilityLabel={`Play ${track.name}`}
          accessibilityState={{ selected: isCurrent }}
          onPress={() => onPlay(index)}
          haptic="selection"
          style={[styles.main, { gap: spacing[3] }]}
        >
          <Artwork
            uri={track.artworkUrl}
            size={50}
            radius={theme.radii.artwork}
            fallbackIcon="music"
            fallbackIconSize={18}
          />
          <View style={[styles.copy, { gap: spacing[1] }]}>
            <AppText
              variant="titleSmall"
              bold={isCurrent}
              color={contentColor}
              numberOfLines={2}
              style={styles.title}
            >
              {track.name}
            </AppText>
            <AppText
              variant="bodySmall"
              color={contentColor}
              numberOfLines={2}
              style={
                isCurrent
                  ? { opacity: 0.76 }
                  : { color: theme.colors.onSurfaceVariant }
              }
            >
              {track.artist}
            </AppText>
          </View>
        </PressableScale>
        <PressableScale
          testID={`queue.menu.${index}`}
          accessibilityLabel={`Options for ${track.name}`}
          onPress={() => onMenu(index)}
          haptic="selection"
          style={styles.iconButton}
        >
          <Icon name="moreVert" size={20} color="onSurfaceVariant" />
        </PressableScale>
        {!locked ? (
          <View
            {...dragPan.panHandlers}
            testID={`queue.drag.${index}`}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Drag to reorder"
            accessibilityActions={[
              { name: 'decrement', label: 'Move up' },
              { name: 'increment', label: 'Move down' },
            ]}
            onAccessibilityAction={handleReorderAction}
            style={[
              styles.dragHandle,
              {
                backgroundColor: dragging
                  ? theme.colors.primary
                  : theme.colors.surfaceContainerHigh,
              },
            ]}
          >
            <Icon
              name="dragHandle"
              size={20}
              color={dragging ? 'onPrimary' : 'onSurfaceVariant'}
            />
          </View>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

export function QueuePanel() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const queue = usePlayerStore((state) => state.queue);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const queueLocked = usePlayerStore((state) => state.queueLocked);
  const toggleQueueLocked = usePlayerStore((state) => state.toggleQueueLocked);
  const [menuIndex, setMenuIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [playlistTarget, setPlaylistTarget] = useState<GeneratedTrack | null>(
    null,
  );

  useEffect(() => {
    if (notice === null) {
      return;
    }
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const showNotice = useCallback((next: Notice) => {
    setNotice(next);
  }, []);

  const handlePlay = useCallback((index: number) => {
    const state = usePlayerStore.getState();
    const target = state.queue[index];
    if (!target) {
      return;
    }
    state.playQueue(state.queue, index);
  }, []);

  const handleRemove = useCallback(
    (index: number) => {
      const state = usePlayerStore.getState();
      if (state.queueLocked) {
        return;
      }
      const target = state.queue[index];
      if (!target) {
        return;
      }
      state.removeFromQueue(index);
      showNotice({
        message: `"${target.name}" removed`,
        actionLabel: 'Undo',
        onAction: () => {
          usePlayerStore.getState().insertIntoQueue(index, target);
        },
      });
    },
    [showNotice],
  );

  const handleSwipePlaylist = useCallback((track: GeneratedTrack) => {
    setPlaylistTarget(track);
  }, []);

  const handleMenu = useCallback((index: number) => {
    setMenuIndex(index);
  }, []);

  const handleReorder = useCallback((fromIndex: number, toIndex: number) => {
    const state = usePlayerStore.getState();
    if (state.queueLocked) {
      return;
    }
    state.reorderQueue(fromIndex, toIndex);
  }, []);

  const handleClear = () => {
    if (queueLocked || queue.length <= 1) {
      return;
    }
    Alert.alert(
      'Clear queue?',
      'This removes every song except the one currently playing.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const state = usePlayerStore.getState();
            if (!state.queueLocked) {
              state.clearQueueKeepCurrent();
            }
          },
        },
      ],
    );
  };

  const countLabel = `${queue.length} ${queue.length === 1 ? 'song' : 'songs'}`;
  const menuTrack = menuIndex !== null ? queue[menuIndex] : undefined;
  const currentTrack = queue[currentIndex];
  const defaultSaveName = `${currentTrack?.name ?? 'My'} Mix`;
  const saveDisabled = queue.length === 0;
  const clearDisabled = queue.length <= 1 || queueLocked;
  const lockLabel = queueLocked ? 'Unlock queue' : 'Lock queue';

  return (
    <View testID="queuePanel.root" style={styles.root}>
      <View style={[styles.header, { gap: spacing[3] }]}>
        <View style={styles.headerCopy}>
          <AppText variant="titleLarge" bold>
            Up next
          </AppText>
          <View style={[styles.headerMeta, { gap: spacing[2] }]}>
            <AppText
              testID="queue.count"
              variant="bodySmall"
              color="onSurfaceVariant"
            >
              {countLabel}
            </AppText>
            {queue.length > 0 ? (
              <AppText
                testID="queue.playing"
                variant="bodySmall"
                color="onSurfaceVariant"
              >
                {`\u00b7 ${currentIndex + 1} playing`}
              </AppText>
            ) : null}
          </View>
        </View>
        <View
          style={[
            styles.actionsPill,
            {
              backgroundColor: theme.colors.surfaceContainerHigh,
              borderRadius: theme.radii.pill,
              paddingHorizontal: spacing[1],
            },
          ]}
        >
          <PressableScale
            testID="queue.saveButton"
            accessibilityLabel="Save queue as playlist"
            disabled={saveDisabled}
            onPress={() => setSaveOpen(true)}
            haptic="selection"
            style={[
              styles.actionButton,
              { opacity: saveDisabled ? 0.38 : 1 },
            ]}
          >
            <Icon
              name="playlistAdd"
              size={22}
              color={saveDisabled ? 'onSurfaceVariant' : 'onSurface'}
            />
          </PressableScale>
          <PressableScale
            testID="queue.clearButton"
            accessibilityLabel="Clear queue except playing song"
            disabled={clearDisabled}
            onPress={handleClear}
            haptic="selection"
            style={[
              styles.actionButton,
              { opacity: clearDisabled ? 0.38 : 1 },
            ]}
          >
            <Icon
              name="delete"
              size={22}
              color={clearDisabled ? 'onSurfaceVariant' : 'onSurface'}
            />
          </PressableScale>
          <PressableScale
            testID="queue.lockButton"
            accessibilityLabel={lockLabel}
            accessibilityState={{ selected: queueLocked }}
            onPress={toggleQueueLocked}
            haptic="selection"
            style={styles.actionButton}
          >
            <Icon
              name={queueLocked ? 'lock' : 'lockOpen'}
              size={22}
              color={queueLocked ? 'primary' : 'onSurfaceVariant'}
            />
          </PressableScale>
        </View>
      </View>

      {queue.length === 0 ? (
        <EmptyState
          testID="queue.empty"
          icon="queue"
          title="Queue is empty"
          message="Play a song to start a queue."
        />
      ) : (
        <View testID="queue.list" style={{ gap: spacing[1] }}>
          {queue.map((track, index) => {
            const isCurrent = index === currentIndex;
            return (
              <View key={`${queueTrackId(track)}:${index}`}>
                <QueueRow
                  track={track}
                  index={index}
                  count={queue.length}
                  isCurrent={isCurrent}
                  locked={queueLocked}
                  onPlay={handlePlay}
                  onRemove={handleRemove}
                  onSwipePlaylist={handleSwipePlaylist}
                  onMenu={handleMenu}
                  onReorder={handleReorder}
                />
              </View>
            );
          })}
        </View>
      )}

      <View
        pointerEvents="box-none"
        style={[
          styles.noticeHost,
          {
            bottom: Math.max(insets.bottom, spacing[4]) + spacing[3],
            paddingHorizontal: spacing[1],
          },
        ]}
      >
        <Toast
          testID="queue.notice"
          visible={notice !== null}
          message={notice?.message ?? ''}
          actionLabel={notice?.actionLabel}
          onAction={() => {
            const action = notice?.onAction;
            setNotice(null);
            action?.();
          }}
        />
      </View>

      {saveOpen ? (
        <SaveQueueSheet
          tracks={queue}
          defaultName={defaultSaveName}
          onClose={() => setSaveOpen(false)}
          onSaved={(title) => {
            showNotice({ message: `Saved to ${title}` });
          }}
        />
      ) : null}

      {playlistTarget ? (
        <AddToPlaylistSheet
          track={playlistTarget}
          onClose={() => setPlaylistTarget(null)}
        />
      ) : null}

      {menuTrack && menuIndex !== null ? (
        <TrackMenuSheet
          track={menuTrack}
          showPlayAction={false}
          onClose={() => setMenuIndex(null)}
          onRemoveFromQueue={
            queueLocked ? undefined : () => handleRemove(menuIndex)
          }
          onAddToPlaylist={(nextTrack) => {
            setMenuIndex(null);
            setPlaylistTarget(nextTrack);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[1],
  },
  headerCopy: {
    flex: 1,
  },
  headerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  actionsPill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowWrap: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 66,
  },
  numberCol: {
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
  },
  copy: {
    flex: 1,
  },
  title: {
    lineHeight: 18,
  },
  iconButton: {
    width: 36,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragHandle: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeHost: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
