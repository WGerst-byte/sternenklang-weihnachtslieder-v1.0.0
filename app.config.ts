import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Optional sub-path for static web hosting, e.g. "/weihnachtslieder-app" when
 * the PWA is served from a GitHub Pages project site. Leave empty for local
 * development and for root-domain deployments.
 */
const rawBasePath = process.env.EXPO_BASE_PATH ?? '';
const basePath = rawBasePath ? `/${rawBasePath.replace(/^\/+|\/+$/g, '')}` : '';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Sternenklang',
  slug: 'sternenklang-weihnachtslieder',
  description:
    'Sternenklang – 20 bekannte deutsche Weihnachtslieder mit vollständigen Texten, offline-fähig, liebevoll gestaltet für Android, iOS und Web.',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'sternenklang',
  userInterfaceStyle: 'light',
  backgroundColor: '#071B17',
  primaryColor: '#0B2A22',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'de.sternenklang.weihnachtslieder',
    // Starting value only: `eas.json` uses "remote" as appVersionSource, so
    // EAS manages and auto-increments buildNumber/versionCode for stores.
    buildNumber: '1',
    config: {
      usesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'de.sternenklang.weihnachtslieder',
    versionCode: 1,
    predictiveBackGestureEnabled: false,
    adaptiveIcon: {
      backgroundColor: '#071B17',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
    // PWA/SEO metadata. The authoritative web app manifest is the static
    // `public/manifest.webmanifest` (relative URLs, so it works under any
    // base path); these fields keep the native/web config in sync for tooling
    // that reads the Expo config.
    name: 'Sternenklang – Weihnachtslieder',
    shortName: 'Sternenklang',
    description:
      '20 bekannte deutsche Weihnachtslieder mit vollständigen Texten, liebevoll gestaltet für stille Abende. Offline lesen, mitsingen und teilen – ganz ohne Netz.',
    lang: 'de',
    themeColor: '#071B17',
    backgroundColor: '#071B17',
    display: 'standalone',
    orientation: 'portrait-primary',
    startUrl: './',
    scope: './',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#071B17',
        image: './assets/images/splash-icon.png',
        imageWidth: 180,
        resizeMode: 'contain',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
    baseUrl: basePath || undefined,
  },
});
