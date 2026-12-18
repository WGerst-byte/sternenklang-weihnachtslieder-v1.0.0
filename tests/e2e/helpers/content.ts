/**
 * Content fixture for the E2E suite.
 *
 * The lyrics are imported straight from the generated, content-tested source of
 * truth (`src/data/songs.ts`) so the rendered DOM is always compared against
 * the real song data rather than a hand-copied fixture.
 */
import {
  categoryLabels,
  songs,
  type Song,
  type SongCategory,
  type SongStanza,
} from '../../../src/data/songs';

export { categoryLabels, songs };
export type { Song, SongCategory, SongStanza };

/** Fixed expectations from the content contract (also asserted in content.spec.ts). */
export const TOTAL_SONGS = 20;
export const TOTAL_STANZAS = 57;
export const TOTAL_LINES = 339;

export const EXPECTED_CATEGORY_COUNTS: Record<SongCategory, number> = {
  klassiker: 8,
  besinnlich: 11,
  froehlich: 7,
  kirchlich: 7,
  kinder: 7,
};

export const CATEGORY_ORDER: readonly SongCategory[] = [
  'klassiker',
  'besinnlich',
  'froehlich',
  'kirchlich',
  'kinder',
];

/** The home filter chips in their design order. */
export const FILTER_ORDER = [
  'all',
  'favorites',
  'klassiker',
  'besinnlich',
  'froehlich',
  'kirchlich',
  'kinder',
] as const;

export type TestFilter = (typeof FILTER_ORDER)[number];

/** localStorage key used by the app's AsyncStorage web implementation. */
export const PREFS_STORAGE_KEY = 'sternenklang.preferences.v1';

export function songById(id: string): Song {
  const song = songs.find((candidate) => candidate.id === id);
  if (!song) throw new Error(`Unknown song id in test fixture: ${id}`);
  return song;
}

export function allSongIds(): string[] {
  return songs.map((song) => song.id);
}

export function songsForCategory(category: SongCategory): Song[] {
  return songs.filter((song) => song.categories.includes(category));
}

export function songIdsForCategory(category: SongCategory): string[] {
  return songsForCategory(category).map((song) => song.id);
}

export function getTotalStanzaCount(): number {
  return songs.reduce((total, song) => total + song.stanzas.length, 0);
}

export function getTotalLineCount(): number {
  return songs.reduce(
    (total, song) => total + song.stanzas.reduce((sum, stanza) => sum + stanza.lines.length, 0),
    0,
  );
}

/**
 * Plain-text version of a song, mirroring `formatSongForSharing()` in
 * `src/lib/songs.ts` (kept local because the lib uses the `@/` bundler alias;
 * the text itself comes from the real song data).
 */
export function expectedShareText(song: Song): string {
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

/** Metadata expectations derived from the design contract. */
export function expectedSongTitle(song: Song): string {
  return `${song.title} – Sternenklang`;
}

export function expectedCategoriesLabel(song: Song): string {
  return song.categories.map((category) => categoryLabels[category]).join(' · ');
}

/**
 * Explicit search expectations, derived from the content data and the German
 * folding rules in `src/lib/songs.ts` (`ß`→`ss`, umlauts folded, `ue/oe/ae`
 * transliterations indexed). Kept as literal id lists so a regression in the
 * search algorithm cannot silently change what the tests accept.
 */
export const SEARCH_CASES: readonly { query: string; ids: readonly string[] }[] = [
  { query: 'suesser glocken', ids: ['suesser-die-glocken-nie-klingen'] },
  { query: 'susser', ids: ['suesser-die-glocken-nie-klingen'] },
  { query: 'süsser', ids: ['suesser-die-glocken-nie-klingen'] },
  { query: 'krippe', ids: ['ihr-kinderlein-kommet', 'der-kleine-trommler'] },
  { query: 'frohliche', ids: ['o-du-froehliche'] },
  { query: 'fröhliche', ids: ['o-du-froehliche'] },
  { query: 'glöckchen', ids: ['kling-gloeckchen'] },
  { query: 'gloeckchen', ids: ['kling-gloeckchen'] },
  { query: 'tannenbaum', ids: ['o-tannenbaum'] },
  { query: 'dornwald', ids: ['maria-durch-ein-dornwald-ging'] },
  { query: 'schnee', ids: ['leise-rieselt-der-schnee', 'schneefloeckchen-weissroeckchen'] },
  { query: 'stille nacht', ids: ['stille-nacht', 'der-kleine-trommler'] },
  { query: 'wird’s was geben', ids: ['morgen-kinder-wirds-was-geben'] },
];

/** Filter + query combinations (AND semantics), with literal expected ids. */
export const SEARCH_FILTER_CASES: readonly {
  filter: TestFilter;
  query: string;
  ids: readonly string[];
}[] = [
  { filter: 'besinnlich', query: 'glocken', ids: ['suesser-die-glocken-nie-klingen'] },
  { filter: 'kinder', query: 'krippe', ids: ['ihr-kinderlein-kommet', 'der-kleine-trommler'] },
  { filter: 'froehlich', query: 'frohliche', ids: ['o-du-froehliche'] },
  { filter: 'kirchlich', query: 'nacht', ids: ['es-ist-ein-ros-entsprungen', 'es-wird-scho-glei-dumpa'] },
  { filter: 'kinder', query: 'schnee', ids: ['schneefloeckchen-weissroeckchen'] },
  { filter: 'kinder', query: 'glocken', ids: [] },
];

export const NO_RESULTS_QUERY = 'quarkstrudel';
