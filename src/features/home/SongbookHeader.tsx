import { Shuffle } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FourPointStar } from '@/components/StarGlyph';
import { colors, fonts, shadows } from '@/theme/tokens';

import { FocusRing } from './FocusRing';
import type { HomeLayout } from './use-responsive';

type SongbookHeaderProps = {
  title: string;
  countLabel: string;
  showRandom: boolean;
  onRandom: () => void;
  layout: HomeLayout;
};

/**
 * Dynamic chapter heading for the index: an editorial Fraunces title, a live
 * count with a small gold star, and the "Zufallslied" pill that draws from the
 * currently visible results only.
 */
export function SongbookHeader({
  title,
  countLabel,
  showRandom,
  onRandom,
  layout,
}: SongbookHeaderProps) {
  const { sectionTitleSize, countSize, headingTopGap } = layout;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, { marginTop: headingTopGap }]}>
      <View style={styles.titleBlock}>
        <Text
          accessibilityRole="header"
          {...({ 'aria-level': 2 } as { 'aria-level': number })}
          style={[
            styles.title,
            { fontSize: sectionTitleSize, lineHeight: Math.round(sectionTitleSize * 1.18) },
          ]}
        >
          {title}
        </Text>
        <View style={styles.countRow}>
          <View aria-hidden>
            <FourPointStar size={8} color={colors.goldText} />
          </View>
          <Text
            aria-live="polite"
            accessibilityLiveRegion="polite"
            style={[styles.count, { fontSize: countSize }]}
          >
            {countLabel}
          </Text>
        </View>
      </View>

      {showRandom ? (
        <Pressable
          testID="random-song-button"
          accessibilityRole="button"
          accessibilityLabel="Zufallslied"
          accessibilityHint="Öffnet ein zufälliges Lied aus den aktuellen Ergebnissen"
          onPress={onRandom}
          onHoverIn={() => setHovered(true)}
          onHoverOut={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={({ pressed }) => [
            styles.randomButton,
            shadows.soft,
            hovered && styles.randomButtonHover,
            focused && styles.randomButtonFocused,
            pressed && styles.randomButtonPressed,
          ]}
        >
          <Shuffle size={15} color={colors.gold} strokeWidth={2.2} />
          <Text style={styles.randomLabel}>Zufallslied</Text>
          <FocusRing visible={focused} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    columnGap: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    width: '100%',
  },
  titleBlock: {
    flexShrink: 1,
    minWidth: 0,
  },
  title: {
    color: colors.ink,
    fontFamily: fonts.displaySemi,
    letterSpacing: -0.4,
  },
  countRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
    marginTop: 5,
  },
  count: {
    color: colors.inkSoft,
    fontFamily: fonts.uiSemiBold,
    letterSpacing: 1.1,
  },
  randomButton: {
    alignItems: 'center',
    backgroundColor: colors.pine,
    borderRadius: 999,
    flexDirection: 'row',
    flexShrink: 0,
    gap: 8,
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 15,
    position: 'relative',
  },
  randomButtonHover: {
    backgroundColor: colors.moss,
  },
  randomButtonFocused: {
    backgroundColor: colors.moss,
  },
  randomButtonPressed: {
    backgroundColor: colors.pine,
    opacity: 0.86,
    transform: [{ scale: 0.975 }],
  },
  randomLabel: {
    color: colors.cream,
    fontFamily: fonts.uiSemiBold,
    fontSize: 13.2,
    letterSpacing: 0.2,
    lineHeight: 18,
  },
});
