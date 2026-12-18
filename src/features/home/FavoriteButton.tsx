import { Heart } from 'lucide-react-native';
import { useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet } from 'react-native';

import { colors, shadows } from '@/theme/tokens';

import { FocusRing } from './FocusRing';
import { toggleAriaProps } from './a11y';

type FavoriteButtonProps = {
  songId: string;
  songTitle: string;
  isFavorite: boolean;
  reducedMotion: boolean;
  onToggle: (songId: string) => void;
};

/**
 * The row's single right-hand control: a quiet outlined heart when idle and a
 * berry wax-seal when saved. A small pop animation confirms a new favourite
 * (skipped when reduced motion is requested).
 */
export function FavoriteButton({
  songId,
  songTitle,
  isFavorite,
  reducedMotion,
  onToggle,
}: FavoriteButtonProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [scale] = useState(() => new Animated.Value(1));

  const handlePress = () => {
    if (!isFavorite && !reducedMotion) {
      scale.stopAnimation();
      scale.setValue(1);
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.24,
          duration: 130,
          easing: Easing.out(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 4,
          tension: 160,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();
    }
    onToggle(songId);
  };

  const label = isFavorite
    ? `Aus Favoriten entfernen: ${songTitle}`
    : `Zu Favoriten hinzufügen: ${songTitle}`;

  return (
    <Pressable
      testID={`favorite-${songId}`}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFavorite }}
      {...toggleAriaProps(isFavorite)}
      onPress={handlePress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.button,
        isFavorite ? styles.active : styles.idle,
        hovered && (isFavorite ? styles.activeHover : styles.idleHover),
        focused && !isFavorite && styles.idleFocused,
        pressed && (isFavorite ? styles.activePressed : styles.idlePressed),
      ]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Heart
          size={18}
          color={isFavorite ? colors.cream : hovered || focused ? colors.berry : colors.inkSoft}
          fill={isFavorite ? colors.cream : 'none'}
          strokeWidth={isFavorite ? 2 : 1.9}
        />
      </Animated.View>
      <FocusRing visible={focused} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    position: 'relative',
    width: 44,
  },
  idle: {
    backgroundColor: colors.paper,
    borderColor: colors.line,
  },
  idleHover: {
    backgroundColor: colors.berrySoft,
    borderColor: colors.berry,
  },
  idleFocused: {
    backgroundColor: colors.paperWarm,
    borderColor: colors.berry,
  },
  idlePressed: {
    backgroundColor: colors.berrySoft,
    borderColor: colors.berry,
    transform: [{ scale: 0.94 }],
  },
  active: {
    ...shadows.soft,
    backgroundColor: colors.berry,
    borderColor: colors.berry,
    shadowColor: colors.berryDeep,
    shadowOpacity: 0.28,
    shadowRadius: 8,
  },
  activeHover: {
    backgroundColor: colors.berryDeep,
    borderColor: colors.berryDeep,
  },
  activePressed: {
    backgroundColor: colors.berryDeep,
    borderColor: colors.berryDeep,
    transform: [{ scale: 0.94 }],
  },
});
