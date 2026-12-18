import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FourPointStar } from '@/components/StarGlyph';
import type { Song } from '@/data/songs';
import { webLinkKeyDown } from '@/lib/keyboard';
import { getAdjacentSongs } from '@/lib/songs';
import { colors, fonts, radii, shadows } from '@/theme/tokens';

import { pressStyle } from './press';

type SongNavigationProps = {
  song: Song;
};

type DirectionCardProps = {
  direction: 'previous' | 'next';
  target: Song;
  onPress: () => void;
};

function DirectionCard({ direction, target, onPress }: DirectionCardProps) {
  const isPrevious = direction === 'previous';
  const label = isPrevious ? 'Vorheriges Lied' : 'Nächstes Lied';
  const Icon = isPrevious ? ArrowLeft : ArrowRight;

  const iconCircle = (
    <View
      accessible={false}
      accessibilityElementsHidden
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={styles.iconCircle}
    >
      <Icon size={18} color={colors.goldText} strokeWidth={2} />
    </View>
  );

  return (
    <Pressable
      testID={isPrevious ? 'prev-song' : 'next-song'}
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${target.title}`}
      onPress={onPress}
      {...webLinkKeyDown(onPress)}
      style={pressStyle(styles.card, {
        hover: styles.cardHover,
        press: styles.cardPress,
        focus: styles.cardFocus,
      })}
    >
      {isPrevious ? iconCircle : null}
      <View style={styles.cardText}>
        <Text style={styles.cardLabel}>{label}</Text>
        <Text style={styles.cardTitle}>{target.title}</Text>
      </View>
      {isPrevious ? null : iconCircle}
    </Pressable>
  );
}

/**
 * "Weiter im Liederbuch": previous and next song as full-width bookish cards,
 * followed by a quiet way back to the library.
 */
export function SongNavigation({ song }: SongNavigationProps) {
  const router = useRouter();
  const { previous, next } = getAdjacentSongs(song.id);

  const openSong = (target: Song) => {
    router.push({ pathname: '/lied/[id]', params: { id: target.id } });
  };

  const openLibrary = () => {
    // Pops back to the library when it is already on the stack, otherwise
    // replaces the reader so the back button never returns to a stale song.
    router.navigate('/');
  };

  return (
    <View style={styles.section} testID="song-navigation">
      <View style={styles.eyebrowRow}>
        <View
          accessible={false}
          accessibilityElementsHidden
          aria-hidden
          importantForAccessibility="no-hide-descendants"
        >
          <FourPointStar size={9} color={colors.goldText} />
        </View>
        <Text style={styles.eyebrow}>WEITER IM LIEDERBUCH</Text>
      </View>

      <View style={styles.cards}>
        {previous ? (
          <DirectionCard
            direction="previous"
            target={previous}
            onPress={() => openSong(previous)}
          />
        ) : null}
        {next ? (
          <DirectionCard direction="next" target={next} onPress={() => openSong(next)} />
        ) : null}
      </View>

      <Pressable
        testID="back-to-library"
        accessibilityRole="link"
        accessibilityLabel="Zurück zur Übersicht"
        onPress={openLibrary}
        {...webLinkKeyDown(openLibrary)}
        style={pressStyle(styles.backLink, {
          hover: styles.backLinkHover,
          press: styles.backLinkPress,
          focus: styles.backLinkFocus,
        })}
      >
        <BookOpen size={15} color={colors.goldText} strokeWidth={2} />
        <Text style={styles.backLinkText}>Zurück zur Übersicht</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 46,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 7,
    marginBottom: 12,
  },
  eyebrow: {
    color: colors.goldText,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10.5,
    lineHeight: 16,
    letterSpacing: 2.2,
  },
  cards: {
    rowGap: 10,
  },
  card: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 14,
    paddingVertical: 13,
    paddingHorizontal: 14,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    ...shadows.soft,
  },
  cardHover: {
    backgroundColor: colors.paperWarm,
    borderColor: colors.goldLine,
    transform: [{ translateY: -1 }],
  },
  cardPress: {
    backgroundColor: colors.sand,
    borderColor: colors.lineStrong,
    transform: [{ translateY: 0 }],
  },
  cardFocus: {
    borderColor: colors.goldText,
  },
  cardText: {
    flex: 1,
    minWidth: 0,
  },
  cardLabel: {
    color: colors.inkSoft,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10,
    lineHeight: 15,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  cardTitle: {
    marginTop: 3,
    color: colors.ink,
    fontFamily: fonts.displaySemi,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.1,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paperWarm,
    borderWidth: 1,
    borderColor: colors.line,
  },
  backLink: {
    alignSelf: 'center',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 7,
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
  },
  backLinkHover: {
    backgroundColor: colors.paperWarm,
  },
  backLinkPress: {
    backgroundColor: colors.sand,
  },
  backLinkFocus: {
    backgroundColor: colors.paperWarm,
  },
  backLinkText: {
    color: colors.ink,
    fontFamily: fonts.uiSemiBold,
    fontSize: 12.5,
    lineHeight: 18,
    letterSpacing: 0.2,
    textDecorationLine: 'underline',
    textDecorationColor: colors.goldLine,
  },
});
