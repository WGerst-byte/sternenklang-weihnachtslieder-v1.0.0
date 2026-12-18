import { LinearGradient } from 'expo-linear-gradient';
import { Heart } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FILTERS, type HomeFilter } from '@/lib/songs';
import { colors, fonts } from '@/theme/tokens';

import { FocusRing } from './FocusRing';
import { toggleAriaProps } from './a11y';
import type { HomeLayout } from './use-responsive';

type FilterChipsProps = {
  active: HomeFilter;
  favoriteCount: number;
  onSelect: (filter: HomeFilter) => void;
  layout: HomeLayout;
};

type FilterChipProps = {
  id: HomeFilter;
  label: string;
  selected: boolean;
  favoriteCount: number;
  onSelect: (filter: HomeFilter) => void;
  layout: HomeLayout;
};

function FilterChip({ id, label, selected, favoriteCount, onSelect, layout }: FilterChipProps) {
  const { chipHeight, chipFontSize, isCompact } = layout;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const isFavoriteChip = id === 'favorites';
  const hasCount = isFavoriteChip && favoriteCount > 0;

  const accessibilityLabel = hasCount
    ? `${label}, ${favoriteCount} ${favoriteCount === 1 ? 'Favorit' : 'Favoriten'}`
    : label;

  return (
    <Pressable
      testID={`filter-${id}`}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      {...toggleAriaProps(selected)}
      onPress={() => onSelect(id)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.chip,
        {
          height: chipHeight,
          paddingHorizontal: isCompact ? 13 : 16,
        },
        selected
          ? isFavoriteChip
            ? styles.chipFavoriteActive
            : styles.chipActive
          : styles.chipIdle,
        hovered &&
          (selected
            ? isFavoriteChip
              ? styles.chipFavoriteActiveHover
              : styles.chipActiveHover
            : styles.chipIdleHover),
        pressed && styles.chipPressed,
      ]}
    >
      {isFavoriteChip ? (
        <Heart
          size={14}
          color={selected ? colors.cream : colors.berry}
          fill={selected ? colors.cream : 'transparent'}
          strokeWidth={2}
        />
      ) : null}
      <Text
        style={[
          styles.chipLabel,
          { fontSize: chipFontSize },
          selected
            ? styles.chipLabelActive
            : hovered
              ? styles.chipLabelHover
              : styles.chipLabelIdle,
        ]}
      >
        {label}
      </Text>
      {hasCount ? (
        <View
          style={[
            styles.badge,
            selected ? styles.badgeActive : hovered ? styles.badgeHover : styles.badgeIdle,
          ]}
        >
          <Text style={[styles.badgeText, selected && styles.badgeTextActive]}>
            {favoriteCount}
          </Text>
        </View>
      ) : null}
      <FocusRing visible={focused} />
    </Pressable>
  );
}

/**
 * Horizontally scrollable row of quiet pills. The "Favoriten" chip carries a
 * count and switches to a berry seal when active; all chips expose their
 * selected state to assistive technology.
 */
export function FilterChips({ active, favoriteCount, onSelect, layout }: FilterChipsProps) {
  const { gutter, isDesktop } = layout;

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
      >
        {FILTERS.map((item) => (
          <FilterChip
            key={item.id}
            id={item.id}
            label={item.label}
            selected={active === item.id}
            favoriteCount={favoriteCount}
            onSelect={onSelect}
            layout={layout}
          />
        ))}
      </ScrollView>
      {isDesktop ? null : (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(250, 244, 230, 0)', colors.cream]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.fade}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    width: '100%',
  },
  scroll: {
    width: '100%',
  },
  content: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  chip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    flexShrink: 0,
    gap: 7,
    justifyContent: 'center',
    position: 'relative',
  },
  chipIdle: {
    backgroundColor: 'transparent',
    borderColor: colors.line,
  },
  chipIdleHover: {
    backgroundColor: colors.paperWarm,
    borderColor: colors.lineStrong,
  },
  chipActive: {
    backgroundColor: colors.pine,
    borderColor: colors.pine,
  },
  chipActiveHover: {
    backgroundColor: colors.moss,
    borderColor: colors.moss,
  },
  chipFavoriteActive: {
    backgroundColor: colors.berry,
    borderColor: colors.berry,
  },
  chipFavoriteActiveHover: {
    backgroundColor: colors.berryDeep,
    borderColor: colors.berryDeep,
  },
  chipPressed: {
    opacity: 0.84,
    transform: [{ scale: 0.975 }],
  },
  chipLabel: {
    fontFamily: fonts.uiSemiBold,
    letterSpacing: 0.15,
    lineHeight: 18,
  },
  chipLabelIdle: {
    color: colors.inkSoft,
  },
  chipLabelHover: {
    color: colors.ink,
  },
  chipLabelActive: {
    color: colors.cream,
  },
  badge: {
    alignItems: 'center',
    borderRadius: 999,
    height: 20,
    justifyContent: 'center',
    minWidth: 20,
    paddingHorizontal: 5,
  },
  badgeIdle: {
    backgroundColor: colors.paperWarm,
  },
  badgeHover: {
    backgroundColor: colors.sand,
  },
  badgeActive: {
    backgroundColor: 'rgba(7, 27, 23, 0.28)',
  },
  badgeText: {
    color: colors.inkSoft,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10.5,
    lineHeight: 14,
  },
  badgeTextActive: {
    color: colors.cream,
  },
  fade: {
    bottom: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    width: 26,
  },
});
