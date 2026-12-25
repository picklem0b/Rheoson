/** Search tab shell with a search field and empty state; results arrive in Phase 7. */
import { useState } from 'react';

import { EmptyState } from '@/components/ui/EmptyState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { SearchField } from '@/components/ui/SearchField';
import { TabScaffold } from '@/components/layout/TabScaffold';
import { spacing } from '@/theme/tokens/spacing.tokens';

export function SearchScreen() {
  const [query, setQuery] = useState('');
  const trimmed = query.trim();

  return (
    <TabScaffold
      title="Search"
      subtitle="Songs, artists, albums, and playlists."
      testID="search.screen"
    >
      <SearchField
        value={query}
        onChangeText={setQuery}
        accessibilityLabel="Search music"
      />
      <GlassSurface style={{ padding: spacing[5] }}>
        <EmptyState
          icon={trimmed ? 'search' : 'music'}
          title={trimmed ? `Searching for "${trimmed}"` : 'Search Rheoson'}
          message={
            trimmed
              ? 'Results will appear here.'
              : 'Type a song, artist, or album to begin.'
          }
        />
      </GlassSurface>
    </TabScaffold>
  );
}
