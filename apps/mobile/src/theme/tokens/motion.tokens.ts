/** Durations, spring presets, easings, press scale, and Reanimated spring helpers. */
export const durations = {
  quick: 160,
  standard: 300,
  emphasized: 440,
  shimmer: 1300,
} as const;

export interface SpringPreset {
  dampingRatio: number;
  stiffness: number;
}

export const springs = {
  spatialFast: { dampingRatio: 0.9, stiffness: 1400 },
  spatialDefault: { dampingRatio: 0.88, stiffness: 650 },
  spatialSlow: { dampingRatio: 0.9, stiffness: 400 },
  effectsFast: { dampingRatio: 1, stiffness: 1500 },
  effectsDefault: { dampingRatio: 1, stiffness: 700 },
  effectsSlow: { dampingRatio: 1, stiffness: 400 },
  playerSheetOpen: { dampingRatio: 0.9, stiffness: 420 },
  playerSheetClose: { dampingRatio: 0.92, stiffness: 480 },
  glassPress: { dampingRatio: 0.5, stiffness: 300 },
  playPauseScale: { dampingRatio: 0.55, stiffness: 420 },
  playPauseSpin: { dampingRatio: 0.62, stiffness: 460 },
} as const satisfies Record<string, SpringPreset>;

export type SpringTokenName = keyof typeof springs;

export const easings = {
  editorialOut: [0.16, 1, 0.3, 1],
  editorialSettle: [0.22, 1, 0.36, 1],
  slideNav: [0.2, 0, 0, 1],
  lyricGlide: [0.41, 0, 0.12, 0.99],
} as const;

export const pressScale = 0.96;

export function springDamping(spring: SpringPreset): number {
  return 2 * spring.dampingRatio * Math.sqrt(spring.stiffness);
}

export function springConfig(spring: SpringPreset) {
  return {
    mass: 1,
    stiffness: spring.stiffness,
    damping: springDamping(spring),
  };
}

export const motion = {
  durations,
  springs,
  easings,
  pressScale,
} as const;
