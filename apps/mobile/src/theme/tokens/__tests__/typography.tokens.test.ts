import {
  BOLD_FONT_BOOST,
  MAX_FONT_SCALE,
  MIN_TEXT_SIZE,
  fontWeightFor,
  typography,
} from '@/theme/tokens/typography.tokens';
import {
  durations,
  pressScale,
  springConfig,
  springDamping,
  springs,
} from '@/theme/tokens/motion.tokens';

describe('typography tokens', () => {
  it('defines all 15 Figtree roles', () => {
    expect(Object.keys(typography.scale)).toHaveLength(15);
    expect(typography.fontFamily).toBe('Figtree');
    expect(BOLD_FONT_BOOST).toBe(120);
    expect(MAX_FONT_SCALE).toBe(1.3);
  });

  it('keeps every role at or above the minimum size and 1.25x line height', () => {
    for (const token of Object.values(typography.scale)) {
      expect(token.fontSize).toBeGreaterThanOrEqual(MIN_TEXT_SIZE);
      expect(token.lineHeight).toBeGreaterThanOrEqual(token.fontSize * 1.25);
    }
  });

  it('maps weights to RN font weight tokens', () => {
    expect(fontWeightFor(400)).toBe('400');
    expect(fontWeightFor(560)).toBe('500');
    expect(fontWeightFor(650)).toBe('600');
    expect(fontWeightFor(760)).toBe('700');
    expect(fontWeightFor(1200)).toBe('900');
  });
});

describe('motion tokens', () => {
  it('exposes the documented durations and press scale', () => {
    expect(durations).toEqual({
      quick: 160,
      standard: 300,
      emphasized: 440,
      shimmer: 1300,
    });
    expect(pressScale).toBe(0.96);
  });

  it('keeps effect springs critically damped', () => {
    expect(springs.effectsFast.dampingRatio).toBe(1);
    expect(springs.effectsDefault.dampingRatio).toBe(1);
    expect(springs.effectsSlow.dampingRatio).toBe(1);
  });

  it('converts a damping ratio and stiffness into a Reanimated spring config', () => {
    const config = springConfig(springs.spatialFast);
    expect(config.mass).toBe(1);
    expect(config.stiffness).toBe(1400);
    expect(config.damping).toBeCloseTo(springDamping(springs.spatialFast));
  });
});
