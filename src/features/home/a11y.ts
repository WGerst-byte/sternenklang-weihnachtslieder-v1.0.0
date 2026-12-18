/**
 * react-native-web 0.21 ignores `accessibilityState`, so selected/disabled
 * state is mirrored as flat ARIA attributes for the web DOM. Native platforms
 * continue to receive the classic `accessibilityState` object.
 */
export type ToggleAriaProps = {
  'aria-selected'?: boolean;
  'aria-pressed'?: boolean;
  'aria-disabled'?: boolean;
};

export function toggleAriaProps(selected: boolean, disabled = false): ToggleAriaProps {
  return {
    'aria-pressed': selected,
    'aria-selected': selected,
    ...(disabled ? { 'aria-disabled': true } : {}),
  };
}
