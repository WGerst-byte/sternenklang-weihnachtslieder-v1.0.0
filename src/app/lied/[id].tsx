import type { Metadata } from 'expo-router/server';

import { categoryLabels, songs } from '@/data/songs';
import { SongScreen } from '@/features/song/SongScreen';
import { getSongById } from '@/lib/songs';

const NOT_FOUND_TITLE = 'Lied nicht gefunden – Sternenklang';
const NOT_FOUND_DESCRIPTION =
  'Dieses Lied gibt es nicht. Entdecke alle Weihnachtslieder in Sternenklang – offline lesen, mitsingen und teilen.';

function readSongId(params: Record<string, string | string[]>): string | undefined {
  const value = params.id;
  return Array.isArray(value) ? value[0] : value;
}

/** Pre-renders every song page for the static web export. */
export async function generateStaticParams() {
  return songs.map(({ id }) => ({ id }));
}

/** Per-song document title and description, with a calm fallback. */
export async function generateMetadata(
  _request: unknown,
  params: Record<string, string | string[]>,
): Promise<Metadata> {
  const song = getSongById(readSongId(params));

  if (!song) {
    return {
      title: NOT_FOUND_TITLE,
      description: NOT_FOUND_DESCRIPTION,
    };
  }

  const categories = song.categories.map((category) => categoryLabels[category]).join(' · ');

  return {
    title: `${song.title} – Sternenklang`,
    description: `${song.title} (${categories}): Liedtext mit allen Strophen – offline lesen, mitsingen und teilen.`,
  };
}

export default SongScreen;
