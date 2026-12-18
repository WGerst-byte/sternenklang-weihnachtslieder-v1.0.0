import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import {
  Fraunces_600SemiBold,
  Fraunces_600SemiBold_Italic,
  Fraunces_700Bold,
} from '@expo-google-fonts/fraunces';
import {
  Lora_400Regular,
  Lora_400Regular_Italic,
} from '@expo-google-fonts/lora';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { AppSettingsProvider } from '@/providers/app-settings';
import { colors, fonts } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync().catch(() => {
  // The splash screen is native-only and may already be hidden on web.
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [fonts.display]: Fraunces_700Bold,
    [fonts.displaySemi]: Fraunces_600SemiBold,
    [fonts.displayItalic]: Fraunces_600SemiBold_Italic,
    [fonts.lyric]: Lora_400Regular,
    [fonts.lyricItalic]: Lora_400Regular_Italic,
    [fonts.ui]: DMSans_400Regular,
    [fonts.uiMedium]: DMSans_500Medium,
    [fonts.uiSemiBold]: DMSans_600SemiBold,
    [fonts.uiBold]: DMSans_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontError, fontsLoaded]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <AppSettingsProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: Platform.OS === 'web' ? 'none' : 'slide_from_right',
          contentStyle: { backgroundColor: colors.night },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="lied/[id]" />
        <Stack.Screen name="+not-found" options={{ title: 'Seite nicht gefunden' }} />
      </Stack>
    </AppSettingsProvider>
  );
}
