import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { colors } from '@/theme/tokens';

type SnowfallProps = {
  /** Number of drifting flakes on larger screens (scaled down on narrow screens). */
  count?: number;
  opacity?: number;
};

type Flake = {
  x: number; // 0..1
  size: number;
  opacity: number;
  duration: number;
  delay: number;
  drift: number; // total horizontal sway in px
  shape: 'dot' | 'diamond';
  phase: number;
};

/** Deterministic pseudo-random generator so flakes do not reshuffle on rerender. */
function mulberry32(seed: number): () => number {
  let value = seed;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function createFlakes(count: number): Flake[] {
  const random = mulberry32(2612);
  return Array.from({ length: count }, (_, index) => {
    const size = 2 + Math.round(random() * 4);
    return {
      x: random(),
      size: index % 7 === 0 ? size + 1 : size,
      opacity: 0.22 + random() * 0.46,
      duration: 7600 + Math.round(random() * 7800),
      delay: Math.round(random() * 4500),
      drift: 18 + Math.round(random() * 42),
      shape: index % 5 === 0 ? 'diamond' : 'dot',
      phase: 0,
    };
  });
}

/**
 * Quiet, GPU-friendly snowfall. It animates only transform and opacity and
 * becomes a static star field when the user prefers reduced motion.
 */
export function Snowfall({ count = 22, opacity = 1 }: SnowfallProps) {
  const reducedMotion = useReducedMotion();
  const [box, setBox] = useState({ width: 0, height: 700 });
  const flakes = useMemo(() => createFlakes(count), [count]);
  const values = useMemo(() => flakes.map(() => new Animated.Value(0)), [flakes]);

  useEffect(() => {
    if (reducedMotion || box.width === 0) return undefined;

    const animations = flakes.map((flake, index) => {
      const value = values[index];
      value.setValue(0);
      const loop = Animated.loop(
        Animated.sequence([
          Animated.delay(flake.delay),
          Animated.timing(value, {
            toValue: 1,
            duration: flake.duration,
            easing: Easing.linear,
            useNativeDriver: Platform.OS !== 'web',
            isInteraction: false,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 0,
            useNativeDriver: Platform.OS !== 'web',
            isInteraction: false,
          }),
        ]),
      );
      loop.start();
      return loop;
    });

    return () => {
      animations.forEach((animation) => animation.stop());
    };
  }, [box.height, box.width, flakes, reducedMotion, values]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (Math.abs(width - box.width) > 1 || Math.abs(height - box.height) > 1) {
      setBox({ width, height });
    }
  };

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={handleLayout}
      style={[StyleSheet.absoluteFill, styles.layer, { opacity }]}
    >
      {reducedMotion
        ? flakes.slice(0, 10).map((flake, index) => (
            <View
              key={`still-${index}`}
              style={[
                styles.dot,
                {
                  backgroundColor: colors.cream,
                  height: flake.shape === 'diamond' ? flake.size - 1 : flake.size,
                  left: `${flake.x * 100}%`,
                  opacity: flake.opacity * 0.7,
                  top: `${(index * 37 + 9) % 92}%`,
                  width: flake.shape === 'diamond' ? flake.size - 1 : flake.size,
                },
              ]}
            />
          ))
        : flakes.map((flake, index) => {
            const value = values[index];
            const travel = box.height + 80;
            const translateY = value.interpolate({
              inputRange: [0, 1],
              outputRange: [-24, travel],
            });
            const translateX = value.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0, flake.drift, 0],
            });
            const rotate = value.interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', '180deg'],
            });

            return (
              <Animated.View
                key={`flake-${index}`}
                style={[
                  styles.flake,
                  {
                    backgroundColor: colors.cream,
                    height: flake.size,
                    left: flake.x * Math.max(box.width, 1) - flake.size,
                    opacity: value.interpolate({
                      inputRange: [0, 0.08, 0.88, 1],
                      outputRange: [0, flake.opacity, flake.opacity, 0],
                    }),
                    transform: [{ translateY }, { translateX }, { rotate }],
                    width: flake.size,
                  },
                  flake.shape === 'diamond' && { borderRadius: 1 },
                ]}
              />
            );
          })}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    overflow: 'hidden',
  },
  flake: {
    borderRadius: 99,
    position: 'absolute',
    top: 0,
  },
  dot: {
    borderRadius: 99,
    position: 'absolute',
  },
});
