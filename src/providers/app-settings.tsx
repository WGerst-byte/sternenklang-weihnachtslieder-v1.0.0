import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { songs } from '@/data/songs';
import { DEFAULT_LYRIC_SIZE, LYRIC_SIZE_MAX, LYRIC_SIZE_MIN } from '@/theme/tokens';

const STORAGE_KEY = 'sternenklang.preferences.v1';
const validSongIds = new Set(songs.map((song) => song.id));

type PersistedPreferences = {
  favoriteIds: string[];
  lyricSize: number;
};

type AppSettingsValue = {
  /** False until stored preferences have been read on startup. */
  hydrated: boolean;
  favoriteIds: string[];
  favoriteCount: number;
  isFavorite: (songId: string) => boolean;
  toggleFavorite: (songId: string) => void;
  /** Index into `lyricSizes` (0 = small … 3 = XL). */
  lyricSize: number;
  setLyricSize: (size: number) => void;
};

const AppSettingsContext = createContext<AppSettingsValue | null>(null);

function clampLyricSize(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_LYRIC_SIZE;
  return Math.min(LYRIC_SIZE_MAX, Math.max(LYRIC_SIZE_MIN, Math.round(value)));
}

function parseStoredPreferences(raw: string | null): PersistedPreferences | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedPreferences> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    const favoriteIds = Array.isArray(parsed.favoriteIds)
      ? [...new Set(parsed.favoriteIds.filter((id): id is string => typeof id === 'string'))].filter(
          (id) => validSongIds.has(id),
        )
      : [];

    const lyricSize =
      typeof parsed.lyricSize === 'number' ? clampLyricSize(parsed.lyricSize) : DEFAULT_LYRIC_SIZE;

    return { favoriteIds, lyricSize };
  } catch {
    return null;
  }
}

/**
 * Small, dependency-light preferences store. Favorites and the chosen reading
 * size survive app restarts (and browser reloads on the web) via AsyncStorage.
 * Everything stays on the device – there is no account and no network call.
 */
export function AppSettingsProvider({ children }: PropsWithChildren) {
  const [hydrated, setHydrated] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [lyricSize, setLyricSizeState] = useState<number>(DEFAULT_LYRIC_SIZE);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        const stored = parseStoredPreferences(raw);
        if (!active) return;
        if (stored) {
          setFavoriteIds(stored.favoriteIds);
          setLyricSizeState(stored.lyricSize);
        }
      } catch {
        // Storage can be unavailable (e.g. strict private mode). The app remains
        // fully usable, the preferences simply last for this session only.
      } finally {
        if (active) setHydrated(true);
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: PersistedPreferences = { favoriteIds, lyricSize };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload)).catch(() => {
      // Persisting is best-effort; never interrupt reading or singing.
    });
  }, [favoriteIds, hydrated, lyricSize]);

  const isFavorite = useCallback((songId: string) => favoriteIds.includes(songId), [favoriteIds]);

  const toggleFavorite = useCallback((songId: string) => {
    if (!validSongIds.has(songId)) return;
    setFavoriteIds((current) =>
      current.includes(songId) ? current.filter((id) => id !== songId) : [...current, songId],
    );
  }, []);

  const setLyricSize = useCallback((size: number) => {
    setLyricSizeState(clampLyricSize(size));
  }, []);

  const value = useMemo<AppSettingsValue>(
    () => ({
      hydrated,
      favoriteIds,
      favoriteCount: favoriteIds.length,
      isFavorite,
      toggleFavorite,
      lyricSize,
      setLyricSize,
    }),
    [favoriteIds, hydrated, isFavorite, lyricSize, setLyricSize, toggleFavorite],
  );

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>;
}

export function useAppSettings(): AppSettingsValue {
  const context = useContext(AppSettingsContext);
  if (!context) {
    throw new Error('useAppSettings must be used inside <AppSettingsProvider>.');
  }
  return context;
}
