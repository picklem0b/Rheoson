/**
 * Contract between the data layer and the future native audio extractor.
 * The app resolves audio streams only through this interface; Phase 4 adds
 * the native Android resolver without changing callers.
 */
import type { AudioStream, StreamResolveOptions } from '@/types/music/music.types';

export interface StreamResolver {
  resolve(videoId: string, options?: StreamResolveOptions): Promise<AudioStream>;
  peekCached?(videoId: string, options?: StreamResolveOptions): AudioStream | null;
  invalidate?(videoId: string): void;
}

/** Base error for stream resolution failures that should be shown to the user. */
export class StreamResolutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StreamResolutionError';
  }
}

/** Error for media confirmed unavailable, such as deleted, private, blocked, or claimed videos. */
export class ConfirmedUnplayableMediaError extends StreamResolutionError {
  constructor(message: string) {
    super(message);
    this.name = 'ConfirmedUnplayableMediaError';
  }
}

export const CONFIRMED_UNAVAILABLE_REASONS = [
  'video has been removed',
  'video has been deleted',
  'video was removed',
  'video was deleted',
  'this video is private',
  'this is a private video',
  'not available in your country',
  'blocked in your country',
  'copyright claim',
] as const;

/** Checks whether an error message names a permanent unavailability reason. */
export function isConfirmedUnavailableReason(message: string): boolean {
  const lower = message.toLowerCase();
  return CONFIRMED_UNAVAILABLE_REASONS.some((reason) => lower.includes(reason));
}

/**
 * Placeholder until Phase 4 adds a native Android resolver module.
 * The data layer depends only on the StreamResolver contract.
 */
export class UnavailableStreamResolver implements StreamResolver {
  async resolve(videoId: string): Promise<AudioStream> {
    if (!videoId.trim()) {
      throw new StreamResolutionError('A video ID is required to resolve a stream');
    }
    throw new StreamResolutionError(
      'Stream resolution is not available yet. It arrives with the native player in Phase 4.',
    );
  }

  peekCached(): AudioStream | null {
    return null;
  }

  invalidate(): void {}
}
