import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type TextStyle } from 'react-native';

import type { Song } from '@/data/songs';
import { webLinkKeyDown } from '@/lib/keyboard';
import { getPrimaryCategoryLabel, getStanzaCountLabel } from '@/lib/songs';
import { colors, fonts } from '@/theme/tokens';

import { FavoriteButton } from './FavoriteButton';
import { FocusRing } from './FocusRing';
import { findLyricMatch } from './search';
import type { HomeLayout } from './use-responsive';

/**
 * Chromium, Safari and Firefox support `text-wrap: balance` for short blocks;
 * it keeps two-line song titles from leaving a single orphaned word. React
 * Native Web passes the CSS property through, native platforms ignore it.
 */
type BalancedTextStyle = TextStyle & { textWrap?: 'balance' };
const balancedTitleStyle: BalancedTextStyle | null =
  Platform.OS === 'web' ? { textWrap: 'balance' } : null;

type SongRowProps = {
  song: Song;
  query: string;
  isFavorite: boolean;
  reducedMotion: boolean;
  showDivider: boolean;
  layout: HomeLayout;
  onOpen: (songId: string) => void;
  onToggleFavorite: (songId: string) => void;
};

/**
 * One editorial entry in the songbook index: gold number, Fraunces title,
 * uppercase meta line, an optional lyric excerpt while searching, and the
 * heart as a sibling button (never nested inside the link).
 */
export function SongRow({
  song,
  query,
  isFavorite,
  reducedMotion,
  showDivider,
  layout,
  onOpen,
  onToggleFavorite,
}: SongRowProps) {
  const {
    rowTitleSize,
    rowTitleLineHeight,
    rowPaddingVertical,
    rowNumberSize,
    rowNumberWidth,
    rowMetaSize,
    rowSnippetSize,
    rowSnippetLineHeight,
    showChevron,
  } = layout;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const stanzaLabel = getStanzaCountLabel(song);
  const categoryLabel = getPrimaryCategoryLabel(song);
  const snippet = query.trim().length > 0 ? findLyricMatch(song, query) : null;
  const numberLabel = String(song.number).padStart(2, '0');

  const accessibilityLabel = `${song.title}, ${stanzaLabel}, ${categoryLabel}${
    snippet ? `, Textstelle: ${snippet.line}` : ''
  }`;

  return (
    <View style={[styles.row, showDivider && styles.rowDivider]}>
      <Pressable
        testID={`song-row-${song.id}`}
        accessibilityRole="link"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Liedtext öffnen"
        onPress={() => onOpen(song.id)}
        {...webLinkKeyDown(() => onOpen(song.id))}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={({ pressed }) => [
          styles.link,
          { paddingVertical: rowPaddingVertical },
          hovered && styles.linkHover,
          focused && styles.linkFocused,
          pressed && styles.linkPressed,
        ]}
      >
        <Text
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={[
            styles.number,
            {
              fontSize: rowNumberSize,
              lineHeight: Math.round(rowNumberSize * 1.35),
              width: rowNumberWidth,
            },
          ]}
        >
          {numberLabel}
        </Text>

        <View style={styles.body}>
          <Text
            style={[
              styles.title,
              balancedTitleStyle,
              { fontSize: rowTitleSize, lineHeight: rowTitleLineHeight },
              hovered && styles.titleHover,
            ]}
          >
            {song.title}
          </Text>

          <View style={styles.metaRow}>
            <Text style={[styles.meta, { fontSize: rowMetaSize }]}>{stanzaLabel}</Text>
            <Text style={[styles.metaDot, { fontSize: rowMetaSize }]}>·</Text>
            <Text style={[styles.meta, { fontSize: rowMetaSize }]}>{categoryLabel}</Text>
          </View>

          {snippet ? (
            <View testID={`song-snippet-${song.id}`} style={styles.snippetRow}>
              <View style={styles.snippetBar} />
              <Text
                numberOfLines={2}
                ellipsizeMode="tail"
                style={[
                  styles.snippet,
                  { fontSize: rowSnippetSize, lineHeight: rowSnippetLineHeight },
                ]}
              >
                {snippet.segments.map((segment, index) =>
                  segment.highlight ? (
                    <Text key={`part-${index}`} style={styles.snippetMatch}>
                      {segment.text}
                    </Text>
                  ) : (
                    <Text key={`part-${index}`}>{segment.text}</Text>
                  ),
                )}
              </Text>
            </View>
          ) : null}
        </View>

        {showChevron ? (
          <ChevronRight
            size={17}
            color={hovered || focused ? colors.goldText : colors.inkFaint}
            strokeWidth={1.9}
            style={styles.chevron}
          />
        ) : null}

        <FocusRing visible={focused} radius={16} />
      </Pressable>

      <View style={styles.favoriteWrap}>
        <FavoriteButton
          songId={song.id}
          songTitle={song.title}
          isFavorite={isFavorite}
          reducedMotion={reducedMotion}
          onToggle={onToggleFavorite}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    width: '100%',
  },
  rowDivider: {
    borderBottomColor: colors.line,
    borderBottomWidth: 1,
  },
  link: {
    alignItems: 'flex-start',
    borderRadius: 16,
    flex: 1,
    flexDirection: 'row',
    marginLeft: -8,
    paddingLeft: 8,
    paddingRight: 8,
    position: 'relative',
  },
  linkHover: {
    backgroundColor: colors.paperWarm,
  },
  linkFocused: {
    backgroundColor: colors.paperWarm,
  },
  linkPressed: {
    backgroundColor: colors.sand,
  },
  number: {
    color: colors.goldText,
    fontFamily: fonts.displaySemi,
    letterSpacing: 0.4,
    marginRight: 7,
    marginTop: 1,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: colors.ink,
    fontFamily: fonts.displaySemi,
    letterSpacing: -0.15,
  },
  titleHover: {
    color: colors.pine,
  },
  metaRow: {
    alignItems: 'center',
    columnGap: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 5,
    rowGap: 2,
  },
  meta: {
    color: colors.inkSoft,
    fontFamily: fonts.uiSemiBold,
    letterSpacing: 0.95,
    lineHeight: 15,
    textTransform: 'uppercase',
  },
  metaDot: {
    color: colors.goldText,
    fontFamily: fonts.uiBold,
    lineHeight: 15,
  },
  snippetRow: {
    alignItems: 'stretch',
    flexDirection: 'row',
    marginTop: 9,
    maxWidth: 520,
  },
  snippetBar: {
    backgroundColor: colors.goldLine,
    borderRadius: 2,
    marginRight: 9,
    width: 2,
  },
  snippet: {
    color: colors.inkSoft,
    flex: 1,
    fontFamily: fonts.lyricItalic,
    letterSpacing: 0.05,
  },
  snippetMatch: {
    backgroundColor: 'rgba(231, 183, 92, 0.2)',
    color: colors.goldText,
  },
  chevron: {
    marginLeft: 8,
    marginTop: 7,
  },
  favoriteWrap: {
    alignSelf: 'center',
    marginLeft: 5,
  },
});
