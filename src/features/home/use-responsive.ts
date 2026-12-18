import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { layout } from '@/theme/tokens';

/**
 * The mobile editorial width is also the fallback used while static web HTML
 * hydrates. `useSyncExternalStore` lets React render the server snapshot first
 * and switch to the real browser width right after hydration without a
 * hydration mismatch warning.
 */
const FALLBACK_WIDTH = 390;

function subscribeToViewport(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return () => {};
  }
  window.addEventListener('resize', onChange);
  window.addEventListener('orientationchange', onChange);
  return () => {
    window.removeEventListener('resize', onChange);
    window.removeEventListener('orientationchange', onChange);
  };
}

function getViewportWidth(): number {
  if (typeof window === 'undefined' || typeof window.innerWidth !== 'number') return 0;
  return window.innerWidth;
}

function getServerViewportWidth(): number {
  return 0;
}

/** Current viewport width; safe for static rendering and native. */
export function useViewportWidth(): number {
  const { width } = useWindowDimensions();
  const browserWidth = useSyncExternalStore(
    subscribeToViewport,
    getViewportWidth,
    getServerViewportWidth,
  );

  if (Platform.OS === 'web') {
    return browserWidth > 0 ? browserWidth : FALLBACK_WIDTH;
  }
  return width > 0 ? width : FALLBACK_WIDTH;
}

export type HomeLayout = {
  width: number;
  isCompact: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  showChevron: boolean;
  sheetWidth: number | '100%';
  gutter: number;
  sheetOverlap: number;
  sheetRadius: number;

  searchHeight: number;
  showKeyHint: boolean;
  chipHeight: number;
  chipFontSize: number;

  heroEstimatedHeight: number;
  heroTopGap: number;
  heroBottomPad: number;
  heroBrandGap: number;
  heroHeadlineGap: number;
  heroSublineGap: number;
  heroMetaGap: number;
  markSize: number;
  wordmarkSize: number;
  seasonPillHeight: number;
  seasonTextSize: number;
  eyebrowSize: number;
  headlineSize: number;
  headlineLineHeight: number;
  sublineSize: number;
  sublineLineHeight: number;
  metaSize: number;

  sectionTitleSize: number;
  countSize: number;
  headingTopGap: number;
  listTopGap: number;
  chipsTopGap: number;
  rowTitleSize: number;
  rowTitleLineHeight: number;
  rowPaddingVertical: number;
  rowNumberSize: number;
  rowNumberWidth: number;
  rowMetaSize: number;
  rowSnippetSize: number;
  rowSnippetLineHeight: number;

  emptyTitleSize: number;
  emptyBodySize: number;
  buttonHeight: number;
  footerTitleSize: number;
};

/** Breakpoint-aware editorial measurements for the home screen. */
export function createHomeLayout(width: number): HomeLayout {
  const safeWidth = Math.max(260, Math.round(width));
  const isCompact = safeWidth < 360;
  const isTablet = safeWidth >= 768;
  const isDesktop = safeWidth >= 900;

  const headlineSize = isCompact
    ? 40
    : isDesktop
      ? 68
      : isTablet
        ? 56
        : Math.min(48, Math.round(safeWidth * 0.121));
  const headlineLineHeight = isCompact
    ? 45
    : isDesktop
      ? 76
      : isTablet
        ? 63
        : Math.round(headlineSize * 1.12);

  return {
    width: safeWidth,
    isCompact,
    isTablet,
    isDesktop,
    showChevron: safeWidth >= 768,
    sheetWidth: isDesktop ? Math.min(layout.homeWidth, safeWidth - 48) : '100%',
    gutter: isCompact ? 18 : isDesktop ? 52 : isTablet ? 36 : 22,
    sheetOverlap: 30,
    sheetRadius: 36,

    searchHeight: isCompact ? 54 : 58,
    showKeyHint: isDesktop,
    chipHeight: 44,
    chipFontSize: isCompact ? 12.5 : isDesktop ? 13.5 : 13.2,

    heroEstimatedHeight: isDesktop ? 544 : isCompact ? 432 : 452,
    heroTopGap: isCompact ? 12 : isDesktop ? 28 : 14,
    heroBottomPad: isDesktop ? 100 : isCompact ? 82 : 88,
    heroBrandGap: isDesktop ? 52 : isCompact ? 30 : 36,
    heroHeadlineGap: isCompact ? 10 : isDesktop ? 16 : 12,
    heroSublineGap: isDesktop ? 22 : 16,
    heroMetaGap: isDesktop ? 22 : 18,
    markSize: isCompact ? 34 : isDesktop ? 40 : 38,
    wordmarkSize: isCompact ? 20 : isDesktop ? 24 : 22,
    seasonPillHeight: isCompact ? 32 : 34,
    seasonTextSize: isCompact ? 11.5 : isDesktop ? 12.5 : 12,
    eyebrowSize: isCompact ? 9 : isDesktop ? 11 : 10.5,
    headlineSize,
    headlineLineHeight,
    sublineSize: isCompact ? 14.5 : isDesktop ? 16 : 15,
    sublineLineHeight: isCompact ? 23 : isDesktop ? 27 : 24,
    metaSize: isCompact ? 10 : 11,

    sectionTitleSize: isCompact ? 24 : isDesktop ? 31 : 27,
    countSize: isCompact ? 10.5 : isDesktop ? 12 : 11.5,
    headingTopGap: isCompact ? 20 : isDesktop ? 26 : 22,
    listTopGap: isDesktop ? 14 : 10,
    chipsTopGap: isCompact ? 14 : isDesktop ? 18 : 16,
    rowTitleSize: isCompact ? 19.5 : isDesktop ? 23 : 21,
    rowTitleLineHeight: isCompact ? 26 : isDesktop ? 30 : 28,
    rowPaddingVertical: isDesktop ? 18 : 16,
    rowNumberSize: isCompact ? 17 : isDesktop ? 20 : 19,
    rowNumberWidth: isCompact ? 30 : isDesktop ? 42 : 36,
    rowMetaSize: isCompact ? 9.8 : isDesktop ? 11 : 10.5,
    rowSnippetSize: isCompact ? 13.5 : isDesktop ? 15 : 14.5,
    rowSnippetLineHeight: isCompact ? 21 : isDesktop ? 24 : 22,

    emptyTitleSize: isCompact ? 23 : isDesktop ? 28 : 26,
    emptyBodySize: isCompact ? 14 : isDesktop ? 15.5 : 14.5,
    buttonHeight: 48,
    footerTitleSize: isCompact ? 25 : isDesktop ? 31 : 28,
  };
}
