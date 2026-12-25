/** Live search suggestions with a direct-search row, recent matches, and API rows. */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { layout } from '@/theme/tokens/layout.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

export interface SearchSuggestionsPanelProps {
  query: string;
  suggestions: string[];
  recent: string[];
  onSelect: (query: string) => void;
}

interface SuggestionRowProps {
  label: string;
  icon: 'search' | 'history';
  emphasized?: boolean;
  onPress: () => void;
  testID: string;
}

function SuggestionRow({
  label,
  icon,
  emphasized = false,
  onPress,
  testID,
}: SuggestionRowProps) {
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
          minHeight: layout.androidTouchTarget,
          gap: spacing[4],
          paddingHorizontal: spacing[3],
          borderRadius: theme.radii.medium,
          backgroundColor: emphasized
            ? theme.colors.surfaceContainerLow
            : undefined,
        },
      ]}
    >
      <Icon
        name={icon}
        size={20}
        color={emphasized ? 'primary' : 'onSurfaceVariant'}
      />
      <AppText
        variant="bodyLarge"
        color={emphasized ? 'primary' : 'onSurface'}
        numberOfLines={2}
        style={styles.label}
      >
        {label}
      </AppText>
    </PressableScale>
  );
}

export function SearchSuggestionsPanel({
  query,
  suggestions,
  recent,
  onSelect,
}: SearchSuggestionsPanelProps) {
  const lowerQuery = query.toLowerCase();
  const matchingRecent = recent
    .filter((item) => item.toLowerCase().includes(lowerQuery))
    .slice(0, 3);
  const recentKeys = new Set(matchingRecent.map((item) => item.toLowerCase()));
  const apiSuggestions = suggestions.filter(
    (item) => !recentKeys.has(item.toLowerCase()),
  );

  return (
    <View testID="search.suggestions" style={{ gap: spacing[2] }}>
      <SuggestionRow
        testID="search.direct"
        label={`Search for "${query}"`}
        icon="search"
        emphasized
        onPress={() => onSelect(query)}
      />
      {matchingRecent.map((item, index) => (
        <SuggestionRow
          key={`history:${item}`}
          testID={`search.suggestion.recent.${index}`}
          label={item}
          icon="history"
          onPress={() => onSelect(item)}
        />
      ))}
      {apiSuggestions.map((item, index) => (
        <SuggestionRow
          key={`suggestion:${item}`}
          testID={`search.suggestion.${index}`}
          label={item}
          icon="search"
          onPress={() => onSelect(item)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    flex: 1,
  },
});
