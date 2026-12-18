import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { WIDE_LAYOUT_MIN_WIDTH } from './song-layout';

/**
 * The editorial width used while the static web HTML is hydrating. It is
 * narrow on purpose, so server markup and the first client render agree.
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

/**
 * Current viewport width, safe for static rendering and native. The server
 * snapshot is the narrow fallback so SSR markup stays deterministic.
 */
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

/**
 * True when the centred desktop composition should be used. `useSyncExternalStore`
 * lets React render the server snapshot first and switch to the real browser
 * width right after hydration – no `setState` in an effect and no hydration
 * mismatch.
 */
export function useIsWideLayout(): boolean {
  return useViewportWidth() >= WIDE_LAYOUT_MIN_WIDTH;
}
