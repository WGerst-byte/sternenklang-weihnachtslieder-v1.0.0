import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors } from '@/theme/tokens';

const EIGHT_POINT_STAR =
  'M12 0l2.1 7.6L20.4 3.6l-4 6.3L24 12l-7.6 2.1 4 6.3-6.3-4L12 24l-2.1-7.6L3.6 20.4l4-6.3L0 12l7.6-2.1-4-6.3 6.3 4L12 0Z';
const FOUR_POINT_STAR =
  'M12 0c.8 7.2 4.8 11.2 12 12-7.2.8-11.2 4.8-12 12-.8-7.2-4.8-11.2-12-12 7.2-.8 11.2-4.8 12-12Z';

type HeroOrnamentProps = {
  size?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * A restrained winter constellation for the hero: one luminous eight-point
 * star, fine orbit rings and a few quiet sparkles. Entirely decorative and
 * never interactive.
 */
export function HeroOrnament({ size = 108, style }: HeroOrnamentProps) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: size, height: size }, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Circle
          cx={64}
          cy={58}
          r={40}
          fill="none"
          stroke={colors.gold}
          strokeOpacity={0.3}
          strokeWidth={0.9}
        />
        <Circle
          cx={64}
          cy={58}
          r={52}
          fill="none"
          stroke={colors.gold}
          strokeOpacity={0.16}
          strokeWidth={0.9}
          strokeDasharray="1.5 6.5"
        />

        <G transform="translate(64 58) scale(2.55) translate(-12 -12)">
          <Path d={EIGHT_POINT_STAR} fill={colors.goldBright} />
        </G>
        <G transform="translate(103 20) scale(0.74) translate(-12 -12)">
          <Path d={FOUR_POINT_STAR} fill={colors.gold} opacity={0.9} />
        </G>
        <G transform="translate(22 96) scale(0.5) translate(-12 -12)">
          <Path d={FOUR_POINT_STAR} fill={colors.gold} opacity={0.7} />
        </G>
        <G transform="translate(105 91) scale(0.4) translate(-12 -12)">
          <Path d={FOUR_POINT_STAR} fill={colors.goldBright} opacity={0.7} />
        </G>
        <Circle cx={17} cy={30} r={1.4} fill={colors.gold} opacity={0.6} />
        <Circle cx={113} cy={56} r={1.2} fill={colors.gold} opacity={0.5} />
      </Svg>
    </View>
  );
}
