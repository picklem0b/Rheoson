/** Maps home shelf items to card titles, info lines, artwork, and variants. */
import type { IconName } from '@/components/ui/icon.map';
import { primaryArtist } from '@/lib/track/track.text';
import type {
  HomeShelfItem,
  YouTubePlaylistSummary,
} from '@/types/music/music.types';

export type FeedCardVariant = 'square' | 'wide';

export interface FeedShelfCardModel {
  key: string;
  title: string;
  subtitle: string;
  artworkUrl: string | null;
  fallbackIcon: IconName;
  variant: FeedCardVariant;
}

/** Mirrors Android isWideAspect: rectangle aspect hints use the 16:9 wide card. */
export function isWideAspect(aspectRatio: string | null | undefined): boolean {
  return (
    typeof aspectRatio === 'string' &&
    aspectRatio.toUpperCase().includes('RECTANGLE')
  );
}

/** Formats playlist author and track count like Android's playlistInfoLine. */
export function playlistInfoLine(
  playlist: Pick<YouTubePlaylistSummary, 'author' | 'trackCountText'>,
): string {
  return [playlist.author?.trim(), playlist.trackCountText?.trim()]
    .filter(Boolean)
    .join(' \u2022 ');
}

/** Builds display fields for one shelf item. Unknown shapes fall back to safe text. */
export function feedShelfCard(
  item: HomeShelfItem,
  index: number,
): FeedShelfCardModel {
  switch (item.kind) {
    case 'track': {
      const { track } = item;
      return {
        key: `track:${track.videoId || index}`,
        title: track.title,
        subtitle: primaryArtist(track.artist) || track.artist,
        artworkUrl:
          track.artworkUrl ?? item.cardData?.largeArtworkUrl ?? null,
        fallbackIcon: 'music',
        variant: isWideAspect(item.aspectRatio) ? 'wide' : 'square',
      };
    }
    case 'playlist': {
      const { playlist } = item;
      return {
        key: `playlist:${playlist.id || index}`,
        title: playlist.title,
        subtitle: playlistInfoLine(playlist),
        artworkUrl:
          playlist.artworkUrl ??
          item.collageArtworkUrls[0] ??
          item.cardData?.largeArtworkUrl ??
          null,
        fallbackIcon: 'queue',
        variant: isWideAspect(item.aspectRatio) ? 'wide' : 'square',
      };
    }
    case 'podcastEpisode': {
      return {
        key: `podcastEpisode:${item.videoId || index}`,
        title: item.title,
        subtitle: [item.subtitle?.trim(), item.showName?.trim()]
          .filter(Boolean)
          .join(' \u2022 '),
        artworkUrl: item.artworkUrl ?? item.thumbnailUrls[0] ?? null,
        fallbackIcon: 'artist',
        variant: 'wide',
      };
    }
    case 'podcastShow': {
      return {
        key: `podcastShow:${item.browseId || index}`,
        title: item.title,
        subtitle: item.author?.trim() ?? '',
        artworkUrl: item.artworkUrl ?? null,
        fallbackIcon: 'artist',
        variant: 'square',
      };
    }
  }
}
