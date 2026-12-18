/**
 * Shared measurements for the song reading screen. The column is intentionally
 * narrow enough to read like a page from a well-set music book.
 */
export const SONG_PAGE_MAX_WIDTH = 760;

/** Horizontal gutter inside the hero, sheet and top bar on narrow screens. */
export const SONG_PAGE_PADDING = 22;

/** A little more air between the column edge and the text on wide screens. */
export const SONG_PAGE_PADDING_WIDE = 32;

export const TOP_BAR_CONTENT_HEIGHT = 44;
export const TOP_BAR_VERTICAL_PADDING = 8;
export const TOP_BAR_RULE_HEIGHT = 1;

/** Total height of the fixed top bar, including its golden hairline. */
export function getTopBarHeight(topInset: number): number {
  const safeTop = Number.isFinite(topInset) ? Math.max(0, topInset) : 0;
  return safeTop + TOP_BAR_VERTICAL_PADDING * 2 + TOP_BAR_CONTENT_HEIGHT + TOP_BAR_RULE_HEIGHT;
}

/** Minimum viewport width at which the centred, editorial desktop layout is used. */
export const WIDE_LAYOUT_MIN_WIDTH = 900;
