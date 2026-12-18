import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const zeroInsets = { top: 0, right: 0, bottom: 0, left: 0 } as const;

/**
 * Native safe-area insets. On the web Expo Router intentionally disables
 * runtime measurements; the browser's layout handles the notches there, so we
 * return zero to keep static rendering and hydration identical.
 */
export function useAppInsets() {
  const insets = useSafeAreaInsets();
  if (Platform.OS === 'web') return zeroInsets;
  return insets;
}
