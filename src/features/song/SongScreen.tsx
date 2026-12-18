import { useLocalSearchParams } from 'expo-router';

import { getSongById } from '@/lib/songs';

import { SongNotFound } from './SongNotFound';
import { SongReader } from './SongReader';

/**
 * Route component for `/lied/[id]`. Looks up the song from the static content
 * and either mounts a fresh reader (keyed by id, so scroll and toast reset when
 * the route is reused) or the calm not-found fallback.
 */
export function SongScreen() {
  const params = useLocalSearchParams();
  const rawId = params.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const song = getSongById(id);

  if (!song) return <SongNotFound />;

  return <SongReader key={song.id} song={song} />;
}
