import { ArrowLeft, Heart } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

import { pressStyle } from './press';
import {
  getTopBarHeight,
  SONG_PAGE_MAX_WIDTH,
  SONG_PAGE_PADDING,
  SONG_PAGE_PADDING_WIDE,
  TOP_BAR_CONTENT_HEIGHT,
  TOP_BAR_RULE_HEIGHT,
  TOP_BAR_VERTICAL_PADDING,
} from './song-layout';
import { useIsWideLayout } from './use-is-wide-layout';

type SongTopBarProps = {
  topInset: number;
  /** Visible centre label, e.g. "LIED 01 / 20". */
  label: string;
  /** Spoken version of the centre label. */
  labelAccessibility?: string;
  onBack: () => void;
  favorite?: {
    selected: boolean;
    onPress: () => void;
  };
};

/**
 * Fixed dark bar above the reading page: back on the left, the song position
 * in the middle and the favourite heart on the right.
 */
export function SongTopBar({
  topInset,
  label,
  labelAccessibility,
  onBack,
  favorite,
}: SongTopBarProps) {
  const wide = useIsWideLayout();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.bar,
        {
          height: getTopBarHeight(topInset),
          paddingTop: topInset + TOP_BAR_VERTICAL_PADDING,
        },
      ]}
    >
      <View
        style={[
          styles.inner,
          { paddingHorizontal: wide ? SONG_PAGE_PADDING_WIDE : SONG_PAGE_PADDING },
        ]}
      >
        <Pressable
          testID="back-button"
          accessibilityRole="button"
          accessibilityLabel="Zurück"
          onPress={onBack}
          style={pressStyle(styles.circleButton, {
            hover: styles.circleHover,
            press: styles.circlePress,
            focus: styles.darkFocus,
          })}
        >
          <ArrowLeft size={20} color={colors.cream} strokeWidth={2} />
        </Pressable>

        <Text style={styles.label} accessibilityLabel={labelAccessibility} numberOfLines={1}>
          {label}
        </Text>

        {favorite ? (
          <Pressable
            testID="favorite-button"
            accessibilityRole="button"
            accessibilityLabel={
              favorite.selected ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'
            }
            accessibilityState={{ selected: favorite.selected }}
            // RNW 0.21 drops `accessibilityState`; expose the toggle state as
            // a flat ARIA attribute so it reaches the DOM as well.
            {...({ 'aria-pressed': favorite.selected } as object)}
            onPress={favorite.onPress}
            style={pressStyle(
              [styles.circleButton, favorite.selected ? styles.favoriteActive : null],
              {
                hover: favorite.selected ? styles.favoriteHover : styles.circleHover,
                press: favorite.selected ? styles.favoritePress : styles.circlePress,
                focus: styles.darkFocus,
              },
            )}
          >
            <Heart
              size={19}
              color={colors.cream}
              fill={favorite.selected ? colors.cream : 'transparent'}
              strokeWidth={2}
            />
          </Pressable>
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    backgroundColor: colors.night,
    borderBottomWidth: TOP_BAR_RULE_HEIGHT,
    borderBottomColor: 'rgba(231, 183, 92, 0.34)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 10,
  },
  inner: {
    width: '100%',
    maxWidth: SONG_PAGE_MAX_WIDTH,
    alignSelf: 'center',
    height: TOP_BAR_CONTENT_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 10,
  },
  label: {
    flex: 1,
    textAlign: 'center',
    color: colors.gold,
    fontFamily: fonts.uiSemiBold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.9,
    textTransform: 'uppercase',
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(250, 244, 230, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(250, 244, 230, 0.22)',
  },
  circleHover: {
    backgroundColor: 'rgba(250, 244, 230, 0.18)',
    borderColor: 'rgba(250, 244, 230, 0.36)',
  },
  circlePress: {
    backgroundColor: 'rgba(250, 244, 230, 0.24)',
    transform: [{ scale: 0.94 }],
  },
  favoriteActive: {
    backgroundColor: colors.berry,
    borderColor: 'rgba(250, 244, 230, 0.30)',
    shadowColor: colors.berry,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.36,
    shadowRadius: 10,
    elevation: 5,
  },
  favoriteHover: {
    backgroundColor: colors.berryDeep,
    borderColor: 'rgba(250, 244, 230, 0.42)',
  },
  favoritePress: {
    backgroundColor: colors.berryDeep,
    transform: [{ scale: 0.94 }],
  },
  darkFocus: {
    borderColor: colors.gold,
  },
  placeholder: {
    width: 44,
    height: 44,
  },
});
