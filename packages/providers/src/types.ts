export type ProviderId = "audius" | "jamendo";

export type Track = {
  id: string;
  provider: ProviderId;
  title: string;
  artist: string;
  artworkUrl: string | null;
  /** Full length in seconds. */
  durationSeconds: number;
  /** Direct audio URL the browser can play. */
  streamUrl: string | null;
  /** Human-facing page on the provider's site, when one exists. */
  permalinkUrl: string | null;
};

export type SearchOptions = {
  limit?: number;
  offset?: number;
};

export interface MusicProvider {
  readonly id: ProviderId;
  readonly label: string;
  searchTracks(query: string, options?: SearchOptions): Promise<Track[]>;
  getTrack(id: string): Promise<Track | null>;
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
