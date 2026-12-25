/** Bottom sheet showing the play queue with select, reorder, and remove actions. */
import { StyleSheet, View } from 'react-native';

import { Artwork } from '@/components/media/Artwork';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { queueTrackId } from '@/lib/track/track.generated';
import { usePlayerStore } from '@/stores/player/player.store';
import { useTheme } from '@/theme/provider/useTheme';
import { layout } from '@/theme/tokens/layout.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';

export interface QueuePanelProps {
  visible?: boolean;
  onClose: () => void;
}

export function QueuePanel({ visible = true, onClose }: QueuePanelProps) {
  const theme = useTheme();
  const queue = usePlayerStore((state) => state.queue);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const playQueue = usePlayerStore((state) => state.playQueue);
  const reorderQueue = usePlayerStore((state) => state.reorderQueue);
  const removeFromQueue = usePlayerStore((state) => state.removeFromQueue);
  const countLabel = `${queue.length} ${queue.length === 1 ? 'song' : 'songs'}`;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Up next"
      testID="queuePanel.sheet"
    >
      <AppText testID="queue.count" variant="bodySmall" color="onSurfaceVariant">
        {countLabel}
      </AppText>
      {queue.length === 0 ? (
        <EmptyState
          testID="queue.empty"
          icon="queue"
          title="Queue is empty"
          message="Play a song to start a queue."
        />
      ) : (
        <View testID="queue.list" style={{ gap: spacing[2] }}>
          {queue.map((track, index) => {
            const isCurrent = index === currentIndex;
            return (
              <View
                key={`${queueTrackId(track)}:${index}`}
                testID={`queue.row.${index}`}
                style={[
                  styles.row,
                  {
                    backgroundColor: isCurrent
                      ? theme.colors.surfaceContainerHigh
                      : theme.colors.surfaceContainerLow,
                    borderRadius: theme.radii.trackRow,
                    paddingLeft: spacing[3],
                  },
                ]}
              >
                <PressableScale
                  testID={`queue.row.${index}.main`}
                  accessibilityLabel={`Play ${track.name}`}
                  accessibilityState={{ selected: isCurrent }}
                  onPress={() => {
                    playQueue(queue, index);
                    onClose();
                  }}
                  haptic="selection"
                  style={[styles.main, { gap: spacing[3] }]}
                >
                  <Artwork
                    uri={track.artworkUrl}
                    size={40}
                    radius={theme.radii.cardCover}
                    fallbackIcon="music"
                    fallbackIconSize={16}
                  />
                  <View style={[styles.copy, { gap: spacing[1] }]}>
                    <View style={[styles.titleRow, { gap: spacing[2] }]}>
                      {isCurrent ? (
                        <View testID={`queue.current.${index}`}>
                          <Icon name="equalizer" size={14} color="primary" />
                        </View>
                      ) : null}
                      <AppText
                        variant="titleSmall"
                        color={isCurrent ? 'primary' : 'onSurface'}
                        numberOfLines={1}
                        style={styles.title}
                      >
                        {track.name}
                      </AppText>
                    </View>
                    <AppText
                      variant="bodySmall"
                      color="onSurfaceVariant"
                      numberOfLines={1}
                    >
                      {track.artist}
                    </AppText>
                  </View>
                </PressableScale>
                <PressableScale
                  testID={`queue.moveUp.${index}`}
                  accessibilityLabel={`Move ${track.name} up`}
                  disabled={index === 0}
                  onPress={() => reorderQueue(index, index - 1)}
                  haptic="selection"
                  style={[
                    styles.iconButton,
                    { opacity: index === 0 ? layout.disabledOpacity : 1 },
                  ]}
                >
                  <View style={styles.rotateUp}>
                    <Icon
                      name="chevronDown"
                      size={18}
                      color="onSurfaceVariant"
                    />
                  </View>
                </PressableScale>
                <PressableScale
                  testID={`queue.moveDown.${index}`}
                  accessibilityLabel={`Move ${track.name} down`}
                  disabled={index === queue.length - 1}
                  onPress={() => reorderQueue(index, index + 1)}
                  haptic="selection"
                  style={[
                    styles.iconButton,
                    {
                      opacity:
                        index === queue.length - 1
                          ? layout.disabledOpacity
                          : 1,
                    },
                  ]}
                >
                  <Icon name="chevronDown" size={18} color="onSurfaceVariant" />
                </PressableScale>
                <PressableScale
                  testID={`queue.remove.${index}`}
                  accessibilityLabel={`Remove ${track.name} from queue`}
                  onPress={() => removeFromQueue(index)}
                  haptic="selection"
                  style={styles.iconButton}
                >
                  <Icon name="delete" size={18} color="onSurfaceVariant" />
                </PressableScale>
              </View>
            );
          })}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.trackRowMinHeight,
  },
  copy: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
  },
  iconButton: {
    width: 40,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotateUp: {
    transform: [{ rotate: '180deg' }],
  },
});
