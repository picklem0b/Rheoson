/** Stats tab placeholder; listening charts and history arrive in Phase 9. */
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { TabScaffold } from '@/components/layout/TabScaffold';
import { spacing } from '@/theme/tokens/spacing.tokens';

export function StatsScreen() {
  return (
    <TabScaffold
      title="Stats"
      subtitle="Your listening, at a glance."
      testID="stats.screen"
    >
      <GlassSurface style={{ padding: spacing[5] }}>
        <EmptyState
          icon="equalizer"
          title="No stats yet"
          message="Play music to start your listening history."
        />
      </GlassSurface>
    </TabScaffold>
  );
}
