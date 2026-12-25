/**
 * Pure artwork tap math for the full player: center double tap likes,
 * edge double taps seek back or forward by five seconds.
 */
export const ARTWORK_DOUBLE_TAP_WINDOW_MS = 450;
export const ARTWORK_SEEK_STEP_MS = 5000;

export type ArtworkTapSide = 'rewind' | 'center' | 'forward';

export interface ArtworkTapState {
  side: ArtworkTapSide;
  atMs: number;
}

export type ArtworkTapAction =
  | { action: 'none' }
  | { action: 'like' }
  | { action: 'seek'; deltaMs: number };

export function artworkTapSide(
  locationX: number,
  width: number,
): ArtworkTapSide {
  if (width <= 0) {
    return 'center';
  }
  const ratio = locationX / width;
  if (ratio < 0.34) {
    return 'rewind';
  }
  if (ratio > 0.66) {
    return 'forward';
  }
  return 'center';
}

export function resolveArtworkTap(
  previous: ArtworkTapState | null,
  side: ArtworkTapSide,
  nowMs: number,
): { action: ArtworkTapAction; next: ArtworkTapState | null } {
  const isDouble =
    previous !== null &&
    previous.side === side &&
    nowMs - previous.atMs < ARTWORK_DOUBLE_TAP_WINDOW_MS;
  if (!isDouble) {
    return { action: { action: 'none' }, next: { side, atMs: nowMs } };
  }
  if (side === 'center') {
    return { action: { action: 'like' }, next: null };
  }
  return {
    action: {
      action: 'seek',
      deltaMs: side === 'forward' ? ARTWORK_SEEK_STEP_MS : -ARTWORK_SEEK_STEP_MS,
    },
    next: { side, atMs: nowMs },
  };
}
