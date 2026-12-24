import { EmptyState } from '@/components/ui/EmptyState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { TabScaffold } from '@/components/layout/TabScaffold';
import { spacing } from '@/theme/spacing.tokens';

export function FeedScreen() {
  return (
    <TabScaffold
      title="Feed"
      subtitle="Your music, picked for you."
      testID="feed.screen"
    >
      <GlassSurface style={{ padding: spacing[5] }}>
        <EmptyState
          icon="sparkles"
          title="Your feed is warming up"
          message="Shelves and picks will appear here."
        />
      </GlassSurface>
    </TabScaffold>
  );
}
