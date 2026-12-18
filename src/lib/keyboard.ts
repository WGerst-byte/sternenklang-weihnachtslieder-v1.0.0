import { Platform } from 'react-native';

type WebKeyboardEvent = {
  key?: string;
  nativeEvent?: { key?: string };
  preventDefault?: () => void;
};

/**
 * React Native Web's Pressable handles Enter/Space for `role="button"` on its
 * own, but deliberately leaves `role="link"` alone because a native anchor
 * would handle the key press. Our pressable links are divs, so they need this
 * small explicit handler to stay fully keyboard-operable. Native platforms
 * already activate Pressables through the accessibility layer.
 */
export function webLinkKeyDown(onActivate: () => void): object {
  if (Platform.OS !== 'web') return {};

  return {
    onKeyDown: (event: WebKeyboardEvent) => {
      const key = event.nativeEvent?.key ?? event.key;
      if (key === 'Enter' || key === ' ') {
        event.preventDefault?.();
        onActivate();
      }
    },
  };
}
