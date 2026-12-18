import { useEffect } from 'react';
import { Platform } from 'react-native';

/**
 * Keeps the browser tab title in sync during client-side navigation. Static
 * rendering already writes the correct `<title>` for every page; Expo Router's
 * client-side transitions do not re-run `generateMetadata`, so this small
 * effect covers push/back transitions on the web.
 */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = title;
    }
  }, [title]);
}
