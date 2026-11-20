export type ProviderId = "audius" | "jamendo";

export type Track = {
  id: string;
  provider: ProviderId;
  title: string;
  artist: string;
  /** Provider-side artist id, used to fetch the rest of their catalogue. */
  artistId: string | null;
  artworkUrl: string | null;
  /** Full length in seconds. */
  durationSeconds: number;
  /** Direct audio URL the browser can play. */
  streamUrl: string | null;
  /** Human-facing page on the provider's site, when one exists. */
  permalinkUrl: string | null;
};

export type Album = {
  id: string;
  provider: ProviderId;
  title: string;
  artist: string;
  artworkUrl: string | null;
  trackCount: number;
  permalinkUrl: string | null;
};

export type Artist = {
  id: string;
  provider: ProviderId;
  name: string;
  handle: string | null;
  artworkUrl: string | null;
  permalinkUrl: string | null;
};

export type SearchOptions = {
  limit?: number;
  offset?: number;
};

export type TrendingOptions = {
  limit?: number;
  period?: "week" | "month" | "year";
};

export interface MusicProvider {
  readonly id: ProviderId;
  readonly label: string;
  searchTracks(query: string, options?: SearchOptions): Promise<Track[]>;
  getTrack(id: string): Promise<Track | null>;
  /** What the catalogue itself is surfacing right now. */
  trendingTracks(options?: TrendingOptions): Promise<Track[]>;
  /** Albums (not singles) released by one artist. */
  getArtistAlbums(artistId: string, options?: SearchOptions): Promise<Album[]>;
  /** Profile of one artist, for the artist screen's header. */
  getArtist(artistId: string): Promise<Artist | null>;
  /** The artist's most played tracks. */
  getArtistTracks(artistId: string, options?: SearchOptions): Promise<Track[]>;
}

export class ProviderError extends Error {
  readonly provider: ProviderId;
  readonly status: number;

  constructor(provider: ProviderId, message: string, status = 502) {
    super(message);
    this.name = "ProviderError";
    this.provider = provider;
    this.status = status;
  }
}
