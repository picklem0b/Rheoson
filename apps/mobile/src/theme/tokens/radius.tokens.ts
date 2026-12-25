/** Corner radius scale, named shapes, and segmented-control geometry. */
export const radii = {
  extraSmall: 8,
  small: 12,
  medium: 18,
  large: 24,
  extraLarge: 30,
  hero: 32,
  heroInner: 24,
  statPill: 16,
  listContainer: 28,
  artwork: 12,
  cardCover: 4,
  nowPlayingCard: 18,
  trackRow: 16,
  miniPlayer: 24,
  playerSheet: 28,
  segmentTrack: 14,
  segmentPill: 12,
  segmentPillLabel: 10,
  pill: 999,
  badge: 999,
} as const;

export const segmentedControl = {
  trackPadding: 2,
  touchTarget: 44,
  pillHeight: 36,
} as const;
