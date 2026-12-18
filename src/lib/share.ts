import * as Clipboard from 'expo-clipboard';
import { Platform, Share } from 'react-native';

import type { Song } from '@/data/songs';
import { formatSongForSharing } from '@/lib/songs';

export type CopyResult = 'copied' | 'failed';
export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Copies a formatted, attribution-preserving text version of the song. */
export async function copySongText(song: Song): Promise<CopyResult> {
  try {
    const written = await Clipboard.setStringAsync(formatSongForSharing(song));
    return written === false ? 'failed' : 'copied';
  } catch {
    return 'failed';
  }
}

/**
 * Native: opens the system share sheet.
 * Web: uses the Web Share API when available and falls back to copying.
 */
export async function shareSongText(song: Song): Promise<ShareResult> {
  const message = formatSongForSharing(song);

  if (Platform.OS === 'web') {
    const nav = typeof navigator === 'undefined' ? undefined : navigator;
    if (nav && typeof nav.share === 'function') {
      try {
        await nav.share({ title: `${song.title} – Sternenklang`, text: message });
        return 'shared';
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return 'cancelled';
        // Permission/policy errors fall through to the clipboard fallback.
      }
    }
    try {
      const written = await Clipboard.setStringAsync(message);
      return written === false ? 'failed' : 'copied';
    } catch {
      return 'failed';
    }
  }

  try {
    const result = await Share.share({
      title: `${song.title} – Sternenklang`,
      message,
    });
    if (result.action === Share.dismissedAction) return 'cancelled';
    return 'shared';
  } catch {
    return 'failed';
  }
}
