/** One home shelf: heading plus a horizontal row of square or wide cards. */
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { ShelfCard } from '@/components/media/ShelfCard';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme/provider/useTheme';
import { layout } from '@/theme/tokens/layout.tokens';

import { calculateFeedCardMetrics } from '../feed.layout';
import { feedShelfCard } from '../feed.cards';
import type { HomeShelf, HomeShelfItem } from '@/types/music/music.types';

export interface HomeShelfSectionProps {
  shelf: HomeShelf;
  index: number;
  onCardPress?: (item: HomeShelfItem, itemIndex: number) => void;
  isCardPressable?: (item: HomeShelfItem) => boolean;
}

export function HomeShelfSection({
  shelf,
  index,
  onCardPress,
  isCardPressable,
}: HomeShelfSectionProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const metrics = calculateFeedCardMetrics(width);
  const shelfSubtitle = shelf.subtitle?.trim() || shelf.strapline?.trim() || '';

  return (
    <View
      testID={`feed.shelf.${index}`}
      style={[styles.section, { gap: theme.space[4] }]}
    >
      <View style={{ gap: theme.space[1] }}>
        <AppText
          variant="titleLarge"
          accessibilityRole="header"
          numberOfLines={1}
        >
          {shelf.title}
        </AppText>
        {shelfSubtitle ? (
          <AppText
            variant="bodySmall"
            color="onSurfaceVariant"
            numberOfLines={1}
          >
            {shelfSubtitle}
          </AppText>
        ) : null}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.row, { gap: layout.feedCardGap }]}
      >
        {shelf.items.map((item, itemIndex) => {
          const card = feedShelfCard(item, itemIndex);
          const cardWidth =
            card.variant === 'wide' ? metrics.wideWidth : metrics.squareWidth;
          const pressable =
            Boolean(onCardPress) && (isCardPressable ? isCardPressable(item) : true);
          return (
            <ShelfCard
              key={card.key}
              title={card.title}
              subtitle={card.subtitle}
              artworkUrl={card.artworkUrl}
              fallbackIcon={card.fallbackIcon}
              width={cardWidth}
              coverHeight={metrics.coverHeight}
              textHeight={metrics.textHeight}
              variant={card.variant}
              onPress={
                pressable && onCardPress
                  ? () => onCardPress(item, itemIndex)
                  : undefined
              }
              testID={`feed.shelf.${index}.item.${itemIndex}`}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    width: '100%',
  },
  row: {
    alignItems: 'flex-start',
  },
});
