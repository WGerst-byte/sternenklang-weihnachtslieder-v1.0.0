import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme/tokens';

type FocusRingProps = {
  visible: boolean;
  /** Border radius of the ring; defaults to a pill. */
  radius?: number;
  /** Distance the ring sits outside the element, in px (negative grows outward). */
  inset?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * A crisp, token-coloured keyboard focus ring that works on both web and
 * native. It is rendered as a sibling layer so toggling focus never shifts
 * layout, and it never intercepts pointer events.
 */
export function FocusRing({
  visible,
  radius = 999,
  inset = -4,
  color = colors.gold,
  style,
}: FocusRingProps) {
  if (!visible) return null;

  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.ring,
        {
          borderColor: color,
          borderRadius: radius,
          bottom: inset,
          left: inset,
          right: inset,
          top: inset,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  ring: {
    borderWidth: 2,
    position: 'absolute',
    zIndex: 5,
  },
});
