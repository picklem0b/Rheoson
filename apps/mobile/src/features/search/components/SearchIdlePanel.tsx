/** Blank-query Search content: recent searches, a short prompt, and genre chips. */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { layout } from '@/theme/tokens/layout.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

export const EXPLORE_GENRES = [
  'Pop',
  'Rock',
  'Hip-Hop',
  'Lo-Fi',
  'Electronic',
  'Indie',
  'R&B',
  'Jazz',
  'Metal',
  'Classical',
] as const;

export interface SearchIdlePanelProps {
  recent: string[];
  onSelect: (query: string) => void;
  onRemoveRecent: (query: string) => void;
  onClearRecent: () => void;
}

export function SearchIdlePanel({
  recent,
  onSelect,
  onRemoveRecent,
  onClearRecent,
}: SearchIdlePanelProps) {
  const theme = useTheme();

  return (
    <View style={{ gap: spacing[6] }}>
      <View testID="search.prompt" style={{ gap: spacing[1] }}>
        <AppText variant="titleMedium">Search Rheoson</AppText>
        <AppText variant="bodySmall" color="onSurfaceVariant">
          Type a song, artist, or album to begin.
        </AppText>
      </View>

      {recent.length > 0 ? (
        <View testID="search.recent" style={{ gap: spacing[3] }}>
          <View style={styles.sectionHeader}>
            <AppText variant="titleSmall" color="onSurfaceVariant">
              Recent searches
            </AppText>
            <PressableScale
              testID="search.recent.clear"
              accessibilityLabel="Clear recent searches"
              onPress={onClearRecent}
              haptic="selection"
              style={styles.clearButton}
            >
              <AppText variant="labelMedium" color="primary">
                Clear all
              </AppText>
            </PressableScale>
          </View>
          {recent.map((item, index) => (
            <View
              key={item}
              style={[
                styles.recentRow,
                {
                  backgroundColor: theme.colors.surfaceContainerLow,
                  borderRadius: theme.radii.medium,
                },
              ]}
            >
              <PressableScale
                testID={`search.recent.${index}`}
                accessibilityLabel={`Search ${item}`}
                onPress={() => onSelect(item)}
                haptic="selection"
                style={[styles.recentMain, { gap: spacing[4] }]}
              >
                <Icon name="history" size={20} color="onSurfaceVariant" />
                <AppText variant="bodyLarge" numberOfLines={1} style={styles.recentText}>
                  {item}
                </AppText>
              </PressableScale>
              <PressableScale
                testID={`search.recent.remove.${index}`}
                accessibilityLabel={`Remove ${item}`}
                onPress={() => onRemoveRecent(item)}
                haptic="light"
                style={styles.removeButton}
              >
                <Icon name="close" size={18} color="onSurfaceVariant" />
              </PressableScale>
            </View>
          ))}
        </View>
      ) : null}

      <View testID="search.explore" style={{ gap: spacing[3] }}>
        <AppText variant="titleSmall" color="onSurfaceVariant">
          Explore
        </AppText>
        <View style={[styles.genres, { gap: spacing[3] }]}>
          {EXPLORE_GENRES.map((genre) => (
            <Chip
              key={genre}
              label={genre}
              onPress={() => onSelect(genre)}
              testID={`search.explore.${genre}`}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clearButton: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing[3],
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recentMain: {
    flex: 1,
    minHeight: layout.androidTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
  },
  recentText: {
    flex: 1,
  },
  removeButton: {
    width: layout.androidTouchTarget,
    height: layout.androidTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genres: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
