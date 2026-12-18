import { Copy, Minus, Plus, Share2 } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tapFeedback } from '@/lib/feedback';
import { useAppSettings } from '@/providers/app-settings';
import {
  colors,
  DEFAULT_LYRIC_SIZE,
  fonts,
  LYRIC_SIZE_MAX,
  LYRIC_SIZE_MIN,
  lyricSizes,
  radii,
  shadows,
} from '@/theme/tokens';

import { pressStyle } from './press';

type ReadingToolbarProps = {
  onCopy: () => void | Promise<void>;
  onShare: () => void | Promise<void>;
};

const FONT_HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 4 } as const;

/**
 * Floating card above the lyrics: reading size stepper on the left, clearly
 * labelled copy and share actions on the right. Wraps gracefully on very
 * narrow screens.
 */
export function ReadingToolbar({ onCopy, onShare }: ReadingToolbarProps) {
  const { lyricSize, setLyricSize } = useAppSettings();
  const index = Math.min(LYRIC_SIZE_MAX, Math.max(LYRIC_SIZE_MIN, lyricSize));
  const size = lyricSizes[index] ?? lyricSizes[DEFAULT_LYRIC_SIZE];
  const atMin = index <= LYRIC_SIZE_MIN;
  const atMax = index >= LYRIC_SIZE_MAX;

  const handleDecrease = () => {
    if (atMin) return;
    tapFeedback();
    setLyricSize(index - 1);
  };

  const handleIncrease = () => {
    if (atMax) return;
    tapFeedback();
    setLyricSize(index + 1);
  };

  return (
    <View style={styles.card} testID="reading-toolbar">
      <View style={styles.sizeGroup}>
        <Text style={styles.eyebrow}>Schriftgröße</Text>
        <View style={styles.stepper}>
          <Pressable
            testID="font-decrease"
            accessibilityRole="button"
            accessibilityLabel="Schrift kleiner"
            accessibilityHint="Verkleinert den Liedtext"
            accessibilityState={{ disabled: atMin }}
            disabled={atMin}
            hitSlop={FONT_HIT_SLOP}
            onPress={handleDecrease}
            style={pressStyle([styles.stepButton, atMin ? styles.stepDisabled : null], {
              hover: styles.stepButtonHover,
              press: styles.stepButtonPress,
              focus: styles.lightFocus,
            })}
          >
            <Text style={[styles.aSmall, atMin && styles.disabledInk]}>A</Text>
            <Minus size={10} color={atMin ? colors.inkFaint : colors.ink} strokeWidth={2.6} />
          </Pressable>

          <Text
            testID="font-size-label"
            accessibilityLabel={`Schriftgröße: ${size.label}`}
            accessibilityLiveRegion="polite"
            style={styles.sizeLabel}
          >
            {size.label}
          </Text>

          <Pressable
            testID="font-increase"
            accessibilityRole="button"
            accessibilityLabel="Schrift größer"
            accessibilityHint="Vergrößert den Liedtext"
            accessibilityState={{ disabled: atMax }}
            disabled={atMax}
            hitSlop={FONT_HIT_SLOP}
            onPress={handleIncrease}
            style={pressStyle([styles.stepButton, atMax ? styles.stepDisabled : null], {
              hover: styles.stepButtonHover,
              press: styles.stepButtonPress,
              focus: styles.lightFocus,
            })}
          >
            <Text style={[styles.aBig, atMax && styles.disabledInk]}>A</Text>
            <Plus size={12} color={atMax ? colors.inkFaint : colors.ink} strokeWidth={2.6} />
          </Pressable>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          testID="copy-song"
          accessibilityRole="button"
          accessibilityLabel="Liedtext kopieren"
          accessibilityHint="Kopiert den Liedtext mit allen Strophen"
          onPress={() => {
            void onCopy();
          }}
          style={pressStyle([styles.action, styles.copyAction], {
            hover: styles.copyHover,
            press: styles.copyPress,
            focus: styles.lightFocus,
          })}
        >
          <Copy size={16} color={colors.goldText} strokeWidth={2.1} />
          <Text style={styles.actionLabelCopy}>Kopieren</Text>
        </Pressable>

        <Pressable
          testID="share-song"
          accessibilityRole="button"
          accessibilityLabel="Lied teilen"
          accessibilityHint="Öffnet das Teilen-Menü"
          onPress={() => {
            void onShare();
          }}
          style={pressStyle([styles.action, styles.shareAction], {
            hover: styles.shareHover,
            press: styles.sharePress,
            focus: styles.darkFocus,
          })}
        >
          <Share2 size={16} color={colors.goldBright} strokeWidth={2.1} />
          <Text style={styles.actionLabelShare}>Teilen</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    columnGap: 10,
    rowGap: 12,
    padding: 12,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.lg,
    ...shadows.soft,
  },
  sizeGroup: {
    flexShrink: 0,
  },
  eyebrow: {
    marginLeft: 2,
    marginBottom: 5,
    color: colors.inkSoft,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10,
    lineHeight: 15,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 2,
  },
  stepButton: {
    width: 44,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 1,
    backgroundColor: colors.paperWarm,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.sm,
  },
  stepDisabled: {
    opacity: 0.45,
  },
  stepButtonHover: {
    backgroundColor: colors.cream,
    borderColor: colors.lineStrong,
  },
  stepButtonPress: {
    backgroundColor: colors.sand,
    transform: [{ scale: 0.96 }],
  },
  aSmall: {
    marginTop: 2,
    color: colors.ink,
    fontFamily: fonts.uiSemiBold,
    fontSize: 14,
    lineHeight: 18,
  },
  aBig: {
    color: colors.ink,
    fontFamily: fonts.uiSemiBold,
    fontSize: 18,
    lineHeight: 22,
  },
  disabledInk: {
    color: colors.inkFaint,
  },
  sizeLabel: {
    minWidth: 50,
    paddingHorizontal: 2,
    textAlign: 'center',
    color: colors.ink,
    fontFamily: fonts.uiSemiBold,
    fontSize: 12.5,
    lineHeight: 18,
    letterSpacing: 0.2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    marginLeft: 'auto',
  },
  action: {
    width: 68,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    rowGap: 1,
    borderWidth: 1,
    borderRadius: 15,
  },
  copyAction: {
    backgroundColor: colors.paperWarm,
    borderColor: colors.line,
  },
  copyHover: {
    backgroundColor: colors.cream,
    borderColor: colors.goldLine,
  },
  copyPress: {
    backgroundColor: colors.sand,
    transform: [{ scale: 0.97 }],
  },
  shareAction: {
    backgroundColor: colors.pine,
    borderColor: colors.pine,
  },
  shareHover: {
    backgroundColor: colors.moss,
    borderColor: colors.moss,
  },
  sharePress: {
    backgroundColor: colors.pineRaised,
    transform: [{ scale: 0.97 }],
  },
  actionLabelCopy: {
    color: colors.ink,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 0.2,
  },
  actionLabelShare: {
    color: colors.cream,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 0.2,
  },
  lightFocus: {
    borderColor: colors.goldText,
  },
  darkFocus: {
    borderColor: colors.gold,
  },
});
