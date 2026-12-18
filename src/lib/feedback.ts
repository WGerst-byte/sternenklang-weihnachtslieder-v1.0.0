import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Tactile feedback helpers. They are intentionally quiet and fail silently on
 * devices/browsers without haptics so that interactions never feel blocked.
 */
function isNative(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export function tapFeedback(): void {
  if (!isNative()) return;
  void Haptics.selectionAsync().catch(() => {});
}

export function pressFeedback(): void {
  if (!isNative()) return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function successFeedback(): void {
  if (!isNative()) return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

export function warningFeedback(): void {
  if (!isNative()) return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
}
