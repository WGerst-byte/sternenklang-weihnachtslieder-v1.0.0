import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowRight, Home } from 'lucide-react-native';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Snowfall } from '@/components/Snowfall';
import { StarDivider } from '@/components/StarDivider';
import { useAppInsets } from '@/hooks/use-app-insets';
import { colors, fonts, radii, spacing } from '@/theme/tokens';

export default function NotFoundScreen() {
  const router = useRouter();
  const insets = useAppInsets();

  return (
    <View testID="not-found-screen" style={styles.screen}>
      <LinearGradient
        colors={[colors.night, colors.pine, '#123A2F']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.95, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.snowLayer}>
        <Snowfall count={14} opacity={0.65} />
      </View>

      <View
        style={[
          styles.content,
          { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xxl },
        ]}
      >
        <Image
          source={require('@/assets/images/icon.png')}
          style={styles.mark}
          accessibilityLabel="Sternenklang"
        />
        <Text style={styles.eyebrow}>SEITE NICHT GEFUNDEN</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Diese Seite klingt leider nicht.
        </Text>
        <StarDivider width={104} style={styles.divider} />
        <Text style={styles.copy}>
          Vielleicht hat sich der Link verlaufen. Im Liederbuch warten alle 20 Weihnachtslieder auf
          dich.
        </Text>

        <Pressable
          testID="not-found-home"
          accessibilityRole="button"
          accessibilityLabel="Zurück zum Liederbuch"
          onPress={() => router.replace('/')}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Home size={17} color={colors.pine} strokeWidth={2.2} />
          <Text style={styles.buttonText}>Zurück zum Liederbuch</Text>
          <ArrowRight size={16} color={colors.pine} strokeWidth={2} style={styles.buttonIcon} />
        </Pressable>

        <Text style={styles.signature}>Sternenklang · Weihnachtslieder</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.night,
    flex: 1,
  },
  snowLayer: {
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    top: 0,
  },
  content: {
    alignItems: 'center',
    alignSelf: 'center',
    flex: 1,
    justifyContent: 'center',
    maxWidth: 500,
    paddingHorizontal: spacing.xl,
    width: '100%',
  },
  mark: {
    borderRadius: 16,
    height: 68,
    marginBottom: spacing.xl,
    width: 68,
  },
  eyebrow: {
    color: colors.gold,
    fontFamily: fonts.uiSemiBold,
    fontSize: 10,
    letterSpacing: 2.4,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  title: {
    color: colors.cream,
    fontFamily: fonts.display,
    fontSize: 36,
    lineHeight: 44,
    textAlign: 'center',
  },
  divider: {
    marginBottom: spacing.lg,
    marginTop: spacing.xl,
  },
  copy: {
    color: colors.sage,
    fontFamily: fonts.ui,
    fontSize: 15,
    lineHeight: 24,
    maxWidth: 360,
    textAlign: 'center',
  },
  button: {
    alignItems: 'center',
    backgroundColor: colors.gold,
    borderRadius: radii.pill,
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.xxl,
    minHeight: 52,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  buttonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.985 }],
  },
  buttonText: {
    color: colors.pine,
    fontFamily: fonts.uiBold,
    fontSize: 15,
  },
  buttonIcon: {
    marginLeft: 2,
  },
  signature: {
    color: colors.sage,
    fontFamily: fonts.uiMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    marginTop: spacing.xxl,
    opacity: 0.72,
    textTransform: 'uppercase',
  },
});
