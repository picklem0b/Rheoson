/** Sheet that saves the current play queue as a custom playlist. */
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PillButton } from '@/components/ui/PillButton';
import { Sheet } from '@/components/ui/Sheet';
import { useSaveQueueAsPlaylist } from '@/hooks/library/usePlaylists';
import { useTheme } from '@/theme/provider/useTheme';
import { spacing } from '@/theme/tokens/spacing.tokens';
import type { GeneratedTrack } from '@/types/library/library.types';

export interface SaveQueueSheetProps {
  tracks: GeneratedTrack[];
  defaultName: string;
  onClose: () => void;
  onSaved: (title: string) => void;
  visible?: boolean;
}

export function SaveQueueSheet({
  tracks,
  defaultName,
  onClose,
  onSaved,
  visible = true,
}: SaveQueueSheetProps) {
  const theme = useTheme();
  const saveQueue = useSaveQueueAsPlaylist();
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState<string | null>(null);
  const busy = saveQueue.isPending;
  const cleanName = name.trim();
  const canSave = cleanName.length > 0 && tracks.length > 0 && !busy;
  const countLabel = `${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}`;

  const handleSave = async () => {
    if (!canSave) {
      return;
    }
    setError(null);
    try {
      const created = await saveQueue.mutateAsync({
        title: cleanName,
        tracks,
      });
      onSaved(created.title);
      onClose();
    } catch {
      setError('Could not save the queue. Try again.');
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Save queue as playlist"
      testID="queue.saveSheet"
    >
      <View style={{ gap: spacing[1] }}>
        <AppText variant="bodyMedium" color="onSurfaceVariant">
          {`${countLabel} will be saved in queue order.`}
        </AppText>
      </View>
      <View style={{ gap: spacing[3] }}>
        <AppText variant="labelLarge" color="onSurfaceVariant">
          Playlist name
        </AppText>
        <TextInput
          testID="queue.save.name"
          accessibilityLabel="Playlist name"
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
      </View>
      {error ? (
        <AppText
          testID="queue.save.error"
          variant="bodySmall"
          color="error"
          accessibilityLiveRegion="polite"
        >
          {error}
        </AppText>
      ) : null}
      <View style={[styles.actions, { gap: spacing[3] }]}>
        <PillButton
          testID="queue.save.cancel"
          label="Cancel"
          variant="ghost"
          onPress={onClose}
          style={styles.actionButton}
        />
        <PillButton
          testID="queue.save.confirm"
          label={busy ? 'Saving...' : 'Save'}
          variant="primary"
          disabled={!canSave}
          onPress={() => {
            void handleSave();
          }}
          style={styles.actionButton}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 48,
    borderWidth: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: spacing[2],
  },
  actionButton: {
    minWidth: 96,
  },
});
