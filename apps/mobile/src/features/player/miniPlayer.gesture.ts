/** Pure swipe math for the mini player, matching the Android thresholds. */
export const MINI_SWIPE_START = 8;
export const MINI_SWIPE_ACTION_DISTANCE = 72;
export const MINI_SWIPE_DISMISS_DISTANCE = 24;
export const MINI_SWIPE_DISMISS_FLING_DISTANCE = 14;
export const MINI_SWIPE_DISMISS_FLING_VELOCITY = 0.36;
export const MINI_SWIPE_CANCEL_REVERSE_VELOCITY = 0.24;

export type MiniPlayerSwipeAxis = 'horizontal' | 'vertical' | 'none';

export type MiniPlayerSwipeAction =
  | 'none'
  | 'next'
  | 'previous'
  | 'dismiss'
  | 'expand';

export function miniPlayerDragAxis(
  dx: number,
  dy: number,
): Exclude<MiniPlayerSwipeAxis, 'none'> {
  return Math.abs(dy) >= Math.abs(dx) ? 'vertical' : 'horizontal';
}

export interface MiniPlayerSwipeInput {
  axis: MiniPlayerSwipeAxis;
  dx: number;
  dy: number;
  velocityY: number;
}

export function resolveMiniPlayerSwipe({
  axis,
  dx,
  dy,
  velocityY,
}: MiniPlayerSwipeInput): MiniPlayerSwipeAction {
  if (axis === 'horizontal') {
    if (dx <= -MINI_SWIPE_ACTION_DISTANCE) {
      return 'next';
    }
    if (dx >= MINI_SWIPE_ACTION_DISTANCE) {
      return 'previous';
    }
    return 'none';
  }
  if (axis === 'vertical') {
    const dismissed =
      (dy > MINI_SWIPE_DISMISS_DISTANCE &&
        velocityY > -MINI_SWIPE_CANCEL_REVERSE_VELOCITY) ||
      (dy >= MINI_SWIPE_DISMISS_FLING_DISTANCE &&
        velocityY >= MINI_SWIPE_DISMISS_FLING_VELOCITY);
    if (dismissed) {
      return 'dismiss';
    }
    if (dy < -MINI_SWIPE_ACTION_DISTANCE) {
      return 'expand';
    }
  }
  return 'none';
}

export function miniPlayerDragProgress(dx: number, dy: number): number {
  return Math.max(
    0.55,
    1 -
      Math.abs(dx) / (MINI_SWIPE_ACTION_DISTANCE * 4) -
      Math.max(0, dy) / (MINI_SWIPE_DISMISS_DISTANCE * 4),
  );
}
