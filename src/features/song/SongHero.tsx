import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, Text, View, type TextStyle } from 'react-native';

import { Snowfall } from '@/components/Snowfall';
import { FourPointStar } from '@/components/StarGlyph';
import type { Song } from '@/data/songs';
import { getCategoryLabels } from '@/lib/songs';
import { fonts, colors } from '@/theme/tokens';

import { HeroOrnament } from './HeroOrnament';
import { SONG_PAGE_MAX_WIDTH, SONG_PAGE_PADDING, SONG_PAGE_PADDING_WIDE } from './song-layout';
import { useViewportWidth } from './use-is-wide-layout';

type SongHeroProps = {
  song: Song;
  wide: boolean;
};

/**
 * Web-only progressive enhancement: `text-wrap: balance` keeps multi-line
 * titles from leaving a single orphan word on the last line. Browsers without
 * support simply wrap normally; native ignores the web-only property.
 */
const BALANCED_TITLE_WRAP =
  Platform.OS === 'web' ? ({ textWrap: 'balance' } as unknown as TextStyle) : undefined;

/**
 * Largest title size at which the longest word of the title still fits on one
 * line. Fraunces 700 sets roughly 0.61 em per character; keeping long words
 * whole avoids mid-word breaks on narrow phones and for titles such as
 * "In der Weihnachtsbäckerei". Short titles always keep the full display size.
 */
function getTitleFontSize(title: string, viewportWidth: number, wide: boolean): number {
  const baseSize = wide ? 52 : 38;
  const longestWord = title
    .split(/\s+/)
    .reduce((longest, word) => Math.max(longest, word.length), 1);
  const gutter = (wide ? SONG_PAGE_PADDING_WIDE : SONG_PAGE_PADDING) * 2;
  const available = Math.max(200, viewportWidth - gutter);
  const fitSize = Math.floor(available / (longestWord * 0.61));
  return Math.max(wide ? 36 : 24, Math.min(baseSize, fitSize));
}

/**
 * The evergreen prologue of the song page: category eyebrow, the title set in
 * Fraunces and the original credits, with a quiet winter constellation and
 * snow drifting behind them.
 */
export function SongHero({ song, wide }: SongHeroProps) {
  const categories = getCategoryLabels(song).join(' · ');
  const songNumber = String(song.number).padStart(2, '0');
  const viewportWidth = useViewportWidth();
  const titleFontSize = getTitleFontSize(song.title, viewportWidth, wide);
  const titleLineHeight = Math.round(titleFontSize * (wide ? 1.08 : 1.16));

  return (
    <View style={styles.hero} testID="song-hero">
      {/*
        Vertical on purpose: both the top and the bottom edge are exactly
        `colors.night`, so the hero flows seamlessly into the top bar above and
        the page background / sheet below on every viewport width.
      */}
      <LinearGradient
        colors={[colors.night, colors.pine, colors.pineRaised, colors.pine, colors.night]}
        locations={[0, 0.24, 0.5, 0.76, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Snowfall count={wide ? 14 : 10} opacity={wide ? 0.6 : 0.5} />

      <View
        style={[
          styles.inner,
          wide ? styles.innerWide : styles.innerMobile,
          { paddingHorizontal: wide ? SONG_PAGE_PADDING_WIDE : SONG_PAGE_PADDING },
        ]}
      >
        <Text
          accessible={false}
          accessibilityElementsHidden
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.watermark, wide ? styles.watermarkWide : styles.watermarkMobile]}
        >
          {songNumber}
        </Text>

        <HeroOrnament
          size={wide ? 128 : 84}
          style={wide ? styles.ornamentWide : styles.ornamentMobile}
        />

        <View style={styles.content}>
          <View style={styles.eyebrowRow}>
            <View
              accessible={false}
              accessibilityElementsHidden
              aria-hidden
              importantForAccessibility="no-hide-descendants"
            >
              <FourPointStar size={wide ? 12 : 11} color={colors.gold} />
            </View>
            <Text style={styles.eyebrow}>{categories}</Text>
          </View>

          <Text
            accessibilityRole="header"
            testID="song-title"
            style={[
              styles.title,
              wide ? styles.titleWide : styles.titleMobile,
              { fontSize: titleFontSize, lineHeight: titleLineHeight },
              BALANCED_TITLE_WRAP,
            ]}
          >
            {song.title}
          </Text>

          <View style={styles.rule} />

          <View style={styles.credits}>
            {song.credits.map((credit, index) => (
              <View key={`${credit.label}-${index}`} style={styles.creditRow}>
                <Text style={[styles.creditLabel, wide && styles.creditLabelWide]}>
                  {credit.label}
                </Text>
                <Text style={styles.creditValue}>{credit.value}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: colors.night,
  },
  inner: {
    width: '100%',
    maxWidth: SONG_PAGE_MAX_WIDTH,
    alignSelf: 'center',
    zIndex: 2,
  },
  innerMobile: {
    paddingTop: 26,
    paddingBottom: 54,
  },
  innerWide: {
    paddingTop: 36,
    paddingBottom: 66,
  },
  watermark: {
    position: 'absolute',
    zIndex: 0,
    color: colors.gold,
    fontFamily: fonts.displayItalic,
    textAlign: 'right',
  },
  watermarkMobile: {
    right: 0,
    top: 22,
    fontSize: 148,
    lineHeight: 154,
    opacity: 0.065,
    letterSpacing: -4,
  },
  watermarkWide: {
    right: 20,
    top: 22,
    fontSize: 256,
    lineHeight: 264,
    opacity: 0.06,
    letterSpacing: -8,
  },
  ornamentMobile: {
    position: 'absolute',
    right: 2,
    top: -10,
    zIndex: 1,
  },
  ornamentWide: {
    position: 'absolute',
    right: 18,
    top: 0,
    zIndex: 1,
  },
  content: {
    position: 'relative',
    zIndex: 2,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
  },
  eyebrow: {
    color: colors.gold,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10.5,
    lineHeight: 15,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.cream,
    fontFamily: fonts.display,
    letterSpacing: -0.6,
  },
  titleMobile: {
    marginTop: 14,
    letterSpacing: -0.5,
  },
  titleWide: {
    marginTop: 16,
    letterSpacing: -1,
    maxWidth: 620,
  },
  rule: {
    width: 40,
    height: 1,
    marginTop: 22,
    backgroundColor: 'rgba(231, 183, 92, 0.55)',
  },
  credits: {
    marginTop: 16,
    rowGap: 2,
  },
  creditRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    columnGap: 14,
    rowGap: 1,
  },
  creditLabel: {
    minWidth: 94,
    flexShrink: 0,
    color: colors.goldSoft,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10,
    lineHeight: 20,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  creditLabelWide: {
    minWidth: 110,
  },
  creditValue: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 170,
    color: colors.mist,
    fontFamily: fonts.ui,
    fontSize: 13.5,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
});
