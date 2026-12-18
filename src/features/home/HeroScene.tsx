import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { colors } from '@/theme/tokens';

type HeroSceneProps = {
  width: number;
  height: number;
  starX: number;
  starY: number;
  starRadius: number;
  isDesktop: boolean;
  isCompact: boolean;
};

type FirSpec = { x: number; h: number };
type SparkleSpec = { x: number; y: number; size: number; opacity: number };

const MOBILE_NEAR_FIRS: readonly FirSpec[] = [
  { x: 0.012, h: 0.84 },
  { x: 0.072, h: 1.0 },
  { x: 0.148, h: 0.72 },
  { x: 0.212, h: 0.46 },
  { x: 0.79, h: 0.52 },
  { x: 0.845, h: 0.8 },
  { x: 0.915, h: 0.96 },
  { x: 0.985, h: 0.8 },
];

const MOBILE_FAR_FIRS: readonly FirSpec[] = [
  { x: 0.03, h: 0.9 },
  { x: 0.1, h: 1.0 },
  { x: 0.175, h: 0.8 },
  { x: 0.25, h: 0.66 },
  { x: 0.33, h: 0.58 },
  { x: 0.42, h: 0.5 },
  { x: 0.58, h: 0.5 },
  { x: 0.67, h: 0.58 },
  { x: 0.75, h: 0.66 },
  { x: 0.82, h: 0.8 },
  { x: 0.9, h: 0.92 },
  { x: 0.97, h: 1.0 },
];

const DESKTOP_NEAR_FIRS: readonly FirSpec[] = [
  { x: 0.008, h: 0.82 },
  { x: 0.038, h: 0.96 },
  { x: 0.072, h: 1.0 },
  { x: 0.108, h: 0.82 },
  { x: 0.15, h: 0.62 },
  { x: 0.87, h: 0.68 },
  { x: 0.905, h: 0.9 },
  { x: 0.94, h: 1.0 },
  { x: 0.972, h: 0.9 },
  { x: 0.996, h: 0.78 },
];

const DESKTOP_FAR_FIRS: readonly FirSpec[] = [
  { x: 0.02, h: 0.72 },
  { x: 0.06, h: 0.86 },
  { x: 0.1, h: 0.72 },
  { x: 0.135, h: 0.58 },
  { x: 0.185, h: 0.5 },
  { x: 0.24, h: 0.44 },
  { x: 0.3, h: 0.4 },
  { x: 0.36, h: 0.36 },
  { x: 0.44, h: 0.32 },
  { x: 0.52, h: 0.3 },
  { x: 0.6, h: 0.32 },
  { x: 0.67, h: 0.38 },
  { x: 0.74, h: 0.44 },
  { x: 0.8, h: 0.52 },
  { x: 0.845, h: 0.6 },
  { x: 0.885, h: 0.68 },
];

const MOBILE_SPARKLES: readonly SparkleSpec[] = [
  { x: 0.09, y: 0.12, size: 6, opacity: 0.64 },
  { x: 0.52, y: 0.15, size: 4.5, opacity: 0.55 },
  { x: 0.92, y: 0.44, size: 6, opacity: 0.58 },
  { x: 0.055, y: 0.55, size: 5, opacity: 0.46 },
];

const DESKTOP_SPARKLES: readonly SparkleSpec[] = [
  { x: 0.07, y: 0.24, size: 9, opacity: 0.72 },
  { x: 0.15, y: 0.55, size: 6, opacity: 0.5 },
  { x: 0.32, y: 0.13, size: 7, opacity: 0.62 },
  { x: 0.44, y: 0.3, size: 6, opacity: 0.5 },
  { x: 0.52, y: 0.08, size: 8, opacity: 0.58 },
  { x: 0.68, y: 0.38, size: 5, opacity: 0.45 },
  { x: 0.9, y: 0.56, size: 7, opacity: 0.56 },
];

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

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** A slender four-point glint with softly concave sides. */
function glintPath(cx: number, cy: number, long: number, short: number): string {
  const pinch = 0.2;
  return [
    `M${round(cx)} ${round(cy - long)}`,
    `Q${round(cx + short * pinch)} ${round(cy - short * pinch)} ${round(cx + short)} ${round(cy)}`,
    `Q${round(cx + short * pinch)} ${round(cy + short * pinch)} ${round(cx)} ${round(cy + long)}`,
    `Q${round(cx - short * pinch)} ${round(cy + short * pinch)} ${round(cx - short)} ${round(cy)}`,
    `Q${round(cx - short * pinch)} ${round(cy - short * pinch)} ${round(cx)} ${round(cy - long)}`,
    'Z',
  ].join(' ');
}

/** Eight-point Christmas star with long vertical rays and shorter side rays. */
function eightPointStarPath(cx: number, cy: number, radius: number): string {
  const outerRatios = [1, 0.56, 0.72, 0.56, 1, 0.56, 0.72, 0.56];
  const innerRatio = 0.155;
  const parts: string[] = [];

  for (let index = 0; index < 8; index += 1) {
    const outerAngle = -Math.PI / 2 + (index * Math.PI) / 4;
    const outerRadius = radius * outerRatios[index];
    parts.push(
      `${index === 0 ? 'M' : 'L'}${round(cx + Math.cos(outerAngle) * outerRadius)} ${round(
        cy + Math.sin(outerAngle) * outerRadius,
      )}`,
    );
    const innerAngle = outerAngle + Math.PI / 8;
    parts.push(
      `L${round(cx + Math.cos(innerAngle) * radius * innerRatio)} ${round(
        cy + Math.sin(innerAngle) * radius * innerRatio,
      )}`,
    );
  }

  return `${parts.join(' ')} Z`;
}

/** A tiered fir silhouette, from apex down to the hidden base below the fold. */
function firPath(cx: number, baseY: number, height: number, width: number): string {
  const top = baseY - height;
  const x = (fraction: number) => round(cx + width * fraction);
  const y = (fraction: number) => round(top + height * fraction);

  return [
    `M${x(0)} ${y(0)}`,
    `Q${x(0.1)} ${y(0.16)} ${x(0.19)} ${y(0.37)}`,
    `Q${x(0.14)} ${y(0.41)} ${x(0.085)} ${y(0.34)}`,
    `Q${x(0.22)} ${y(0.5)} ${x(0.32)} ${y(0.66)}`,
    `Q${x(0.24)} ${y(0.7)} ${x(0.15)} ${y(0.62)}`,
    `Q${x(0.38)} ${y(0.79)} ${x(0.5)} ${y(0.94)}`,
    `Q${x(0.31)} ${y(0.985)} ${x(0.08)} ${y(0.915)}`,
    `L${x(0.06)} ${y(1)}`,
    `L${x(-0.06)} ${y(1)}`,
    `L${x(-0.08)} ${y(0.915)}`,
    `Q${x(-0.31)} ${y(0.985)} ${x(-0.5)} ${y(0.94)}`,
    `Q${x(-0.38)} ${y(0.79)} ${x(-0.15)} ${y(0.62)}`,
    `Q${x(-0.24)} ${y(0.7)} ${x(-0.32)} ${y(0.66)}`,
    `Q${x(-0.22)} ${y(0.5)} ${x(-0.085)} ${y(0.34)}`,
    `Q${x(-0.14)} ${y(0.41)} ${x(-0.19)} ${y(0.37)}`,
    `Q${x(-0.1)} ${y(0.16)} ${x(0)} ${y(0)}`,
    'Z',
  ].join(' ');
}

function buildStars(width: number, height: number, count: number) {
  const random = mulberry32(2412);
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    x: round(random() * width),
    y: round(random() * height * 0.86),
    radius: round(0.6 + random() * 1.5),
    opacity: round(0.14 + random() * 0.46),
    gold: random() > 0.68,
  }));
}

/**
 * The hand-composed winter sky behind the hero copy: a luminous eight-point
 * star with a warm halo and quiet orbit rings, scattered snow-stars and two
 * layers of fir silhouettes along the lower edge. Purely decorative.
 */
export function HeroScene({
  width,
  height,
  starX,
  starY,
  starRadius,
  isDesktop,
  isCompact,
}: HeroSceneProps) {
  if (width <= 0 || height <= 0) return null;

  const stars = buildStars(width, height, isDesktop ? 46 : isCompact ? 18 : 24);
  const sparkles = isDesktop ? DESKTOP_SPARKLES : MOBILE_SPARKLES;
  const nearFirs = isDesktop ? DESKTOP_NEAR_FIRS : MOBILE_NEAR_FIRS;
  const farFirs = isDesktop ? DESKTOP_FAR_FIRS : MOBILE_FAR_FIRS;
  const nearMaxHeight = isDesktop ? 212 : 172;
  const farMaxHeight = isDesktop ? 164 : 142;
  const baseY = height + 12;
  const firWidthFactor = 0.58;

  const starPath = eightPointStarPath(starX, starY, starRadius);
  const outerFlare = eightPointStarPath(starX, starY, starRadius * 1.34);
  const mainGlint = glintPath(starX, starY, starRadius * 0.88, starRadius * 0.19);
  const crossGlint = glintPath(starX, starY, starRadius * 0.5, starRadius * 0.11);

  const hillPath = [
    `M0 ${round(height)}`,
    `L0 ${round(height - 32)}`,
    `C${round(width * 0.16)} ${round(height - 48)} ${round(width * 0.32)} ${round(height - 22)} ${round(
      width * 0.5,
    )} ${round(height - 32)}`,
    `C${round(width * 0.68)} ${round(height - 42)} ${round(width * 0.84)} ${round(height - 24)} ${round(
      width,
    )} ${round(height - 38)}`,
    `L${round(width)} ${round(height)}`,
    'Z',
  ].join(' ');

  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.layer}
    >
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <RadialGradient id="hero-halo-wide" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={colors.goldBright} stopOpacity={0.3} />
            <Stop offset="0.36" stopColor={colors.gold} stopOpacity={0.13} />
            <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="hero-halo-core" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={colors.paper} stopOpacity={0.62} />
            <Stop offset="0.42" stopColor={colors.goldBright} stopOpacity={0.34} />
            <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="hero-star-fill" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={colors.paper} />
            <Stop offset="0.3" stopColor={colors.goldBright} />
            <Stop offset="0.76" stopColor={colors.gold} />
            <Stop offset="1" stopColor={colors.goldSoft} />
          </RadialGradient>
        </Defs>

        {/* Broad, quiet glow behind the star. */}
        <Circle cx={starX} cy={starY} r={starRadius * 5.2} fill="url(#hero-halo-wide)" />
        <Circle cx={starX} cy={starY} r={starRadius * 2.6} fill="url(#hero-halo-core)" />

        {/* Dotted orbit and a long, tilted ring. */}
        <Circle
          cx={starX}
          cy={starY}
          r={starRadius * 1.82}
          fill="none"
          stroke={colors.gold}
          strokeDasharray="1.5 8"
          strokeLinecap="round"
          strokeOpacity={0.34}
          strokeWidth={1.2}
        />
        <Ellipse
          cx={starX}
          cy={starY}
          rx={starRadius * 3.7}
          ry={starRadius * 1.35}
          fill="none"
          stroke={colors.gold}
          strokeOpacity={0.13}
          strokeWidth={1}
          transform={`rotate(-22 ${starX} ${starY})`}
        />
        <Ellipse
          cx={starX}
          cy={starY}
          rx={starRadius * 3.7}
          ry={starRadius * 1.35}
          fill="none"
          stroke={colors.goldBright}
          strokeDasharray={`${round(starRadius * 0.9)} ${round(starRadius * 7)}`}
          strokeLinecap="round"
          strokeOpacity={0.3}
          strokeWidth={1.3}
          transform={`rotate(-22 ${starX} ${starY})`}
        />

        {/* Fine star field. */}
        <G>
          {stars.map((star) => (
            <Circle
              key={`star-${star.id}`}
              cx={star.x}
              cy={star.y}
              r={star.radius}
              fill={star.gold ? colors.goldBright : colors.mist}
              opacity={star.opacity}
            />
          ))}
        </G>

        {/* A few deliberate four-point sparkles. */}
        <G>
          {sparkles.map((sparkle, index) => {
            const cx = sparkle.x * width;
            const cy = sparkle.y * height;
            return (
              <Path
                key={`sparkle-${index}`}
                d={glintPath(cx, cy, sparkle.size, sparkle.size * 0.62)}
                fill={index % 3 === 0 ? colors.paper : colors.goldBright}
                opacity={sparkle.opacity}
              />
            );
          })}
        </G>

        {/* The Christmas star itself: a faint outer flare, gold body, bright glint. */}
        <G>
          <Path
            d={outerFlare}
            fill={colors.gold}
            opacity={0.16}
            transform={`rotate(22.5 ${starX} ${starY})`}
          />
          <Path d={starPath} fill="url(#hero-star-fill)" />
          <Path
            d={crossGlint}
            fill={colors.goldBright}
            opacity={0.85}
            transform={`rotate(45 ${starX} ${starY})`}
          />
          <Path d={mainGlint} fill={colors.paper} opacity={0.92} />
          <Circle cx={starX} cy={starY} r={starRadius * 0.075} fill={colors.paper} />
          <Circle
            cx={starX}
            cy={starY}
            r={starRadius * 0.17}
            fill={colors.goldBright}
            opacity={0.34}
          />
        </G>

        {/* Forest horizon, two depths deep. */}
        <Path d={hillPath} fill={colors.night} opacity={0.78} />
        <G>
          {farFirs.map((fir, index) => {
            const treeHeight = farMaxHeight * fir.h;
            return (
              <Path
                key={`far-fir-${index}`}
                d={firPath(fir.x * width, baseY, treeHeight, treeHeight * firWidthFactor)}
                fill={colors.pine}
                opacity={0.92}
              />
            );
          })}
        </G>
        <G>
          {nearFirs.map((fir, index) => {
            const treeHeight = nearMaxHeight * fir.h;
            return (
              <Path
                key={`near-fir-${index}`}
                d={firPath(fir.x * width, baseY, treeHeight, treeHeight * firWidthFactor)}
                fill={colors.night}
                opacity={0.97}
              />
            );
          })}
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
  },
});
