import { isAvailableAsync } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Whether the screen can actually be kept awake on this platform. Native
 * devices always can; browsers only when the Screen Wake Lock API exists.
 * The footer note that mentions the auto-on screen is only shown when this
 * returns `true`.
 */
export function useKeepAwakeAvailable(): boolean {
  const [available, setAvailable] = useState(Platform.OS !== 'web');

  useEffect(() => {
    let active = true;

    isAvailableAsync()
      .then((supported) => {
        if (active) setAvailable(supported);
      })
      .catch(() => {
        if (active) setAvailable(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return available;
}
