/** Library tab shell with filter segments; real library content arrives in Phase 8. */
import { useState } from 'react';

import { EmptyState } from '@/components/ui/EmptyState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { IconName } from '@/components/ui/icon.map';
import { TabScaffold } from '@/components/layout/TabScaffold';
import { spacing } from '@/theme/tokens/spacing.tokens';

const LIBRARY_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'liked', label: 'Liked' },
  { value: 'playlists', label: 'Playlists' },
] as const;

type LibraryFilter = (typeof LIBRARY_FILTERS)[number]['value'];

const EMPTY_COPY: Record<
  LibraryFilter,
  { icon: IconName; title: string; message: string }
> = {
  all: {
    icon: 'queue',
    title: 'Your library is empty',
    message: 'Playlists and likes will show up here.',
  },
  liked: {
    icon: 'heart',
    title: 'No liked songs yet',
    message: 'Tap the heart on a song to keep it here.',
  },
  playlists: {
    icon: 'queue',
    title: 'No playlists yet',
    message: 'Create a playlist to collect your music.',
  },
};

export function LibraryScreen() {
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const copy = EMPTY_COPY[filter];

  return (
    <TabScaffold
      title="Library"
      subtitle="Playlists, likes, and downloads."
      testID="library.screen"
    >
      <SegmentedControl
        options={LIBRARY_FILTERS}
        value={filter}
        onChange={setFilter}
        accessibilityLabel="Library filter"
      />
      <GlassSurface style={{ padding: spacing[5] }}>
        <EmptyState icon={copy.icon} title={copy.title} message={copy.message} />
      </GlassSurface>
    </TabScaffold>
  );
}
