import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

let reducedMotion = false;
let initialized = false;
let teardown: (() => void) | null = null;
const listeners = new Set<() => void>();

function emit(nextValue: boolean): void {
  if (reducedMotion === nextValue) return;
  reducedMotion = nextValue;
  listeners.forEach((listener) => listener());
}

function initialize(): void {
  if (initialized) return;
  initialized = true;

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => emit(event.matches);
    mediaQuery.addEventListener?.('change', handleChange);
    teardown = () => mediaQuery.removeEventListener?.('change', handleChange);
    emit(mediaQuery.matches);
    return;
  }

  AccessibilityInfo.isReduceMotionEnabled()
    .then((enabled) => {
      if (initialized) emit(enabled);
    })
    .catch(() => {});

  const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
    if (initialized) emit(enabled);
  });
  teardown = () => subscription.remove();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  initialize();

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      teardown?.();
      teardown = null;
      initialized = false;
    }
  };
}

function getSnapshot(): boolean {
  return reducedMotion;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Respects the operating system's "reduce motion" preference without a
 * setState-in-effect cascade. Decorative animation components use this to fall
 * back to a calm, static composition. On the web the server snapshot is always
 * `false`; React re-reads the real preference immediately after subscribing.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
