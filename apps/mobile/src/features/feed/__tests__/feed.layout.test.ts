import { calculateFeedCardMetrics } from '@/features/feed/feed.layout';

describe('calculateFeedCardMetrics', () => {
  it('fits two square cards and a peek on a phone', () => {
    const metrics = calculateFeedCardMetrics(390);
    expect(metrics.coverHeight).toBe(149);
    expect(metrics.squareWidth).toBe(149);
    expect(metrics.wideWidth).toBeCloseTo(149 * (16 / 9));
    expect(metrics.textHeight).toBe(42);
  });

  it('clamps narrow viewports so two cards still fit', () => {
    const metrics = calculateFeedCardMetrics(320);
    expect(metrics.coverHeight).toBe(114);
    expect(metrics.squareWidth).toBe(114);
  });

  it('caps cover height on wide screens', () => {
    expect(calculateFeedCardMetrics(700).coverHeight).toBe(200);
  });

  it('falls back to the minimum layout width for invalid input', () => {
    const metrics = calculateFeedCardMetrics(0);
    const expected = calculateFeedCardMetrics(360);
    expect(metrics.coverHeight).toBe(expected.coverHeight);
  });
});
