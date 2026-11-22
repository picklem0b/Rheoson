export type ProviderId = "audius" | "jamendo" | "deezer" | "itunes";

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
  /** Set when the catalogue only offers a preview (Deezer, iTunes are 30s). */
  previewSeconds?: number;
  /** Human-facing page on the provider's site, when one exists. */
  permalinkUrl: string | null;
  /** The catalogue's own genre label, used for playlist and blend labels. */
  genre?: string | null;
  /** The release this track was published in, when the catalogue reports one. */
  releaseId?: string | null;
  releaseTitle?: string | null;
  releaseKind?: "album" | "playlist" | null;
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
  /* Everything below is optional: catalogue APIs expose different amounts,
     and a missing bio should not stop the artist screen rendering. */
  bio?: string | null;
  location?: string | null;
  coverArtworkUrl?: string | null;
  followerCount?: number;
  followingCount?: number;
  trackCount?: number;
  albumCount?: number;
  playlistCount?: number;
  verified?: boolean;
};

/** A playlist the catalogue makes public: anyone can open and play it. */
export type PublicPlaylist = {
  id: string;
  provider: ProviderId;
  title: string;
  artist: string;
  artworkUrl: string | null;
  trackCount: number;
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
  /** Artists matching a query, for the search tab's artist filter. */
  searchArtists(query: string, options?: SearchOptions): Promise<Artist[]>;
  /** Albums matching a query. */
  searchAlbums(query: string, options?: SearchOptions): Promise<Album[]>;
  /** Public playlists matching a query. */
  searchPlaylists(query: string, options?: SearchOptions): Promise<PublicPlaylist[]>;
  /** Tracks inside a public playlist, in its own order. */
  getPlaylistTracks(playlistId: string): Promise<Track[]>;
  getTrack(id: string): Promise<Track | null>;
  /** What the catalogue itself is surfacing right now. */
  trendingTracks(options?: TrendingOptions): Promise<Track[]>;
  /** Albums (not singles) released by one artist. */
  getArtistAlbums(artistId: string, options?: SearchOptions): Promise<Album[]>;
  /** Public playlists the artist curated, when the catalogue exposes them. */
  getArtistPlaylists?(artistId: string, options?: SearchOptions): Promise<PublicPlaylist[]>;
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
