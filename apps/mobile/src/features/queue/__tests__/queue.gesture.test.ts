import {
  clampQueueSwipeOffset,
  queueDropIndex,
  queueSwipeDirection,
  QUEUE_ROW_STRIDE,
  QUEUE_SWIPE_LIMIT,
  resolveQueueSwipe,
} from '@/features/queue/queue.gesture';

describe('queue gestures', () => {
  it('clamps swipe offsets to the reveal limit', () => {
    expect(clampQueueSwipeOffset(-500)).toBe(-QUEUE_SWIPE_LIMIT);
    expect(clampQueueSwipeOffset(40)).toBe(40);
    expect(clampQueueSwipeOffset(500)).toBe(QUEUE_SWIPE_LIMIT);
  });

  it('reports the reveal direction past a small dead zone', () => {
    expect(queueSwipeDirection(-20)).toBe('remove');
    expect(queueSwipeDirection(20)).toBe('playlist');
    expect(queueSwipeDirection(5)).toBe('none');
    expect(queueSwipeDirection(-5)).toBe('none');
  });

  it('resolves swipe outcomes at the threshold and respects the lock', () => {
    expect(resolveQueueSwipe(-80, false)).toBe('remove');
    expect(resolveQueueSwipe(-80, true)).toBe('none');
    expect(resolveQueueSwipe(-40, false)).toBe('none');
    expect(resolveQueueSwipe(80, false)).toBe('playlist');
    expect(resolveQueueSwipe(80, true)).toBe('playlist');
    expect(resolveQueueSwipe(40, false)).toBe('none');
  });

  it('maps vertical drag distance to a clamped drop index', () => {
    expect(queueDropIndex(1, QUEUE_ROW_STRIDE, 3)).toBe(2);
    expect(queueDropIndex(1, -QUEUE_ROW_STRIDE, 3)).toBe(0);
    expect(queueDropIndex(0, -9999, 3)).toBe(0);
    expect(queueDropIndex(2, 9999, 3)).toBe(2);
    expect(queueDropIndex(0, 0, 0)).toBe(0);
  });
});
