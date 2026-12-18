/**
 * Test-only helpers and content expectations for the song library.
 *
 * Everything in this file is deliberately independent of
 * `scripts/parse-songs.mjs`: the tests re-parse
 * `content/weihnachtslieder-original.md` themselves (stopping at the first
 * `## 💎 Zusammenfassung` heading) and compare the result with the generated
 * `src/data/songs.ts`. Only Node built-ins and repo-relative paths are used.
 */

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SUPPORT_DIR = dirname(fileURLToPath(import.meta.url));

export const APP_ROOT = resolve(SUPPORT_DIR, '..', '..', '..');
export const SOURCE_PATH = join(APP_ROOT, 'content', 'weihnachtslieder-original.md');
export const SONGS_TS_PATH = join(APP_ROOT, 'src', 'data', 'songs.ts');
export const SCRIPT_PATH = join(APP_ROOT, 'scripts', 'parse-songs.mjs');

/** Exact slug order required by the app contract. */
export const EXPECTED_SLUGS = [
  'stille-nacht',
  'o-du-froehliche',
  'o-tannenbaum',
  'ihr-kinderlein-kommet',
  'leise-rieselt-der-schnee',
  'suesser-die-glocken-nie-klingen',
  'es-ist-ein-ros-entsprungen',
  'vom-himmel-hoch',
  'macht-hoch-die-tuer',
  'tochter-zion',
  'in-der-weihnachtsbaeckerei',
  'alle-jahre-wieder',
  'kling-gloeckchen',
  'lasst-uns-froh-und-munter-sein',
  'schneefloeckchen-weissroeckchen',
  'morgen-kinder-wirds-was-geben',
  'maria-durch-ein-dornwald-ging',
  'es-wird-scho-glei-dumpa',
  'herbei-o-ihr-glaeubgen',
  'der-kleine-trommler',
];

/**
 * Exact titles as written in the source headings. Song 16 deliberately keeps
 * the typographic apostrophe (U+2019) from its heading.
 */
export const EXPECTED_TITLES = [
  'Stille Nacht, heilige Nacht',
  'O du fröhliche',
  'O Tannenbaum',
  'Ihr Kinderlein, kommet',
  'Leise rieselt der Schnee',
  'Süßer die Glocken nie klingen',
  'Es ist ein Ros entsprungen',
  'Vom Himmel hoch, da komm ich her',
  'Macht hoch die Tür',
  'Tochter Zion, freue dich',
  'In der Weihnachtsbäckerei',
  'Alle Jahre wieder',
  'Kling, Glöckchen, klingelingeling',
  'Lasst uns froh und munter sein',
  'Schneeflöckchen, Weißröckchen',
  'Morgen, Kinder, wird’s was geben',
  'Maria durch ein Dornwald ging',
  'Es wird scho glei dumpa',
  "Herbei, o ihr Gläub'gen",
  'Der kleine Trommler',
];

/**
 * Source stanza numbers (not a 1..n renumbering). Song 8 jumps from 2 to 6,
 * song 9 from 1 to 4 to 5, and song 18 splits its first label.
 */
export const EXPECTED_STANZA_NUMBERS = [
  [1, 2, 3],
  [1, 2, 3],
  [1, 2, 3],
  [1, 2, 3],
  [1, 2, 3],
  [1, 2, 3],
  [1, 2],
  [1, 2, 6],
  [1, 4, 5],
  [1, 2],
  [1, 2, 3],
  [1, 2, 3],
  [1, 2, 3],
  [1, 2, 3],
  [1, 2, 3, 4],
  [1, 2],
  [1, 2, 3],
  [1, 2],
  [1, 2, 3],
  [1, 2, 3],
];

export const EXPECTED_CATEGORY_LABELS = {
  klassiker: 'Klassiker',
  besinnlich: 'Besinnlich',
  froehlich: 'Fröhlich',
  kirchlich: 'Kirchlich',
  kinder: 'Für Kinder',
};

export const EXPECTED_CATEGORIES = {
  'stille-nacht': ['klassiker', 'besinnlich'],
  'o-du-froehliche': ['klassiker', 'froehlich'],
  'o-tannenbaum': ['klassiker', 'besinnlich'],
  'ihr-kinderlein-kommet': ['klassiker', 'kinder'],
  'leise-rieselt-der-schnee': ['klassiker', 'besinnlich'],
  'suesser-die-glocken-nie-klingen': ['klassiker', 'besinnlich'],
  'es-ist-ein-ros-entsprungen': ['kirchlich', 'besinnlich'],
  'vom-himmel-hoch': ['kirchlich', 'klassiker'],
  'macht-hoch-die-tuer': ['kirchlich', 'besinnlich'],
  'tochter-zion': ['kirchlich', 'froehlich'],
  'in-der-weihnachtsbaeckerei': ['kinder', 'froehlich'],
  'alle-jahre-wieder': ['klassiker', 'besinnlich'],
  'kling-gloeckchen': ['kinder', 'froehlich'],
  'lasst-uns-froh-und-munter-sein': ['kinder', 'froehlich'],
  'schneefloeckchen-weissroeckchen': ['kinder', 'besinnlich'],
  'morgen-kinder-wirds-was-geben': ['kinder', 'froehlich'],
  'maria-durch-ein-dornwald-ging': ['kirchlich', 'besinnlich'],
  'es-wird-scho-glei-dumpa': ['besinnlich', 'kirchlich'],
  'herbei-o-ihr-glaeubgen': ['kirchlich', 'froehlich'],
  'der-kleine-trommler': ['kinder', 'besinnlich'],
};

export const ALLOWED_CREDIT_LABELS = ['Text', 'Melodie', 'Text und Melodie', 'Text und Musik'];

/**
 * Every credit exactly as it appears in the source, in source order. The
 * trailing markdown hard-break spaces after some credit lines are formatting,
 * not part of the credit value, and are therefore not included.
 */
export const EXPECTED_CREDITS = {
  'stille-nacht': [
    { label: 'Text', value: 'Joseph Mohr (1816)' },
    { label: 'Melodie', value: 'Franz Xaver Gruber (1818)' },
  ],
  'o-du-froehliche': [
    { label: 'Text', value: 'Johannes Daniel Falk (1819), Heinrich Holzschuher (1829)' },
  ],
  'o-tannenbaum': [{ label: 'Text', value: 'August Zarnack (1819), Ernst Anschütz (1824)' }],
  'ihr-kinderlein-kommet': [{ label: 'Text', value: 'Christoph von Schmid (1798)' }],
  'leise-rieselt-der-schnee': [{ label: 'Text', value: 'Eduard Ebel (1895)' }],
  'suesser-die-glocken-nie-klingen': [{ label: 'Text', value: 'Friedrich Wilhelm Kritzinger (1856)' }],
  'es-ist-ein-ros-entsprungen': [
    { label: 'Text', value: '16. Jahrhundert, Strophe 2: Michael Praetorius (1609)' },
  ],
  'vom-himmel-hoch': [{ label: 'Text und Melodie', value: 'Martin Luther (1534/1539)' }],
  'macht-hoch-die-tuer': [{ label: 'Text', value: 'Georg Weissel (1623)' }],
  'tochter-zion': [
    { label: 'Text', value: 'Friedrich Heinrich Ranke (1826)' },
    { label: 'Melodie', value: 'Georg Friedrich Händel' },
  ],
  'in-der-weihnachtsbaeckerei': [{ label: 'Text und Musik', value: 'Rolf Zuckowski (1987)' }],
  'alle-jahre-wieder': [
    { label: 'Text', value: 'Wilhelm Hey (1837)' },
    { label: 'Melodie', value: 'Friedrich Silcher (1842)' },
  ],
  'kling-gloeckchen': [{ label: 'Text', value: 'Karl Enslin (1814–1875)' }],
  'lasst-uns-froh-und-munter-sein': [
    { label: 'Text und Melodie', value: 'aus dem 19. Jahrhundert (Rheinland/Hunsrück)' },
  ],
  'schneefloeckchen-weissroeckchen': [{ label: 'Text', value: 'nach Hedwig Haberkern (1869)' }],
  'morgen-kinder-wirds-was-geben': [
    { label: 'Text', value: 'Karl Friedrich Splittegarb (1795)' },
    { label: 'Melodie', value: 'Carl Gottlieb Hering (1809)' },
  ],
  'maria-durch-ein-dornwald-ging': [{ label: 'Text und Melodie', value: 'unbekannt (16. Jahrhundert)' }],
  'es-wird-scho-glei-dumpa': [
    { label: 'Text', value: 'Anton Reidinger (1839–1912)' },
    { label: 'Melodie', value: 'trad. Marienlied (publ. 1765)' },
  ],
  'herbei-o-ihr-glaeubgen': [
    { label: 'Text', value: 'Friedrich Heinrich Ranke (1826)' },
    { label: 'Melodie', value: 'John Francis Wade (1743)' },
  ],
  'der-kleine-trommler': [
    { label: 'Text und Melodie', value: 'traditionell (übersetzt aus dem Englischen)' },
  ],
};

export function readSourceText() {
  return readFileSync(SOURCE_PATH, 'utf8');
}

export function readGeneratedText() {
  return readFileSync(SONGS_TS_PATH, 'utf8');
}

/** Source lines with BOM/CRLF normalised, exactly as a text reader sees them. */
export function normalisedSourceLines() {
  return readSourceText()
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n');
}

/** 0-based indexes of every `## … Zusammenfassung` heading in the raw file. */
export function summaryHeadingIndexes(lines = normalisedSourceLines()) {
  return lines.reduce((indexes, line, index) => {
    if (/^##[ \t]+.*Zusammenfassung/.test(line)) {
      indexes.push(index);
    }
    return indexes;
  }, []);
}

/** All lines before the first summary heading (i.e. the first copy only). */
export function firstCopyLines() {
  const lines = normalisedSourceLines();
  const [firstSummaryIndex] = summaryHeadingIndexes(lines);
  if (firstSummaryIndex === undefined) {
    throw new Error('Fixture error: the source has no summary heading.');
  }
  return lines.slice(0, firstSummaryIndex);
}

function parseStanzaBlocks(body) {
  const markerPattern = /^\*\*(\d+)\.\s+Strophe(?:[ \t]+\((.*)\))?\*\*[ \t]*$/gm;
  const markers = [...body.matchAll(markerPattern)];

  const stanzas = markers.map((marker, index) => {
    const start = marker.index + marker[0].length;
    const end = index + 1 < markers.length ? markers[index + 1].index : body.length;
    const lines = body
      .slice(start, end)
      .split('\n')
      .filter((line) => line !== '' && line !== '---');

    const stanza = { label: `${Number(marker[1])}. Strophe`, lines };
    if (marker[2] !== undefined) {
      stanza.note = marker[2];
    }
    return stanza;
  });

  return { markers, stanzas };
}

function parseSongBody(number, title, body) {
  const { markers, stanzas } = parseStanzaBlocks(body);
  const header = body.slice(0, markers.length > 0 ? markers[0].index : body.length);
  const credits = [];

  for (const line of header.split('\n')) {
    if (line === '' || line === '---') {
      continue;
    }
    const match = /^\*\*([^*]+?):\*\*[ \t]*(.*?)[ \t]*$/.exec(line);
    if (!match) {
      throw new Error(`Fixture parser: unexpected header line in song ${number}: ${JSON.stringify(line)}`);
    }
    credits.push({ label: match[1].trim(), value: match[2].trim() });
  }

  return { number, title, credits, stanzas };
}

/**
 * A small, test-owned parser for the first copy of the markdown source.
 * It splits the text by song headings and stanza headings, then compares the
 * resulting raw strings with the generated module. It shares no code with the
 * production generator.
 */
export function parseSourceIndependently() {
  const text = firstCopyLines().join('\n');
  const headingPattern = /^##[ \t]+(\d+)\.\s+(.+?)[ \t]*$/gm;
  const headings = [...text.matchAll(headingPattern)];
  if (headings.length === 0) {
    throw new Error('Fixture parser: no song headings found in the first copy.');
  }

  return headings.map((heading, index) => {
    const bodyStart = heading.index + heading[0].length;
    const bodyEnd = index + 1 < headings.length ? headings[index + 1].index : text.length;
    return parseSongBody(Number(heading[1]), heading[2], text.slice(bodyStart, bodyEnd));
  });
}

/** Imports the actual generated TypeScript module via Node's type stripping. */
export async function loadGeneratedSongs() {
  const url = pathToFileURL(SONGS_TS_PATH).href;
  try {
    return await import(url);
  } catch (error) {
    // Older Node 22 releases can load TypeScript only after explicit stripping.
    if (error?.code !== 'ERR_UNKNOWN_FILE_EXTENSION' && error?.code !== 'ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX') {
      throw error;
    }
    const { stripTypeScriptTypes } = await import('node:module');
    const javascript = stripTypeScriptTypes(readGeneratedText(), { mode: 'strip' });
    return import(`data:text/javascript;base64,${Buffer.from(javascript, 'utf8').toString('base64')}`);
  }
}

export function allLyricLines(songs) {
  return songs.flatMap((song) => song.stanzas.flatMap((stanza) => stanza.lines));
}
