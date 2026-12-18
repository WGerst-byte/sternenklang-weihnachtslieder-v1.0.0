import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Snowfall } from '@/components/Snowfall';
import { StarDivider } from '@/components/StarDivider';
import { useAppInsets } from '@/hooks/use-app-insets';
import { songs } from '@/lib/songs';
import { colors, fonts, radii, shadows } from '@/theme/tokens';

import { HeroOrnament } from './HeroOrnament';
import { pressStyle } from './press';
import { SongTopBar } from './SongTopBar';
import { getTopBarHeight } from './song-layout';
import { useIsWideLayout } from './use-is-wide-layout';

/**
 * Calm fallback for an unknown song id: same winter-night language, a clear
 * explanation and one obvious way back to the songbook.
 */
export function SongNotFound() {
  const router = useRouter();
  const insets = useAppInsets();
  const wide = useIsWideLayout();
  const barHeight = getTopBarHeight(insets.top);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);

  const goToLibrary = useCallback(() => {
    router.replace('/');
  }, [router]);

  return (
    <View style={styles.screen} testID="song-screen">
      <LinearGradient
        colors={[colors.night, colors.pine, colors.pineRaised]}
        locations={[0, 0.58, 1]}
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.92, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Snowfall count={14} opacity={0.5} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        contentInsetAdjustmentBehavior="never"
      >
        <View
          style={[
            styles.inner,
            {
              paddingTop: barHeight + (wide ? 46 : 28),
              paddingBottom: insets.bottom + 44,
            },
            wide && styles.innerWide,
          ]}
          testID="song-not-found"
        >
          <HeroOrnament size={wide ? 148 : 118} style={styles.ornament} />

          <Text style={styles.eyebrow}>STERNENKLANG</Text>
          <Text
            accessibilityRole="header"
            testID="not-found-title"
            style={[styles.title, wide && styles.titleWide]}
          >
            Dieses Lied gibt es nicht.
          </Text>

          <StarDivider
            width={98}
            color={colors.gold}
            lineColor="rgba(231, 183, 92, 0.45)"
            style={styles.divider}
          />

          <Text style={styles.body}>
            Vielleicht ist der Link unvollständig. Im Liederbuch warten alle {songs.length}{' '}
            Weihnachtslieder darauf, gelesen und gesungen zu werden.
          </Text>

          <Pressable
            testID="back-to-library"
            accessibilityRole="link"
            accessibilityLabel="Zurück zum Liederbuch"
            onPress={goToLibrary}
            style={pressStyle(styles.homeButton, {
              hover: styles.homeButtonHover,
              press: styles.homeButtonPress,
              focus: styles.homeButtonFocus,
            })}
          >
            <ArrowLeft size={17} color={colors.ink} strokeWidth={2.2} />
            <Text style={styles.homeButtonText}>Zurück zum Liederbuch</Text>
          </Pressable>
        </View>
      </ScrollView>

      <SongTopBar topInset={insets.top} label="STERNENKLANG" onBack={handleBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    position: 'relative',
    backgroundColor: colors.night,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  inner: {
    width: '100%',
    maxWidth: 500,
    alignItems: 'center',
  },
  innerWide: {
    maxWidth: 560,
  },
  ornament: {
    marginBottom: 12,
  },
  eyebrow: {
    color: colors.gold,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10.5,
    lineHeight: 15,
    letterSpacing: 2.6,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 14,
    color: colors.cream,
    fontFamily: fonts.display,
    fontSize: 36,
    lineHeight: 43,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  titleWide: {
    fontSize: 48,
    lineHeight: 56,
    letterSpacing: -0.8,
  },
  divider: {
    marginTop: 24,
    marginBottom: 20,
  },
  body: {
    maxWidth: 390,
    color: colors.sage,
    fontFamily: fonts.ui,
    fontSize: 14.5,
    lineHeight: 23,
    letterSpacing: 0.1,
    textAlign: 'center',
  },
  homeButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 9,
    marginTop: 28,
    paddingVertical: 14,
    paddingHorizontal: 24,
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.cream,
    borderRadius: radii.pill,
    ...shadows.floating,
  },
  homeButtonHover: {
    backgroundColor: colors.goldBright,
    borderColor: colors.goldBright,
  },
  homeButtonPress: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
    transform: [{ scale: 0.98 }],
  },
  homeButtonFocus: {
    borderColor: colors.gold,
  },
  homeButtonText: {
    color: colors.ink,
    fontFamily: fonts.uiSemiBold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.2,
  },
});
