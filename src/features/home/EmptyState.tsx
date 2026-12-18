import { ArrowRight, Heart, RotateCcw, Search } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FourPointStar } from '@/components/StarGlyph';
import { colors, fonts, shadows } from '@/theme/tokens';

import { FocusRing } from './FocusRing';
import type { HomeLayout } from './use-responsive';

export type EmptyKind = 'favorites' | 'no-results';

type EmptyStateProps = {
  kind: EmptyKind;
  onAction: () => void;
  layout: HomeLayout;
};

const COPY: Record<EmptyKind, { title: string; description: string; action: string }> = {
  favorites: {
    title: 'Noch keine Favoriten',
    description: 'Tippe bei einem Lied auf das Herz, um es hier zu sammeln.',
    action: 'Alle Lieder ansehen',
  },
  'no-results': {
    title: 'Kein Lied gefunden',
    description: 'Versuch es mit einem anderen Titel oder einer Zeile.',
    action: 'Suche zurücksetzen',
  },
};

/**
 * The two quiet empty states: an empty favourites collection and a search with
 * no matches. Both offer one clear, 48px-high way forward.
 */
export function EmptyState({ kind, onAction, layout }: EmptyStateProps) {
  const { emptyTitleSize, emptyBodySize, buttonHeight } = layout;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const copy = COPY[kind];
  const isFavorites = kind === 'favorites';

  return (
    <View
      testID="empty-state"
      aria-live="polite"
      accessibilityLiveRegion="polite"
      style={styles.wrapper}
    >
      <View
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.medallion}
      >
        <View style={styles.medallionInner}>
          {isFavorites ? (
            <Heart size={24} color={colors.berry} fill={colors.berrySoft} strokeWidth={1.8} />
          ) : (
            <Search size={23} color={colors.goldText} strokeWidth={2} />
          )}
        </View>
        <View style={styles.sparkleTop}>
          <FourPointStar size={13} color={colors.goldText} />
        </View>
        <View style={styles.sparkleBottom}>
          <FourPointStar size={8} color={colors.gold} />
        </View>
      </View>

      <Text
        style={[
          styles.title,
          { fontSize: emptyTitleSize, lineHeight: Math.round(emptyTitleSize * 1.28) },
        ]}
      >
        {copy.title}
      </Text>
      <Text style={[styles.description, { fontSize: emptyBodySize }]}>{copy.description}</Text>

      <Pressable
        testID="empty-action"
        accessibilityRole="button"
        accessibilityLabel={copy.action}
        onPress={onAction}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={({ pressed }) => [
          styles.action,
          shadows.soft,
          { height: buttonHeight },
          hovered && styles.actionHover,
          focused && styles.actionFocused,
          pressed && styles.actionPressed,
        ]}
      >
        {isFavorites ? (
          <ArrowRight size={16} color={colors.gold} strokeWidth={2.1} />
        ) : (
          <RotateCcw size={14} color={colors.gold} strokeWidth={2.2} />
        )}
        <Text style={styles.actionLabel}>{copy.action}</Text>
        <FocusRing visible={focused} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    alignSelf: 'center',
    maxWidth: 420,
    paddingBottom: 24,
    paddingHorizontal: 8,
    paddingTop: 18,
    width: '100%',
  },
  medallion: {
    alignItems: 'center',
    backgroundColor: colors.paperWarm,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    height: 84,
    justifyContent: 'center',
    marginBottom: 16,
    position: 'relative',
    width: 84,
  },
  medallionInner: {
    ...shadows.soft,
    alignItems: 'center',
    backgroundColor: colors.paper,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    height: 58,
    justifyContent: 'center',
    width: 58,
  },
  sparkleTop: {
    position: 'absolute',
    right: -2,
    top: -1,
  },
  sparkleBottom: {
    bottom: 4,
    left: 1,
    position: 'absolute',
  },
  title: {
    color: colors.ink,
    fontFamily: fonts.displaySemi,
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  description: {
    color: colors.inkSoft,
    fontFamily: fonts.lyricItalic,
    lineHeight: 24,
    marginTop: 6,
    maxWidth: 310,
    textAlign: 'center',
  },
  action: {
    alignItems: 'center',
    backgroundColor: colors.pine,
    borderRadius: 999,
    flexDirection: 'row',
    gap: 9,
    justifyContent: 'center',
    marginTop: 16,
    paddingHorizontal: 22,
    position: 'relative',
  },
  actionHover: {
    backgroundColor: colors.moss,
  },
  actionFocused: {
    backgroundColor: colors.moss,
  },
  actionPressed: {
    backgroundColor: colors.pine,
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
  actionLabel: {
    color: colors.cream,
    fontFamily: fonts.uiSemiBold,
    fontSize: 13.8,
    letterSpacing: 0.2,
    lineHeight: 19,
  },
});
