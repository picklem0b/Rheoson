/** 4 dp-based spacing scale used by layout tokens and components. */
export const spacing = {
  0: 0,
  1: 2,
  2: 4,
  3: 8,
  4: 12,
  5: 16,
  6: 20,
  7: 24,
  8: 32,
  9: 40,
} as const;

export type SpacingToken = keyof typeof spacing;
