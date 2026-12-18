#!/usr/bin/env node
/**
 * Deterministically generates `src/data/songs.ts` from
 * `content/weihnachtslieder-original.md`.
 *
 * The source file contains the complete collection twice. Only the first copy
 * is used: everything from the first `## 💎 Zusammenfassung` heading onward is
 * discarded, so the second copy can never leak into the generated data.
 *
 * Usage:
 *   node scripts/parse-songs.mjs            # (re)write src/data/songs.ts
 *   node scripts/parse-songs.mjs --check    # exit 1 if the generated file is stale
 *   node scripts/parse-songs.mjs --stdout   # print the generated module instead
 *
 * The parser is intentionally strict: unknown markdown, missing stanzas,
 * malformed credits or unexpected whitespace inside lyric lines make the build
 * fail instead of silently changing a lyric.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));

export const APP_ROOT = resolve(SCRIPT_DIR, '..');
export const SOURCE_PATH = join(APP_ROOT, 'content', 'weihnachtslieder-original.md');
export const OUTPUT_PATH = join(APP_ROOT, 'src', 'data', 'songs.ts');

const SOURCE_RELATIVE_PATH = 'content/weihnachtslieder-original.md';
const OUTPUT_RELATIVE_PATH = 'src/data/songs.ts';

/**
 * The exact slugs, in collection order (index 0 belongs to song 1).
 * Song 16's title is deliberately kept with the typographic apostrophe from
 * the source heading; that does not affect its slug.
 */
export const SONG_SLUGS = [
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

const SLUG_BY_NUMBER = new Map(SONG_SLUGS.map((slug, index) => [index + 1, slug]));

export const CATEGORY_LABELS = {
  klassiker: 'Klassiker',
  besinnlich: 'Besinnlich',
  froehlich: 'Fröhlich',
  kirchlich: 'Kirchlich',
  kinder: 'Für Kinder',
};

const VALID_CATEGORIES = new Set(Object.keys(CATEGORY_LABELS));

/**
 * Editorial category assignment (1-2 per song). Curated by hand so that every
 * song can be discovered through more than one sensible facet, e.g.
 * `klassiker` + `besinnlich` for quiet standards or `kinder` + `froehlich`
 * for children's songs.
 */
export const CATEGORIES_BY_SLUG = {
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

const CREDIT_LABELS = new Set(['Text', 'Melodie', 'Text und Melodie', 'Text und Musik']);

const SUMMARY_HEADING = /^##[ \t]+.*Zusammenfassung/;
const SONG_HEADING = /^##[ \t]+(\d+)\.\s+(.+?)\s*$/u;
const STANZA_HEADING = /^\*\*(\d+)\.\s+Strophe(?:\s+\((.*)\))?\*\*\s*$/u;
const CREDIT_LINE = /^\*\*([^*]+?):\*\*\s*(.*?)\s*$/u;

/** The normalised source lines, cut off before the first summary heading. */
function firstCopyLines(sourceText) {
  const lines = sourceText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n');

  const summaryIndex = lines.findIndex((line) => SUMMARY_HEADING.test(line));
  if (summaryIndex === -1) {
    throw new Error(
      `Could not find the summary heading (## 💎 Zusammenfassung) in ${SOURCE_RELATIVE_PATH}; ` +
        'refusing to guess where the first copy of the collection ends.',
    );
  }

  // Everything from the first summary heading onward (including the whole
  // duplicated second copy) is deliberately ignored.
  return lines.slice(0, summaryIndex);
}

/**
 * Parses the first copy of the collection into songs without slugs/categories.
 * Throws on anything that does not follow the documented markdown shape.
 */
function parseFirstCopy(sourceText) {
  const lines = firstCopyLines(sourceText);

  const starts = [];
  lines.forEach((line, index) => {
    const match = SONG_HEADING.exec(line);
    if (match) {
      starts.push({ index, number: Number(match[1]), title: match[2].trim() });
    }
  });

  if (starts.length === 0) {
    throw new Error(`No song headings found in the first copy of ${SOURCE_RELATIVE_PATH}.`);
  }

  const songs = starts.map((start, position) => {
    const end = position + 1 < starts.length ? starts[position + 1].index : lines.length;
    const block = lines.slice(start.index + 1, end);
    return parseSongBlock(start, block, start.index + 2);
  });

  validateSongs(songs);
  return songs;
}

function parseSongBlock(start, blockLines, firstBlockLineNumber) {
  const credits = [];
  const stanzas = [];
  let currentStanza = null;

  blockLines.forEach((rawLine, offset) => {
    const lineNumber = firstBlockLineNumber + offset;

    // Blank lines separate stanzas; `---` separates songs.
    if (rawLine === '' || rawLine === '---') {
      return;
    }

    const stanzaMatch = STANZA_HEADING.exec(rawLine);
    if (stanzaMatch) {
      const stanzaNumber = Number(stanzaMatch[1]);
      const stanza = { label: `${stanzaNumber}. Strophe` };
      const note = stanzaMatch[2] === undefined ? '' : stanzaMatch[2].trim();
      if (note) {
        stanza.note = note;
      }
      stanza.lines = [];
      currentStanza = stanza;
      stanzas.push(stanza);
      return;
    }

    const creditMatch = CREDIT_LINE.exec(rawLine);
    if (creditMatch) {
      if (currentStanza) {
        throw new Error(
          `Credit line after lyrics in song ${start.number} (source line ${lineNumber}): ${JSON.stringify(rawLine)}`,
        );
      }
      const label = creditMatch[1].trim();
      const value = creditMatch[2].trim();
      if (!CREDIT_LABELS.has(label)) {
        throw new Error(
          `Unknown credit label ${JSON.stringify(label)} in song ${start.number} (source line ${lineNumber}).`,
        );
      }
      if (!value) {
        throw new Error(`Empty credit value in song ${start.number} (source line ${lineNumber}).`);
      }
      credits.push({ label, value });
      return;
    }

    // From here on the line must be a plain lyric line.
    if (rawLine.includes('**')) {
      throw new Error(
        `Unrecognised bold markdown in song ${start.number} (source line ${lineNumber}): ${JSON.stringify(rawLine)}`,
      );
    }
    if (!currentStanza) {
      throw new Error(
        `Unexpected text before the first stanza in song ${start.number} (source line ${lineNumber}): ${JSON.stringify(rawLine)}`,
      );
    }
    if (rawLine !== rawLine.trim()) {
      throw new Error(
        `Lyric line with leading/trailing whitespace in song ${start.number} (source line ${lineNumber}): ${JSON.stringify(rawLine)}`,
      );
    }
    currentStanza.lines.push(rawLine);
  });

  const title = start.title;
  if (!title) {
    throw new Error(`Song ${start.number} has an empty title.`);
  }
  return { number: start.number, title, credits, stanzas };
}

function validateSongs(songs) {
  if (songs.length !== SONG_SLUGS.length) {
    throw new Error(
      `Expected ${SONG_SLUGS.length} songs before the first summary heading, found ${songs.length}. ` +
        'Check that the source still consists of the single first copy with 20 songs.',
    );
  }

  const seenNumbers = new Set();
  const seenTitles = new Set();
  const seenIds = new Set();
  const usedCategories = new Set();

  songs.forEach((song, index) => {
    if (song.number !== index + 1) {
      throw new Error(
        `Expected song numbers 1..${SONG_SLUGS.length} in order, but found song ${song.number} at position ${index + 1}.`,
      );
    }
    if (seenNumbers.has(song.number)) {
      throw new Error(`Duplicate song number ${song.number}.`);
    }
    seenNumbers.add(song.number);

    if (seenTitles.has(song.title)) {
      throw new Error(`Duplicate song title ${JSON.stringify(song.title)}.`);
    }
    seenTitles.add(song.title);

    const id = SLUG_BY_NUMBER.get(song.number);
    if (!id) {
      throw new Error(`No slug configured for song ${song.number} (${JSON.stringify(song.title)}).`);
    }
    if (seenIds.has(id)) {
      throw new Error(`Duplicate song id ${JSON.stringify(id)}.`);
    }
    seenIds.add(id);

    if (song.credits.length === 0) {
      throw new Error(`Song ${song.number} (${id}) has no credits.`);
    }
    if (song.stanzas.length === 0) {
      throw new Error(`Song ${song.number} (${id}) has no stanzas.`);
    }

    let previousStanzaNumber = 0;
    const seenStanzaLabels = new Set();
    for (const stanza of song.stanzas) {
      const labelMatch = /^(\d+)\. Strophe$/.exec(stanza.label);
      if (!labelMatch) {
        throw new Error(`Unexpected stanza label ${JSON.stringify(stanza.label)} in song ${song.number}.`);
      }
      const stanzaNumber = Number(labelMatch[1]);
      if (stanzaNumber <= previousStanzaNumber) {
        throw new Error(
          `Stanza labels in song ${song.number} must be strictly increasing; found ${JSON.stringify(stanza.label)} after ${previousStanzaNumber}.`,
        );
      }
      previousStanzaNumber = stanzaNumber;

      if (seenStanzaLabels.has(stanza.label)) {
        throw new Error(`Duplicate stanza label ${JSON.stringify(stanza.label)} in song ${song.number}.`);
      }
      seenStanzaLabels.add(stanza.label);

      if (stanza.lines.length === 0) {
        throw new Error(`Stanza ${JSON.stringify(stanza.label)} in song ${song.number} has no lyric lines.`);
      }
      for (const line of stanza.lines) {
        if (!line || line.trim() !== line) {
          throw new Error(
            `Lyric line in song ${song.number}, ${stanza.label}, has leading/trailing whitespace: ${JSON.stringify(line)}`,
          );
        }
        if (/[\r\n\t]/.test(line)) {
          throw new Error(
            `Lyric line in song ${song.number}, ${stanza.label}, contains a control character: ${JSON.stringify(line)}`,
          );
        }
      }
      if ('note' in stanza && (typeof stanza.note !== 'string' || stanza.note.trim() === '')) {
        throw new Error(`Stanza ${JSON.stringify(stanza.label)} in song ${song.number} has an empty note.`);
      }
    }

    const categories = CATEGORIES_BY_SLUG[id];
    if (!Array.isArray(categories)) {
      throw new Error(`No categories configured for song ${id}.`);
    }
    if (categories.length < 1 || categories.length > 2) {
      throw new Error(`Song ${id} must have 1-2 categories, found ${categories.length}.`);
    }
    if (new Set(categories).size !== categories.length) {
      throw new Error(`Song ${id} has duplicate categories: ${JSON.stringify(categories)}.`);
    }
    for (const category of categories) {
      if (!VALID_CATEGORIES.has(category)) {
        throw new Error(`Song ${id} has unknown category ${JSON.stringify(category)}.`);
      }
      usedCategories.add(category);
    }
  });

  if (Object.keys(CATEGORIES_BY_SLUG).join('\n') !== SONG_SLUGS.join('\n')) {
    throw new Error('CATEGORIES_BY_SLUG must contain exactly the configured slugs, in collection order.');
  }
  for (const slug of SONG_SLUGS) {
    if (!CATEGORIES_BY_SLUG[slug]) {
      throw new Error(`Missing categories for song ${slug}.`);
    }
  }
  for (const category of VALID_CATEGORIES) {
    if (!usedCategories.has(category)) {
      throw new Error(`Category ${JSON.stringify(category)} is not assigned to any song.`);
    }
  }
}

function escapeString(value) {
  let out = "'";
  for (const character of value) {
    switch (character) {
      case '\\':
        out += '\\\\';
        break;
      case "'":
        out += "\\'";
        break;
      case '\n':
        out += '\\n';
        break;
      case '\r':
        out += '\\r';
        break;
      case '\t':
        out += '\\t';
        break;
      case '\u2028':
        out += '\\u2028';
        break;
      case '\u2029':
        out += '\\u2029';
        break;
      default: {
        const codePoint = character.codePointAt(0);
        if (codePoint < 0x20) {
          out += `\\u${codePoint.toString(16).padStart(4, '0')}`;
        } else {
          out += character;
        }
      }
    }
  }
  return `${out}'`;
}

/**
 * Turns parsed songs into the TypeScript module. The function is pure, so the
 * same source text always produces byte-identical output.
 */
export function renderSongsTs(songs) {
  const lines = [];

  lines.push('// This file is generated by scripts/parse-songs.mjs from');
  lines.push(`// ${SOURCE_RELATIVE_PATH}. Do not edit it by hand.`);
  lines.push('// Regenerate with: node scripts/parse-songs.mjs');
  lines.push('');
  lines.push("export type SongCategory = 'klassiker' | 'besinnlich' | 'froehlich' | 'kirchlich' | 'kinder';");
  lines.push('');
  lines.push('export type SongCredit = { label: string; value: string };');
  lines.push('');
  lines.push('export type SongStanza = { label: string; note?: string; lines: string[] };');
  lines.push('');
  lines.push('export type Song = {');
  lines.push('  id: string;');
  lines.push('  number: number;');
  lines.push('  title: string;');
  lines.push('  credits: SongCredit[];');
  lines.push('  categories: SongCategory[];');
  lines.push('  stanzas: SongStanza[];');
  lines.push('};');
  lines.push('');
  lines.push('export const categoryLabels: Record<SongCategory, string> = {');
  for (const [category, label] of Object.entries(CATEGORY_LABELS)) {
    lines.push(`  ${category}: ${escapeString(label)},`);
  }
  lines.push('};');
  lines.push('');
  lines.push('export const songs: Song[] = [');

  for (const song of songs) {
    lines.push('  {');
    lines.push(`    id: ${escapeString(song.id)},`);
    lines.push(`    number: ${song.number},`);
    lines.push(`    title: ${escapeString(song.title)},`);
    lines.push('    credits: [');
    for (const credit of song.credits) {
      lines.push(`      { label: ${escapeString(credit.label)}, value: ${escapeString(credit.value)} },`);
    }
    lines.push('    ],');
    lines.push(`    categories: [${song.categories.map((category) => escapeString(category)).join(', ')}],`);
    lines.push('    stanzas: [');
    for (const stanza of song.stanzas) {
      lines.push('      {');
      lines.push(`        label: ${escapeString(stanza.label)},`);
      if (stanza.note !== undefined) {
        lines.push(`        note: ${escapeString(stanza.note)},`);
      }
      lines.push('        lines: [');
      for (const line of stanza.lines) {
        lines.push(`          ${escapeString(line)},`);
      }
      lines.push('        ],');
      lines.push('      },');
    }
    lines.push('    ],');
    lines.push('  },');
  }

  lines.push('];');
  lines.push('');

  return lines.join('\n');
}

/**
 * Parses the source and attaches slug + categories.
 * Public so tests can verify that the committed module is reproducible.
 */
export function parseSongs(sourceText) {
  return parseFirstCopy(sourceText).map((song) => {
    const id = SLUG_BY_NUMBER.get(song.number);
    return {
      id,
      number: song.number,
      title: song.title,
      credits: song.credits,
      categories: [...CATEGORIES_BY_SLUG[id]],
      stanzas: song.stanzas,
    };
  });
}

export function generateSongsTs(sourceText) {
  return renderSongsTs(parseSongs(sourceText));
}

export function readSourceText() {
  return readFileSync(SOURCE_PATH, 'utf8');
}

export function summarizeSongs(songs) {
  return {
    songs: songs.length,
    stanzas: songs.reduce((total, song) => total + song.stanzas.length, 0),
    lines: songs.reduce(
      (total, song) => total + song.stanzas.reduce((stanzaTotal, stanza) => stanzaTotal + stanza.lines.length, 0),
      0,
    ),
    credits: songs.reduce((total, song) => total + song.credits.length, 0),
  };
}

function printSummary(songs) {
  const summary = summarizeSongs(songs);
  return `${summary.songs} songs, ${summary.stanzas} stanzas, ${summary.lines} lyric lines, ${summary.credits} credits`;
}

function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log('Usage: node scripts/parse-songs.mjs [--check | --stdout | --help]');
    return;
  }

  const unknown = argv.filter((arg) => arg !== '--check' && arg !== '--stdout');
  if (unknown.length > 0) {
    throw new Error(`Unknown argument(s): ${unknown.join(' ')}. See --help.`);
  }

  const sourceText = readSourceText();
  const songs = parseSongs(sourceText);
  const output = renderSongsTs(songs);

  if (argv.includes('--stdout')) {
    process.stdout.write(output);
    return;
  }

  if (argv.includes('--check')) {
    let current = null;
    try {
      current = readFileSync(OUTPUT_PATH, 'utf8');
    } catch {
      current = null;
    }
    if (current !== output) {
      console.error(`${OUTPUT_RELATIVE_PATH} is missing or out of date. Run: node scripts/parse-songs.mjs`);
      process.exitCode = 1;
      return;
    }
    console.log(`${OUTPUT_RELATIVE_PATH} is up to date (${printSummary(songs)}).`);
    return;
  }

  let previous = null;
  try {
    previous = readFileSync(OUTPUT_PATH, 'utf8');
  } catch {
    previous = null;
  }

  if (previous === output) {
    console.log(`${OUTPUT_RELATIVE_PATH} is up to date (${printSummary(songs)}).`);
    return;
  }

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, output, 'utf8');
  console.log(`Wrote ${OUTPUT_RELATIVE_PATH} (${printSummary(songs)}).`);
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : null;
if (invokedPath === import.meta.url) {
  main(process.argv.slice(2));
}
