/** Horizontal filter chips for the Feed: All followed by InnerTube chips. */
import { ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { useTheme } from '@/theme/provider/useTheme';
import { spacing } from '@/theme/tokens/spacing.tokens';
import type { HomeChip } from '@/types/music/music.types';

export interface HomeChipsBarProps {
  chips: HomeChip[];
  selectedChip: HomeChip | null;
  onSelectChip: (chip: HomeChip | null) => void;
}

export function HomeChipsBar({
  chips,
  selectedChip,
  onSelectChip,
}: HomeChipsBarProps) {
  const theme = useTheme();

  if (chips.length === 0) {
    return null;
  }

  return (
    <View
      testID="feed.chips"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surfaceContainerLow,
          borderRadius: theme.radii.medium,
          padding: spacing[2],
        },
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.row, { gap: spacing[2] }]}
      >
        <Chip
          testID="feed.chip.all"
          label="All"
          selected={selectedChip === null}
          onPress={() => onSelectChip(null)}
        />
        {chips.map((chip, index) => {
          const selected =
            selectedChip?.title.toLowerCase() === chip.title.toLowerCase();
          return (
            <Chip
              key={`${chip.title}:${chip.browseId ?? index}`}
              testID={`feed.chip.${index}`}
              label={chip.title}
              selected={selected}
              onPress={() => onSelectChip(chip)}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  row: {
    alignItems: 'center',
  },
});
