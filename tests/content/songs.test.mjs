import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  EXPECTED_CATEGORY_LABELS,
  EXPECTED_CREDITS,
  EXPECTED_SLUGS,
  EXPECTED_STANZA_NUMBERS,
  EXPECTED_TITLES,
  allLyricLines,
  loadGeneratedSongs,
  normalisedSourceLines,
  parseSourceIndependently,
  readGeneratedText,
  summaryHeadingIndexes,
} from './support/content-fixture.mjs';

const generated = await loadGeneratedSongs();
const { songs, categoryLabels } = generated;
const sourceSongs = parseSourceIndependently();

const PER_SONG_LINE_COUNTS = [
  [6, 6, 6],
  [4, 4, 4],
  [6, 6, 6],
  [4, 4, 4],
  [4, 4, 4],
  [8, 8, 8],
  [7, 7],
  [4, 4, 4],
  [8, 8, 8],
  [6, 6],
  [7, 5, 5],
  [4, 4, 4],
  [8, 8, 8],
  [5, 5, 5],
  [4, 4, 4, 4],
  [6, 6],
  [5, 5, 5],
  [8, 8],
  [8, 7, 7],
  [11, 11, 10],
];

describe('collection structure', () => {
  it('contains exactly 20 songs', () => {
    assert.equal(sourceSongs.length, 20, 'the first copy of the source must contain 20 songs');
    assert.equal(songs.length, 20);
  });

  it('numbers the songs 1..20 in source order, without gaps or duplicates', () => {
    assert.deepEqual(
      songs.map((song) => song.number),
      Array.from({ length: 20 }, (_, index) => index + 1),
    );
    assert.deepEqual(
      songs.map((song) => song.number),
      sourceSongs.map((song) => song.number),
    );
    assert.equal(new Set(songs.map((song) => song.number)).size, 20);
  });

  it('uses the exact required slugs in the required order', () => {
    assert.deepEqual(
      songs.map((song) => song.id),
      EXPECTED_SLUGS,
    );
    assert.equal(new Set(songs.map((song) => song.id)).size, 20);
    for (const slug of EXPECTED_SLUGS) {
      assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `slug ${slug} is not kebab-case ASCII`);
    }
  });

  it('uses the exact source titles in order', () => {
    assert.deepEqual(
      songs.map((song) => song.title),
      EXPECTED_TITLES,
    );
    assert.deepEqual(
      sourceSongs.map((song) => song.title),
      EXPECTED_TITLES,
    );
    assert.equal(new Set(songs.map((song) => song.title)).size, 20);
  });

  it('has no duplicated song, id, title or number', () => {
    assert.equal(new Set(songs.map((song) => JSON.stringify(song))).size, 20);
    assert.equal(new Set(songs.map((song) => song.id)).size, 20);
    assert.equal(new Set(songs.map((song) => song.title)).size, 20);
    assert.equal(new Set(songs.map((song) => song.number)).size, 20);
  });

  it('contains 57 stanzas, 339 lyric lines and 26 credits in total', () => {
    assert.equal(
      songs.reduce((total, song) => total + song.stanzas.length, 0),
      57,
    );
    assert.equal(allLyricLines(songs).length, 339);
    assert.equal(
      songs.reduce((total, song) => total + song.credits.length, 0),
      26,
    );

    // The independently parsed first copy must yield the same totals.
    assert.equal(
      sourceSongs.reduce((total, song) => total + song.stanzas.length, 0),
      57,
    );
    assert.equal(allLyricLines(sourceSongs).length, 339);
    assert.equal(
      sourceSongs.reduce((total, song) => total + song.credits.length, 0),
      26,
    );
  });

  it('has the expected stanza and line shape for every song', () => {
    assert.deepEqual(
      songs.map((song) => song.stanzas.map((stanza) => stanza.lines.length)),
      PER_SONG_LINE_COUNTS,
    );
    assert.equal(
      PER_SONG_LINE_COUNTS.flat().reduce((total, count) => total + count, 0),
      339,
    );
  });
});

describe('source deduplication', () => {
  it('reads only the first copy of the duplicated source', () => {
    const lines = normalisedSourceLines();
    const summaries = summaryHeadingIndexes(lines);
    const songHeading = /^##[ \t]+\d+\.\s+/;

    assert.equal(summaries.length, 2, 'the raw source should contain two summary headings');
    assert.equal(
      lines.slice(0, summaries[0]).filter((line) => songHeading.test(line)).length,
      20,
      'the first copy should contain 20 song headings',
    );
    assert.equal(
      lines.slice(summaries[0] + 1).filter((line) => songHeading.test(line)).length,
      20,
      'the second copy should contain 20 song headings',
    );

    // The duplicate is textual: without stopping at the first summary heading
    // the parser would see 40 songs.
    const firstStart = lines.findIndex((line) => /^##[ \t]+1\.\s+/.test(line));
    const secondStart = lines.findIndex(
      (line, index) => index > summaries[0] && /^##[ \t]+1\.\s+/.test(line),
    );
    assert.ok(firstStart >= 0 && secondStart > firstStart);
    assert.equal(
      lines.slice(firstStart, summaries[0]).join('\n'),
      lines.slice(secondStart, summaries[1]).join('\n'),
      'expected the two copies of the song section to be identical',
    );

    assert.equal(songs.length, 20, 'the generated module must contain one copy, not two');
    assert.equal(allLyricLines(songs).length, allLyricLines(sourceSongs).length);
  });
});

describe('lyric fidelity against the independently parsed source', () => {
  it('has the same credits as the source and the content spec for every song', () => {
    for (const [index, song] of songs.entries()) {
      assert.deepEqual(song.credits, sourceSongs[index].credits, `credits differ from source for ${song.id}`);
      assert.deepEqual(song.credits, EXPECTED_CREDITS[song.id], `credits differ from spec for ${song.id}`);
    }
  });

  it('has the same stanza labels, notes and line counts as the source for every song', () => {
    for (const [index, song] of songs.entries()) {
      const expected = sourceSongs[index];
      assert.equal(song.stanzas.length, expected.stanzas.length, `${song.id}: stanza count`);

      for (const [stanzaIndex, stanza] of song.stanzas.entries()) {
        const expectedStanza = expected.stanzas[stanzaIndex];
        const where = `${song.id} / stanza ${stanzaIndex + 1}`;
        assert.equal(stanza.label, expectedStanza.label, `${where}: label`);
        assert.equal(stanza.note, expectedStanza.note, `${where}: note`);
        assert.equal(stanza.lines.length, expectedStanza.lines.length, `${where}: line count`);
      }
    }
  });

  it('reproduces every stanza and every lyric line exactly, in order', () => {
    for (const [index, song] of songs.entries()) {
      const expected = sourceSongs[index];

      for (const [stanzaIndex, stanza] of song.stanzas.entries()) {
        const expectedStanza = expected.stanzas[stanzaIndex];
        const where = `${song.id} / ${stanza.label}`;

        for (const [lineIndex, line] of stanza.lines.entries()) {
          assert.equal(
            line,
            expectedStanza.lines[lineIndex],
            `${where}: lyric line ${lineIndex + 1} differs from the source`,
          );
        }
        assert.deepEqual(stanza.lines, expectedStanza.lines, `${where}: lyric lines differ from the source`);
      }

      assert.deepEqual(song.stanzas, expected.stanzas, `${song.id}: full stanza data differs from the source`);
    }
  });

  it('matches the independently parsed first copy as a whole', () => {
    assert.deepEqual(
      songs.map(({ number, title, credits, stanzas }) => ({ number, title, credits, stanzas })),
      sourceSongs,
      'the generated songs must equal the independently parsed first copy',
    );
  });

  it('does not drop, add or reorder a single lyric line', () => {
    assert.deepEqual(
      songs.map((song) => song.stanzas.map((stanza) => stanza.lines.length)),
      sourceSongs.map((song) => song.stanzas.map((stanza) => stanza.lines.length)),
    );

    const generatedLines = allLyricLines(songs);
    const sourceLines = allLyricLines(sourceSongs);
    assert.equal(generatedLines.length, 339);
    assert.equal(sourceLines.length, 339);

    for (const [index, line] of sourceLines.entries()) {
      assert.equal(generatedLines[index], line, `lyric line ${index + 1} differs from the source`);
    }
    assert.deepEqual(generatedLines, sourceLines);
  });
});

describe('stanza labels and notes', () => {
  it('keeps the source stanza numbers instead of renumbering the songs', () => {
    assert.deepEqual(
      songs.map((song) =>
        song.stanzas.map((stanza) => Number(/^(\d+)\. Strophe$/.exec(stanza.label)[1])),
      ),
      EXPECTED_STANZA_NUMBERS,
    );

    assert.deepEqual(
      songs[7].stanzas.map((stanza) => stanza.label),
      ['1. Strophe', '2. Strophe', '6. Strophe'],
      'song 8 must keep its jump from stanza 2 to stanza 6',
    );
    assert.deepEqual(
      songs[8].stanzas.map((stanza) => stanza.label),
      ['1. Strophe', '4. Strophe', '5. Strophe'],
      'song 9 must keep its stanzas 1, 4 and 5',
    );

    for (const [index, song] of songs.entries()) {
      assert.deepEqual(
        song.stanzas.map((stanza) => stanza.label),
        sourceSongs[index].stanzas.map((stanza) => stanza.label),
        `${song.id}: labels must match the source`,
      );
    }
  });

  it('formats every label as "<n>. Strophe" without a parenthetical', () => {
    for (const song of songs) {
      for (const stanza of song.stanzas) {
        assert.match(stanza.label, /^\d+\. Strophe$/, `${song.id}: unexpected label ${stanza.label}`);
        assert.ok(!stanza.label.includes('('), `${song.id}: label must not contain a parenthetical`);
        assert.ok(!stanza.label.includes(')'), `${song.id}: label must not contain a parenthetical`);
      }
    }
  });

  it("moves song 18's parenthetical qualifier into the stanza note", () => {
    const song = songs[17];
    assert.equal(song.id, 'es-wird-scho-glei-dumpa');

    assert.equal(song.stanzas[0].label, '1. Strophe');
    assert.equal(song.stanzas[0].note, 'Original in österreichischer Mundart');
    assert.equal(Object.hasOwn(song.stanzas[0], 'note'), true);

    assert.equal(song.stanzas[1].label, '2. Strophe');
    assert.equal(Object.hasOwn(song.stanzas[1], 'note'), false);
    assert.equal(song.stanzas[1].lines[0], 'Hei hei, hei hei!');
  });

  it('is the only note in the collection and never leaks parentheses', () => {
    const noted = [];

    for (const song of songs) {
      for (const stanza of song.stanzas) {
        if (Object.hasOwn(stanza, 'note')) {
          noted.push({ slug: song.id, label: stanza.label, note: stanza.note });
        }
      }
    }

    assert.deepEqual(noted, [
      {
        slug: 'es-wird-scho-glei-dumpa',
        label: '1. Strophe',
        note: 'Original in österreichischer Mundart',
      },
    ]);
    for (const entry of noted) {
      assert.equal(entry.note, entry.note.trim());
      assert.ok(!/[()]/.test(entry.note), 'the parentheses belong to the markdown label, not the note');
    }
  });
});

describe('typography and content spot checks', () => {
  it('keeps umlauts, ß, en dashes, typographic and ASCII apostrophes as in the source', () => {
    const lines = allLyricLines(songs);

    const expectedExactLines = [
      'Stille Nacht, heilige Nacht!',
      "Lieb' aus deinem göttlichen Mund,",
      'O du fröhliche, o du selige,',
      'gnadenbringende Weihnachtszeit!',
      'Süßer die Glocken nie klingen',
      'Schlaf süaß, herzliabs Kind!',
      "mein Heiland auf d'Wacht.",
      'Schneeflöckchen, Weißröckchen,',
      "dann bau'n wir den Schneemann",
      'Macht hoch die Tür, die Tor macht weit;',
      "eu'r Herz zum Tempel zubereit'.",
      'Du grünst nicht nur zur Sommerzeit,',
      'Das Röslein, das ich meine,',
      'eine riesengroße Kleckerei.',
      "Gründe nun dein ew'ges Reich,",
      'davon ich singn und sagen will.',
      'Kyrie eleison!',
      "Wollt' zu dem Stalle,",
      'Durch die stille Nacht,',
      'Himmlische Heere jauchzen Dir Ehre:',
      'Die redlichen Hirten knien betend davor;',
      "horch' nur, wie lieblich es schallt:",
      'Und die Trommel klang',
    ];

    for (const expected of expectedExactLines) {
      assert.ok(lines.includes(expected), `missing exact lyric line: ${JSON.stringify(expected)}`);
    }

    const text = readGeneratedText();
    assert.ok(!text.includes('\uFFFD'), 'generated file contains a Unicode replacement character');
    assert.ok(!/Ã.|Â.|â€/.test(text), 'generated file looks like mojibake');
  });

  it('uses only the expected non-ASCII characters in the generated module', () => {
    const actual = [...new Set([...readGeneratedText()].filter((character) => character.codePointAt(0) > 0x7e))].sort();
    assert.deepEqual(actual, ['ß', 'ä', 'ö', 'ü', '–', '’']);
  });

  it('keeps the song 16 heading apostrophe distinct from the body apostrophe', () => {
    const title = songs[15].title;
    assert.equal(title, 'Morgen, Kinder, wird’s was geben');
    assert.ok(title.includes('\u2019'), 'the heading uses a typographic apostrophe (U+2019)');
    assert.ok(!title.includes("'"), 'the heading does not use an ASCII apostrophe');

    const firstLine = songs[15].stanzas[0].lines[0];
    assert.equal(firstLine, "Morgen, Kinder, wird's was geben,");
    assert.ok(firstLine.includes("'"));
    assert.ok(!firstLine.includes('\u2019'), 'the body line keeps its ASCII apostrophe');

    assert.equal([...readGeneratedText()].filter((character) => character === '\u2019').length, 1);
  });

  it('keeps unusual source readings instead of silently correcting them', () => {
    const lines = allLyricLines(songs);
    // "singn" is what the source says; it must not be normalised to "singen".
    assert.ok(lines.includes('davon ich singn und sagen will.'));
    assert.ok(lines.includes("Nik'laus legt gewiss was drauf."));
    assert.ok(lines.includes('Hei hei, hei hei!'));
    assert.ok(lines.includes('Schlaf süaß, herzliabs Kind!'));
    assert.ok(lines.includes("i hör di nur woan."));
  });

  it('keeps intentional repeated refrains instead of deduplicating lyric lines', () => {
    assert.deepEqual(
      songs[0].stanzas[0].lines.filter((line) => line === 'Schlaf in himmlischer Ruh!'),
      ['Schlaf in himmlischer Ruh!', 'Schlaf in himmlischer Ruh!'],
    );
    assert.deepEqual(
      songs[0].stanzas[1].lines.filter((line) => line === 'Christ, der Retter ist da!'),
      ['Christ, der Retter ist da!', 'Christ, der Retter ist da!'],
    );

    for (const stanza of songs[12].stanzas) {
      assert.equal(
        stanza.lines.filter((line) => line === 'Kling, Glöckchen, klingelingeling,').length,
        2,
        `song 13 / ${stanza.label}: the refrain line must occur twice`,
      );
      assert.equal(
        stanza.lines.filter((line) => line === 'kling, Glöckchen, kling!').length,
        2,
        `song 13 / ${stanza.label}: the refrain line must occur twice`,
      );
    }

    assert.deepEqual(
      songs[17].stanzas[1].lines.filter((line) => line === 'Hei hei, hei hei!'),
      ['Hei hei, hei hei!', 'Hei hei, hei hei!'],
    );
  });

  it('keeps every lyric line clean: non-empty, no surrounding whitespace, no control characters or markdown', () => {
    for (const song of songs) {
      for (const stanza of song.stanzas) {
        for (const [lineIndex, line] of stanza.lines.entries()) {
          const where = `${song.id} / ${stanza.label} / line ${lineIndex + 1}`;
          assert.equal(typeof line, 'string', where);
          assert.ok(line.length > 0, `${where}: empty line`);
          assert.equal(line, line.trim(), `${where}: leading or trailing whitespace`);
          assert.ok(!/[\r\n\t]/.test(line), `${where}: control character`);
          assert.ok(!line.includes('**'), `${where}: markdown leaked into the lyric`);
          assert.equal(line, line.normalize('NFC'), `${where}: line is not NFC-normalised`);
        }
      }
    }
  });

  it('keeps all title, credit and note text NFC-normalised and free of mojibake', () => {
    const strings = [
      ...songs.flatMap((song) => [
        song.title,
        ...song.credits.flatMap((credit) => [credit.label, credit.value]),
        ...song.stanzas.flatMap((stanza) => [stanza.label, ...(stanza.note === undefined ? [] : [stanza.note])]),
      ]),
      ...Object.values(categoryLabels),
    ];

    for (const value of strings) {
      assert.equal(typeof value, 'string');
      assert.equal(value, value.normalize('NFC'), `not NFC-normalised: ${JSON.stringify(value)}`);
      assert.ok(!value.includes('\uFFFD'));
      assert.ok(!/Ã.|Â.|â€/.test(value), `mojibake in ${JSON.stringify(value)}`);
    }
    assert.deepEqual(Object.values(categoryLabels), Object.values(EXPECTED_CATEGORY_LABELS));
  });
});

describe('TypeScript schema and runtime shape', () => {
  it('declares the required types and exports exactly the required runtime values', () => {
    const text = readGeneratedText();

    assert.match(
      text,
      /export type SongCategory = 'klassiker' \| 'besinnlich' \| 'froehlich' \| 'kirchlich' \| 'kinder';/,
    );
    assert.ok(text.includes('export type SongCredit = { label: string; value: string };'));
    assert.ok(text.includes('export type SongStanza = { label: string; note?: string; lines: string[] };'));

    const songType = /export type Song = \{([\s\S]*?)\n\};/.exec(text);
    assert.ok(songType, 'missing exported Song type');
    for (const field of [
      'id: string;',
      'number: number;',
      'title: string;',
      'credits: SongCredit[];',
      'categories: SongCategory[];',
      'stanzas: SongStanza[];',
    ]) {
      assert.ok(songType[1].includes(field), `Song type is missing ${field}`);
    }

    assert.match(text, /export const categoryLabels: Record<SongCategory, string> = \{/);
    assert.match(text, /export const songs: Song\[\] = \[/);

    assert.deepEqual(Object.keys(generated).sort(), ['categoryLabels', 'songs']);
    assert.ok(Array.isArray(songs));
    assert.equal(typeof categoryLabels, 'object');
    assert.ok(categoryLabels !== null);
  });

  it('gives every song exactly the schema fields with the right runtime types', () => {
    for (const [index, song] of songs.entries()) {
      const at = `song ${index + 1} (${song.id})`;

      assert.deepEqual(Object.keys(song).sort(), ['categories', 'credits', 'id', 'number', 'stanzas', 'title'], at);
      assert.equal(typeof song.id, 'string', `${at}: id`);
      assert.equal(typeof song.number, 'number', `${at}: number`);
      assert.ok(Number.isInteger(song.number), `${at}: number must be an integer`);
      assert.equal(typeof song.title, 'string', `${at}: title`);
      assert.ok(song.title.length > 0, `${at}: title must not be empty`);
      assert.ok(Array.isArray(song.credits) && song.credits.length > 0, `${at}: credits`);
      assert.ok(Array.isArray(song.categories) && song.categories.length > 0, `${at}: categories`);
      assert.ok(Array.isArray(song.stanzas) && song.stanzas.length > 0, `${at}: stanzas`);

      for (const credit of song.credits) {
        assert.deepEqual(Object.keys(credit).sort(), ['label', 'value'], `${at}: credit fields`);
        assert.equal(typeof credit.label, 'string', `${at}: credit label`);
        assert.equal(typeof credit.value, 'string', `${at}: credit value`);
        assert.ok(credit.label.length > 0, `${at}: credit label must not be empty`);
        assert.ok(credit.value.length > 0, `${at}: credit value must not be empty`);
      }

      for (const stanza of song.stanzas) {
        const keys = Object.keys(stanza).sort().join(',');
        assert.ok(
          keys === 'label,lines' || keys === 'label,lines,note',
          `${at}: unexpected stanza fields ${JSON.stringify(Object.keys(stanza))}`,
        );
        assert.equal(typeof stanza.label, 'string', `${at}: stanza label`);
        assert.ok(Array.isArray(stanza.lines), `${at}: stanza lines`);
        for (const line of stanza.lines) {
          assert.equal(typeof line, 'string', `${at}: lyric line type`);
        }
        if (Object.hasOwn(stanza, 'note')) {
          assert.equal(typeof stanza.note, 'string', `${at}: stanza note`);
          assert.ok(stanza.note.length > 0, `${at}: stanza note must not be empty`);
        }
      }
    }
  });
});
