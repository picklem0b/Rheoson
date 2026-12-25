/** Shimmer skeleton shown while the first home feed request is loading. */
import { View, useWindowDimensions, StyleSheet } from 'react-native';

import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme/provider/useTheme';
import { layout } from '@/theme/tokens/layout.tokens';

import { calculateFeedCardMetrics } from '../feed.layout';

const SKELETON_SECTIONS = [0, 1, 2];
const SKELETON_CARDS = [0, 1];

export function FeedLoadingSkeleton() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const metrics = calculateFeedCardMetrics(width);

  return (
    <View
      testID="feed.loading"
      style={[styles.root, { gap: theme.space[6] }]}
    >
      {SKELETON_SECTIONS.map((section) => (
        <View key={section} style={{ gap: theme.space[4] }}>
          <Skeleton width="42%" height={20} radius={theme.radii.extraSmall} />
          <View style={{ flexDirection: 'row', gap: layout.feedCardGap }}>
            {SKELETON_CARDS.map((card) => (
              <Skeleton
                key={card}
                width={metrics.squareWidth}
                height={metrics.coverHeight}
                radius={theme.radii.cardCover}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
});
