import type { PressableStateCallbackType, StyleProp, ViewStyle } from 'react-native';

/**
 * React Native Web enriches the Pressable state with hover and focus flags.
 * Native only reports `pressed`, which is why the extra flags are optional.
 */
export type WebPressState = PressableStateCallbackType & {
  hovered?: boolean;
  focused?: boolean;
};

type PressStyleOptions = {
  hover?: StyleProp<ViewStyle>;
  press?: StyleProp<ViewStyle>;
  focus?: StyleProp<ViewStyle>;
};

/**
 * Builds a Pressable `style` callback with quiet hover, focus and press
 * states. On native the hover/focus flags stay undefined, so only `pressed`
 * takes effect there.
 */
export function pressStyle(base: StyleProp<ViewStyle>, options: PressStyleOptions = {}) {
  return (state: WebPressState): StyleProp<ViewStyle> => [
    base,
    state.hovered ? options.hover : null,
    state.focused ? options.focus : null,
    state.pressed ? options.press : null,
  ];
}
