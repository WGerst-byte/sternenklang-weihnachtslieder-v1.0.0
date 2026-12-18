import {
  categoryLabels,
  songs as allSongs,
  type Song,
  type SongCategory,
} from '@/data/songs';

export type HomeFilter = 'all' | 'favorites' | SongCategory;

export type FilterDefinition = {
  id: HomeFilter;
  label: string;
};

/** Order in which the filter chips appear on the home screen. */
export const FILTERS: readonly FilterDefinition[] = [
  { id: 'all', label: 'Alle' },
  { id: 'favorites', label: 'Favoriten' },
  { id: 'klassiker', label: categoryLabels.klassiker },
  { id: 'besinnlich', label: categoryLabels.besinnlich },
  { id: 'froehlich', label: categoryLabels.froehlich },
  { id: 'kirchlich', label: categoryLabels.kirchlich },
  { id: 'kinder', label: categoryLabels.kinder },
] as const;

function stripPunctuation(text: string): string {
  return text
    .replace(/[’'`´]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Lower-cases German text and folds umlauts/ß so that a search for
 * "susser glocken" finds "Süßer die Glocken" and "frohliche" finds "Fröhliche".
 */
export function normalizeForSearch(text: string): string {
  return stripPunctuation(
    text
      .toLowerCase()
      .replaceAll('ß', 'ss')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''),
  );
}

/**
 * The second search form spells umlauts the way people type them without a
 * German keyboard ("ue", "oe", "ae"). Indexing both means "suesser",
 * "süsser" and "susser" all find "Süßer".
 */
function transliterateForSearch(text: string): string {
  return stripPunctuation(
    text
      .toLowerCase()
      .replaceAll('ä', 'ae')
      .replaceAll('ö', 'oe')
      .replaceAll('ü', 'ue')
      .replaceAll('ß', 'ss')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''),
  );
}

/**
 * Both folded spellings of a text, separated by a space. Useful for matching
 * query words against short excerpts without having to know how the user
 * typed an umlaut.
 */
export function getSearchForms(text: string): string {
  return `${normalizeForSearch(text)} ${transliterateForSearch(text)}`;
}

function buildHaystack(song: Song): string {
  const raw = [
    song.title,
    String(song.number),
    ...song.credits.flatMap((credit) => [credit.label, credit.value]),
    ...song.categories.map((category) => categoryLabels[category]),
    ...song.stanzas.flatMap((stanza) => [stanza.label, stanza.note ?? '', ...stanza.lines]),
  ].join(' ');
  return getSearchForms(raw);
}

const haystacks = new Map<string, string>(allSongs.map((song) => [song.id, buildHaystack(song)]));

export function getStanzaCount(song: Song): number {
  return song.stanzas.length;
}

export function getStanzaCountLabel(song: Song): string {
  return `${getStanzaCount(song)} ${getStanzaCount(song) === 1 ? 'Strophe' : 'Strophen'}`;
}

export function getSongCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'Lied' : 'Lieder'}`;
}

/** First lyric line, used as a quiet preview on the song list. */
export function getFirstLine(song: Song): string {
  return song.stanzas[0]?.lines[0] ?? '';
}

/** The first category is treated as the primary shelf label. */
export function getPrimaryCategoryLabel(song: Song): string {
  const primary = song.categories[0];
  return primary ? categoryLabels[primary] : '';
}

export function getCategoryLabels(song: Song): string[] {
  return song.categories.map((category) => categoryLabels[category]);
}

export type SongQuery = {
  query?: string;
  filter?: HomeFilter;
  favoriteIds?: readonly string[];
};

/** Filters by search query, active chip and favorites, preserving book order. */
export function filterSongs(songs: readonly Song[], options: SongQuery = {}): Song[] {
  const { query = '', filter = 'all', favoriteIds = [] } = options;
  const tokens = normalizeForSearch(query).split(' ').filter(Boolean);
  const favoriteSet = new Set(favoriteIds);

  return songs.filter((song) => {
    if (filter === 'favorites' && !favoriteSet.has(song.id)) return false;
    if (filter !== 'all' && filter !== 'favorites' && !song.categories.includes(filter)) return false;
    if (tokens.length === 0) return true;
    const haystack = haystacks.get(song.id) ?? buildHaystack(song);
    return tokens.every((token) => haystack.includes(token));
  });
}

export function getSongById(id: string | undefined): Song | undefined {
  if (!id) return undefined;
  return allSongs.find((song) => song.id === id);
}

export function getSongIndex(id: string): number {
  return allSongs.findIndex((song) => song.id === id);
}

export function getAdjacentSongs(id: string): { previous: Song | null; next: Song | null } {
  const index = getSongIndex(id);
  if (index < 0) return { previous: null, next: null };
  return {
    previous: index > 0 ? allSongs[index - 1] : null,
    next: index < allSongs.length - 1 ? allSongs[index + 1] : null,
  };
}

/** Random song id; pass the current id to avoid an immediate repeat. */
export function getRandomSongId(excludeId?: string): string {
  const pool = excludeId ? allSongs.filter((song) => song.id !== excludeId) : allSongs;
  return pool[Math.floor(Math.random() * pool.length)]?.id ?? allSongs[0].id;
}

export function getTotalStanzaCount(): number {
  return allSongs.reduce((total, song) => total + song.stanzas.length, 0);
}

/** Plain-text version used for "Teilen" and "Text kopieren". */
export function formatSongForSharing(song: Song): string {
  const blocks: string[] = [];
  blocks.push(song.title.trim());
  blocks.push(song.credits.map((credit) => `${credit.label}: ${credit.value}`).join('\n'));
  for (const stanza of song.stanzas) {
    const label = stanza.note ? `${stanza.label} (${stanza.note})` : stanza.label;
    blocks.push([label, ...stanza.lines].join('\n'));
  }
  blocks.push('— aus „Sternenklang“');
  return blocks.join('\n\n');
}

export { allSongs as songs };
