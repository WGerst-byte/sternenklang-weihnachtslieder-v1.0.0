import { Check, Info } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { colors, fonts, radii, shadows } from '@/theme/tokens';

export type ToastTone = 'success' | 'warning';

export type ToastMessage = {
  /** Monotonic id so repeated messages restart the timer and animation. */
  id: number;
  text: string;
  tone: ToastTone;
};

type SongToastProps = {
  toast: ToastMessage | null;
  bottomInset: number;
  onDismiss: (id: number) => void;
};

/** How long the pill stays fully visible before it starts fading out. */
const HOLD_MS = 2000;
const FADE_MS = 200;

const NATIVE_DRIVER = Platform.OS !== 'web';

/**
 * A small floating confirmation pill. It fades in near the bottom of the
 * screen, announces itself to assistive technology and dismisses itself after
 * roughly two seconds. It never blocks touches and never opens an alert.
 */
export function SongToast({ toast, bottomInset, onDismiss }: SongToastProps) {
  const reducedMotion = useReducedMotion();
  // Animated values are stable, render-safe state – no refs read during render.
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(8));

  useEffect(() => {
    if (!toast) return undefined;
    let cancelled = false;

    opacity.stopAnimation();
    translateY.stopAnimation();

    if (reducedMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
    } else {
      opacity.setValue(0);
      translateY.setValue(8);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: NATIVE_DRIVER,
        }),
      ]).start();
    }

    const hideTimer = setTimeout(() => {
      if (cancelled) return;

      if (reducedMotion) {
        onDismiss(toast.id);
        return;
      }

      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: FADE_MS,
          easing: Easing.in(Easing.quad),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(translateY, {
          toValue: 6,
          duration: FADE_MS,
          easing: Easing.in(Easing.quad),
          useNativeDriver: NATIVE_DRIVER,
        }),
      ]).start(({ finished }) => {
        if (finished && !cancelled) onDismiss(toast.id);
      });
    }, HOLD_MS);

    return () => {
      cancelled = true;
      clearTimeout(hideTimer);
    };
  }, [toast, reducedMotion, onDismiss, opacity, translateY]);

  if (!toast) return null;

  const Icon = toast.tone === 'warning' ? Info : Check;

  return (
    <View pointerEvents="none" style={[styles.host, { bottom: bottomInset + 22 }]}>
      <Animated.View
        testID="toast"
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.pill, { opacity, transform: [{ translateY }] }]}
      >
        <View style={[styles.iconWrap, toast.tone === 'warning' && styles.iconWrapWarning]}>
          <Icon
            size={13}
            color={toast.tone === 'warning' ? colors.berrySoft : colors.gold}
            strokeWidth={2.6}
          />
        </View>
        <Text style={styles.text}>{toast.text}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 40,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 9,
    maxWidth: '100%',
    paddingVertical: 9,
    paddingLeft: 10,
    paddingRight: 17,
    backgroundColor: colors.ink,
    borderWidth: 1,
    borderColor: 'rgba(231, 183, 92, 0.36)',
    borderRadius: radii.pill,
    ...shadows.floating,
  },
  iconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(231, 183, 92, 0.16)',
  },
  iconWrapWarning: {
    backgroundColor: 'rgba(180, 65, 50, 0.3)',
  },
  text: {
    flexShrink: 1,
    color: colors.cream,
    fontFamily: fonts.uiMedium,
    fontSize: 13.5,
    lineHeight: 19,
    letterSpacing: 0.2,
  },
});
