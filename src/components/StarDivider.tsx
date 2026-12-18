import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { FourPointStar } from '@/components/StarGlyph';
import { colors } from '@/theme/tokens';

type StarDividerProps = {
  color?: string;
  lineColor?: string;
  width?: number;
  style?: StyleProp<ViewStyle>;
};

/** A hairline rule broken by a small gold sparkle. */
export function StarDivider({
  color = colors.gold,
  lineColor = colors.goldLine,
  width = 116,
  style,
}: StarDividerProps) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.row, { width }, style]}>
      <View style={[styles.line, { backgroundColor: lineColor }]} />
      <FourPointStar size={11} color={color} />
      <View style={[styles.line, { backgroundColor: lineColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    minHeight: 1,
    opacity: 0.85,
  },
});
