import { Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FourPointStar } from '@/components/StarGlyph';
import { StarDivider } from '@/components/StarDivider';
import type { Song, SongStanza } from '@/data/songs';
import { getStanzaCountLabel } from '@/lib/songs';
import { useAppSettings } from '@/providers/app-settings';
import {
  colors,
  DEFAULT_LYRIC_SIZE,
  fonts,
  LYRIC_SIZE_MAX,
  LYRIC_SIZE_MIN,
  lyricSizes,
} from '@/theme/tokens';

type SongLyricsProps = {
  song: Song;
  wide: boolean;
};

/** Keeps the original stanza number (e.g. 6 for "6. Strophe") instead of counting. */
function getStanzaNumber(stanza: SongStanza, index: number): string {
  const match = /^(\d+)/.exec(stanza.label.trim());
  const value = match ? Number(match[1]) : index + 1;
  return String(Number.isFinite(value) && value > 0 ? value : index + 1).padStart(2, '0');
}

/**
 * The heart of the page: the complete lyrics, stanza by stanza, with the
 * original stanza labels and notes. Each stanza's lines are rendered as one
 * selectable text block with newlines preserved, so line breaks stay exact.
 */
export function SongLyrics({ song, wide }: SongLyricsProps) {
  const { lyricSize } = useAppSettings();
  const index = Math.min(LYRIC_SIZE_MAX, Math.max(LYRIC_SIZE_MIN, lyricSize));
  const size = lyricSizes[index] ?? lyricSizes[DEFAULT_LYRIC_SIZE];

  return (
    <View style={[styles.section, wide && styles.sectionWide]}>
      <View style={styles.header}>
        <View style={styles.headerLabelRow}>
          <View
            accessible={false}
            accessibilityElementsHidden
            aria-hidden
            importantForAccessibility="no-hide-descendants"
          >
            <FourPointStar size={9} color={colors.goldText} />
          </View>
          <Text style={styles.headerLabel}>LIEDTEXT</Text>
        </View>
        <Text style={styles.headerCount}>{getStanzaCountLabel(song)}</Text>
      </View>
      <View style={styles.headerRule} />

      <View testID="song-lyrics" accessibilityLabel={`Liedtext: ${song.title}`}>
        {song.stanzas.map((stanza, stanzaIndex) => (
          <Fragment key={`${stanza.label}-${stanzaIndex}`}>
            {stanzaIndex > 0 ? (
              <View style={styles.stanzaDivider}>
                <StarDivider width={64} color={colors.goldText} lineColor={colors.lineStrong} />
              </View>
            ) : null}

            <View style={styles.stanza} testID={`stanza-${stanzaIndex + 1}`}>
              <View style={styles.stanzaHeader}>
                <Text
                  accessible={false}
                  accessibilityElementsHidden
                  aria-hidden
                  importantForAccessibility="no-hide-descendants"
                  style={styles.stanzaNumber}
                >
                  {getStanzaNumber(stanza, stanzaIndex)}
                </Text>
                <View style={styles.stanzaHeading}>
                  <Text style={styles.stanzaLabel}>{stanza.label}</Text>
                  {stanza.note ? (
                    <Text style={styles.stanzaNote} testID={`stanza-${stanzaIndex + 1}-note`}>
                      {stanza.note}
                    </Text>
                  ) : null}
                </View>
              </View>

              <Text
                selectable
                testID={`stanza-${stanzaIndex + 1}-lines`}
                style={[styles.lines, { fontSize: size.fontSize, lineHeight: size.lineHeight }]}
              >
                {stanza.lines.join('\n')}
              </Text>
            </View>
          </Fragment>
        ))}
      </View>

      <View style={[styles.closing, wide && styles.closingWide]}>
        <StarDivider width={wide ? 112 : 100} color={colors.gold} lineColor={colors.goldLine} />
        <Text style={[styles.closingText, wide && styles.closingTextWide]}>Frohe Weihnachten</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 30,
  },
  sectionWide: {
    marginTop: 36,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  headerLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 7,
  },
  headerLabel: {
    color: colors.goldText,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10.5,
    lineHeight: 16,
    letterSpacing: 2.2,
  },
  headerCount: {
    color: colors.inkSoft,
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 0.2,
  },
  headerRule: {
    height: 1,
    marginTop: 10,
    backgroundColor: colors.line,
  },
  stanza: {
    marginTop: 22,
  },
  stanzaHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stanzaNumber: {
    width: 36,
    color: colors.goldText,
    fontFamily: fonts.displaySemi,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: 0.4,
  },
  stanzaHeading: {
    flex: 1,
    paddingTop: 5,
  },
  stanzaLabel: {
    color: colors.inkSoft,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10.5,
    lineHeight: 16,
    letterSpacing: 2.1,
    textTransform: 'uppercase',
  },
  stanzaNote: {
    marginTop: 2,
    color: colors.inkSoft,
    fontFamily: fonts.lyricItalic,
    fontSize: 14.5,
    lineHeight: 21,
    letterSpacing: 0.1,
  },
  lines: {
    marginTop: 13,
    color: colors.ink,
    fontFamily: fonts.lyric,
    letterSpacing: 0.1,
    flexShrink: 1,
  },
  stanzaDivider: {
    alignItems: 'center',
    marginTop: 22,
  },
  closing: {
    alignItems: 'center',
    marginTop: 38,
  },
  closingWide: {
    marginTop: 44,
  },
  closingText: {
    marginTop: 12,
    color: colors.ink,
    fontFamily: fonts.displayItalic,
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  closingTextWide: {
    marginTop: 14,
    fontSize: 30,
    lineHeight: 38,
  },
});
