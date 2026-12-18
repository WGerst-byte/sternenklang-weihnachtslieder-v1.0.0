import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useState } from 'react';

import { FourPointStar } from '@/components/StarGlyph';
import { Snowfall } from '@/components/Snowfall';
import { songs, getSongCountLabel, getTotalStanzaCount } from '@/lib/songs';
import { colors, fonts, layout as layoutTokens } from '@/theme/tokens';

import { HeroScene } from './HeroScene';
import type { HomeLayout } from './use-responsive';

type HomeHeroProps = {
  layout: HomeLayout;
  topInset: number;
};

/**
 * The winter-night opening spread: brand row, editorial headline, quiet copy
 * and data-derived meta, staged over a custom star-and-fir scene with snowfall.
 */
export function HomeHero({ layout, topInset }: HomeHeroProps) {
  const {
    width,
    gutter,
    isCompact,
    isDesktop,
    markSize,
    wordmarkSize,
    seasonPillHeight,
    seasonTextSize,
    eyebrowSize,
    headlineSize,
    headlineLineHeight,
    sublineSize,
    sublineLineHeight,
    metaSize,
    heroTopGap,
    heroBottomPad,
    heroBrandGap,
    heroHeadlineGap,
    heroSublineGap,
    heroMetaGap,
  } = layout;

  const [sceneHeight, setSceneHeight] = useState(layout.heroEstimatedHeight);

  const contentBaseWidth = Math.min(layoutTokens.homeWidth, width);
  const contentLeft = (width - contentBaseWidth) / 2 + gutter;
  const contentRight = contentLeft + contentBaseWidth - gutter * 2;

  const starX = isDesktop ? contentRight - 86 : width - gutter - (isCompact ? 34 : 42);
  const starY = topInset + heroTopGap + markSize + (isDesktop ? 64 : isCompact ? 30 : 34);
  const starRadius = isDesktop ? 52 : isCompact ? 27 : 32;

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextHeight = Math.round(event.nativeEvent.layout.height);
    if (nextHeight > 0 && Math.abs(nextHeight - sceneHeight) > 1) {
      setSceneHeight(nextHeight);
    }
  };

  return (
    <View style={styles.hero} onLayout={handleLayout}>
      <LinearGradient
        colors={[colors.night, colors.pine, colors.pineRaised]}
        locations={[0, 0.52, 1]}
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.92, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <HeroScene
        width={width}
        height={sceneHeight}
        starX={starX}
        starY={starY}
        starRadius={starRadius}
        isDesktop={isDesktop}
        isCompact={isCompact}
      />

      <View
        pointerEvents="none"
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.snowLayer}
      >
        <Snowfall count={20} opacity={0.82} />
      </View>

      <View
        style={[
          styles.content,
          {
            paddingBottom: heroBottomPad,
            paddingHorizontal: gutter,
            paddingTop: topInset + heroTopGap,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <View style={styles.brand}>
            <Image
              source={require('@/assets/images/icon.png')}
              accessible={false}
              resizeMode="cover"
              style={[
                styles.mark,
                { borderRadius: Math.round(markSize * 0.29), height: markSize, width: markSize },
              ]}
            />
            <Text
              style={[
                styles.wordmark,
                { fontSize: wordmarkSize, lineHeight: Math.round(wordmarkSize * 1.24) },
              ]}
            >
              Sternenklang
            </Text>
          </View>

          <View style={[styles.seasonPill, { height: seasonPillHeight }]}>
            <View aria-hidden>
              <FourPointStar size={isCompact ? 10 : 11} color={colors.gold} />
            </View>
            <Text style={[styles.seasonText, { fontSize: seasonTextSize }]}>Adventszeit</Text>
          </View>
        </View>

        <View style={[styles.eyebrowRow, { marginTop: heroBrandGap }]}>
          <View aria-hidden>
            <FourPointStar size={isCompact ? 8 : 9} color={colors.gold} />
          </View>
          <Text style={[styles.eyebrow, { fontSize: eyebrowSize }]}>DEIN WEIHNACHTSLIEDERBUCH</Text>
        </View>

        <View accessibilityRole="header" style={[styles.headline, { marginTop: heroHeadlineGap }]}>
          <Text
            style={[
              styles.headlineLine,
              styles.headlineLead,
              { fontSize: headlineSize, lineHeight: headlineLineHeight },
            ]}
          >
            Lieder für
          </Text>
          <Text
            style={[
              styles.headlineLine,
              styles.headlineItalic,
              { fontSize: headlineSize, lineHeight: headlineLineHeight },
            ]}
          >
            stille Abende.
          </Text>
        </View>

        <Text
          style={[
            styles.subline,
            {
              fontSize: sublineSize,
              lineHeight: sublineLineHeight,
              marginTop: heroSublineGap,
            },
          ]}
        >
          {songs.length} bekannte Weihnachtslieder zum Mitsingen, Innehalten und Teilen – alle Texte
          auch offline.
        </Text>

        <View style={[styles.metaRow, { marginTop: heroMetaGap }]}>
          <View aria-hidden>
            <FourPointStar size={isCompact ? 9 : 10} color={colors.gold} />
          </View>
          <Text style={[styles.metaText, { fontSize: metaSize }]}>
            {getSongCountLabel(songs.length)} · {getTotalStanzaCount()} Strophen
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.night,
    overflow: 'hidden',
    position: 'relative',
    width: '100%',
  },
  snowLayer: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  content: {
    alignSelf: 'center',
    maxWidth: layoutTokens.homeWidth,
    position: 'relative',
    width: '100%',
    zIndex: 2,
  },
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  brand: {
    alignItems: 'center',
    flexDirection: 'row',
    flexShrink: 1,
    gap: 10,
  },
  mark: {
    backgroundColor: colors.pine,
    borderColor: 'rgba(231, 183, 92, 0.3)',
    borderWidth: 1,
  },
  wordmark: {
    color: colors.cream,
    fontFamily: fonts.displaySemi,
    letterSpacing: 0.15,
  },
  seasonPill: {
    alignItems: 'center',
    backgroundColor: 'rgba(250, 244, 230, 0.06)',
    borderColor: 'rgba(231, 183, 92, 0.34)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    flexShrink: 0,
    gap: 6,
    paddingHorizontal: 11,
  },
  seasonText: {
    color: colors.mist,
    fontFamily: fonts.uiMedium,
    letterSpacing: 0.4,
  },
  eyebrowRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  eyebrow: {
    color: colors.gold,
    fontFamily: fonts.uiSemiBold,
    letterSpacing: 2.2,
    lineHeight: 15,
  },
  headline: {
    alignItems: 'flex-start',
  },
  headlineLine: {
    letterSpacing: -0.7,
  },
  headlineLead: {
    color: colors.cream,
    fontFamily: fonts.displaySemi,
  },
  headlineItalic: {
    color: colors.gold,
    fontFamily: fonts.displayItalic,
    letterSpacing: -0.4,
  },
  subline: {
    color: colors.sage,
    fontFamily: fonts.ui,
    letterSpacing: 0.1,
    maxWidth: 500,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  metaText: {
    color: colors.sage,
    fontFamily: fonts.uiSemiBold,
    letterSpacing: 1.7,
    textTransform: 'uppercase',
  },
});
