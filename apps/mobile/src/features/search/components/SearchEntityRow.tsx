/** Static row for artist, album, and playlist search results. */
import { StyleSheet, View } from 'react-native';

import { Artwork } from '@/components/media/Artwork';
import { AppText } from '@/components/ui/AppText';
import type { IconName } from '@/components/ui/icon.map';
import { layout } from '@/theme/tokens/layout.tokens';
import { radii } from '@/theme/tokens/radius.tokens';
import { spacing } from '@/theme/tokens/spacing.tokens';
import { useTheme } from '@/theme/provider/useTheme';

export type SearchEntityKind = 'artist' | 'album' | 'playlist';

export interface SearchEntityRowProps {
  kind: SearchEntityKind;
  title: string;
  subtitle?: string | null;
  artworkUrl?: string | null;
  testID?: string;
}

const FALLBACK_ICONS: Record<SearchEntityKind, IconName> = {
  artist: 'artist',
  album: 'album',
  playlist: 'queue',
};

export function SearchEntityRow({
  kind,
  title,
  subtitle,
  artworkUrl,
  testID,
}: SearchEntityRowProps) {
  const theme = useTheme();
  const info = subtitle?.trim() ?? '';

  return (
    <View
      testID={testID}
      style={[
        styles.row,
        {
          minHeight: layout.trackRowMinHeight,
          gap: spacing[4],
          padding: spacing[4],
          borderRadius: theme.radii.trackRow,
          backgroundColor: theme.colors.surfaceContainerLow,
        },
      ]}
    >
      <Artwork
        uri={artworkUrl}
        size={layout.trackRowArtworkSize}
        radius={kind === 'artist' ? radii.pill : theme.radii.cardCover}
        fallbackIcon={FALLBACK_ICONS[kind]}
        fallbackIconSize={18}
      />
      <View style={[styles.copy, { gap: spacing[1] }]}>
        <AppText variant="titleMedium" numberOfLines={1}>
          {title}
        </AppText>
        {info ? (
          <AppText variant="bodySmall" color="onSurfaceVariant" numberOfLines={1}>
            {info}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  copy: {
    flex: 1,
  },
});
