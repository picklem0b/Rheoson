import {
  miniPlayerDragAxis,
  miniPlayerDragProgress,
  resolveMiniPlayerSwipe,
} from '@/features/player/miniPlayer.gesture';

describe('miniPlayer.gesture', () => {
  it('locks to the dominant drag axis', () => {
    expect(miniPlayerDragAxis(30, 10)).toBe('horizontal');
    expect(miniPlayerDragAxis(10, 30)).toBe('vertical');
    expect(miniPlayerDragAxis(10, 10)).toBe('vertical');
  });

  it('resolves horizontal swipes into next and previous', () => {
    expect(
      resolveMiniPlayerSwipe({
        axis: 'horizontal',
        dx: -80,
        dy: 0,
        velocityY: 0,
      }),
    ).toBe('next');
    expect(
      resolveMiniPlayerSwipe({
        axis: 'horizontal',
        dx: 80,
        dy: 0,
        velocityY: 0,
      }),
    ).toBe('previous');
    expect(
      resolveMiniPlayerSwipe({
        axis: 'horizontal',
        dx: -20,
        dy: 0,
        velocityY: 0,
      }),
    ).toBe('none');
  });

  it('resolves vertical swipes into dismiss and expand', () => {
    expect(
      resolveMiniPlayerSwipe({
        axis: 'vertical',
        dx: 0,
        dy: 30,
        velocityY: 0,
      }),
    ).toBe('dismiss');
    expect(
      resolveMiniPlayerSwipe({
        axis: 'vertical',
        dx: 0,
        dy: 16,
        velocityY: 0.4,
      }),
    ).toBe('dismiss');
    expect(
      resolveMiniPlayerSwipe({
        axis: 'vertical',
        dx: 0,
        dy: 30,
        velocityY: -0.5,
      }),
    ).toBe('none');
    expect(
      resolveMiniPlayerSwipe({
        axis: 'vertical',
        dx: 0,
        dy: -80,
        velocityY: 0,
      }),
    ).toBe('expand');
    expect(
      resolveMiniPlayerSwipe({
        axis: 'vertical',
        dx: 0,
        dy: -20,
        velocityY: 0,
      }),
    ).toBe('none');
    expect(
      resolveMiniPlayerSwipe({
        axis: 'none',
        dx: 0,
        dy: 0,
        velocityY: 0,
      }),
    ).toBe('none');
  });

  it('fades the card while dragging and keeps a readable floor', () => {
    expect(miniPlayerDragProgress(0, 0)).toBe(1);
    expect(miniPlayerDragProgress(-72, 0)).toBeCloseTo(0.75);
    expect(miniPlayerDragProgress(0, 24)).toBeCloseTo(0.75);
    expect(miniPlayerDragProgress(-400, 400)).toBe(0.55);
  });
});
