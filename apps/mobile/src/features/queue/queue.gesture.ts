/** Pure swipe and reorder math for queue rows. */
export const QUEUE_SWIPE_THRESHOLD = 72;
export const QUEUE_SWIPE_LIMIT = 116;
export const QUEUE_SWIPE_DIRECTION_MIN = 8;
export const QUEUE_ROW_STRIDE = 74;

export type QueueSwipeDirection = 'none' | 'remove' | 'playlist';
export type QueueSwipeResult = 'none' | 'remove' | 'playlist';

export function clampQueueSwipeOffset(dx: number): number {
  return Math.max(-QUEUE_SWIPE_LIMIT, Math.min(QUEUE_SWIPE_LIMIT, dx));
}

export function queueSwipeDirection(dx: number): QueueSwipeDirection {
  if (dx < -QUEUE_SWIPE_DIRECTION_MIN) {
    return 'remove';
  }
  if (dx > QUEUE_SWIPE_DIRECTION_MIN) {
    return 'playlist';
  }
  return 'none';
}

export function resolveQueueSwipe(dx: number, locked: boolean): QueueSwipeResult {
  if (!locked && dx <= -QUEUE_SWIPE_THRESHOLD) {
    return 'remove';
  }
  if (dx >= QUEUE_SWIPE_THRESHOLD) {
    return 'playlist';
  }
  return 'none';
}

export function queueDropIndex(
  index: number,
  dy: number,
  count: number,
  stride: number = QUEUE_ROW_STRIDE,
): number {
  if (count <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(count - 1, index + Math.round(dy / stride)));
}
