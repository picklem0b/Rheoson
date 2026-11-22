import type { Track } from "@music/providers";

/**
 * The seconds the player will actually run. Preview catalogues (Deezer, iTunes)
 * report the full song length but only send a clip, so every list reads the
 * clip rather than promising a length the audio cannot reach.
 */
export function playableSeconds(track: Track): number {
  return track.previewSeconds ?? track.durationSeconds;
}

/** The full length, only when it differs from what plays. */
export function fullSeconds(track: Track): number | null {
  if (!track.previewSeconds || track.durationSeconds <= track.previewSeconds) {
    return null;
  }

  return track.durationSeconds;
}
