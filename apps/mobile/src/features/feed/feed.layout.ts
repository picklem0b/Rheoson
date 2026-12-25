/** Pure card sizing math for the Feed shelf rows, ported from Android CardTokens. */
import { layout } from '@/theme/tokens/layout.tokens';

export interface FeedCardMetrics {
  coverHeight: number;
  squareWidth: number;
  wideWidth: number;
  textHeight: number;
}

/**
 * Calculates card sizes for the current viewport width.
 * Two square cards plus a small third-card peek must fit on phones; square and
 * wide cards share the same cover height so shelf rows stay aligned.
 */
export function calculateFeedCardMetrics(screenWidth: number): FeedCardMetrics {
  const viewportWidth =
    Number.isFinite(screenWidth) && screenWidth > 0
      ? screenWidth
      : layout.minLayoutWidth;
  const fitsTwoCards = Math.max(
    1,
    (viewportWidth -
      layout.feedCardRowReserve -
      layout.feedCardGap * 2 -
      layout.feedCardPeekWidth) /
      2,
  );
  const maxCoverHeight = Math.min(layout.feedCardMaxCoverHeight, fitsTwoCards);
  const minCoverHeight = Math.min(
    layout.feedCardMinCoverHeight,
    maxCoverHeight,
  );
  const rawCoverHeight = viewportWidth * layout.feedCardCoverRatio;
  const coverHeight = Math.max(
    minCoverHeight,
    Math.min(rawCoverHeight, maxCoverHeight),
  );

  return {
    coverHeight,
    squareWidth: coverHeight,
    wideWidth: coverHeight * (16 / 9),
    textHeight: layout.feedCardTextHeight,
  };
}
