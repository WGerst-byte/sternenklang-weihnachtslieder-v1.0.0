import { Image, StyleSheet, Text, View } from 'react-native';

import { EightPointStar } from '@/components/StarGlyph';
import { StarDivider } from '@/components/StarDivider';
import { getSongCountLabel, getTotalStanzaCount, songs } from '@/lib/songs';
import { colors, fonts } from '@/theme/tokens';

import type { HomeLayout } from './use-responsive';

type HomeFooterProps = {
  layout: HomeLayout;
  bottomInset: number;
  topGap: number;
};

/**
 * The closing benediction of the songbook sheet: a star divider, the italic
 * "Frohe Weihnachten" wish, a data-derived summary and a quiet brand lockup.
 */
export function HomeFooter({ layout, bottomInset, topGap }: HomeFooterProps) {
  const { isDesktop, isCompact, footerTitleSize } = layout;

  return (
    <View
      style={[
        styles.footer,
        {
          marginTop: topGap,
          paddingBottom: bottomInset + (isDesktop ? 42 : 28),
        },
      ]}
    >
      <View
        pointerEvents="none"
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.watermark}
      >
        <EightPointStar size={isDesktop ? 210 : 154} color={colors.goldText} opacity={0.055} />
      </View>

      <View aria-hidden>
        <StarDivider
          width={isDesktop ? 150 : 130}
          color={colors.goldText}
          lineColor={colors.goldLine}
        />
      </View>

      <Text
        style={[
          styles.title,
          { fontSize: footerTitleSize, lineHeight: Math.round(footerTitleSize * 1.24) },
        ]}
      >
        Frohe Weihnachten
      </Text>

      <Text style={[styles.meta, isCompact && styles.metaCompact]}>
        {getSongCountLabel(songs.length)} · {getTotalStanzaCount()} Strophen · mit Sorgfalt
        gesammelt
      </Text>

      <View style={styles.brandRow}>
        <Image
          source={require('@/assets/images/icon.png')}
          accessible={false}
          resizeMode="cover"
          style={styles.mark}
        />
        <Text style={styles.brandName}>Sternenklang</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    alignItems: 'center',
    paddingTop: 20,
    position: 'relative',
    width: '100%',
  },
  watermark: {
    position: 'absolute',
    right: -12,
    top: 0,
  },
  title: {
    color: colors.ink,
    fontFamily: fonts.displayItalic,
    letterSpacing: -0.2,
    marginTop: 15,
    textAlign: 'center',
  },
  meta: {
    color: colors.inkSoft,
    fontFamily: fonts.uiMedium,
    fontSize: 12.5,
    letterSpacing: 0.25,
    lineHeight: 19,
    marginTop: 9,
    textAlign: 'center',
  },
  metaCompact: {
    fontSize: 11.8,
    paddingHorizontal: 6,
  },
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 28,
  },
  mark: {
    backgroundColor: colors.pine,
    borderColor: 'rgba(231, 183, 92, 0.3)',
    borderRadius: 8,
    borderWidth: 1,
    height: 26,
    width: 26,
  },
  brandName: {
    color: colors.ink,
    fontFamily: fonts.displaySemi,
    fontSize: 17,
    letterSpacing: 0.15,
    lineHeight: 22,
  },
});
