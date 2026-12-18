import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme/tokens';

type FourPointStarProps = {
  size?: number;
  color?: string;
  opacity?: number;
};

/** A small, softly concave four-point sparkle used throughout the UI. */
export function FourPointStar({
  size = 14,
  color = colors.gold,
  opacity = 1,
}: FourPointStarProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" opacity={opacity}>
      <Path
        d="M12 0c.8 7.2 4.8 11.2 12 12-7.2.8-11.2 4.8-12 12-.8-7.2-4.8-11.2-12-12 7.2-.8 11.2-4.8 12-12Z"
        fill={color}
      />
    </Svg>
  );
}

type EightPointStarProps = {
  size?: number;
  color?: string;
  opacity?: number;
};

/** A classic eight-point Christmas star; useful for quiet decorative accents. */
export function EightPointStar({
  size = 24,
  color = colors.gold,
  opacity = 1,
}: EightPointStarProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" opacity={opacity}>
      <Path
        d="M12 0l2.1 7.6L20.4 3.6l-4 6.3L24 12l-7.6 2.1 4 6.3-6.3-4L12 24l-2.1-7.6L3.6 20.4l4-6.3L0 12l7.6-2.1-4-6.3 6.3 4L12 0Z"
        fill={color}
      />
    </Svg>
  );
}
