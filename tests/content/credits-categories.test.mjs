import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  ALLOWED_CREDIT_LABELS,
  EXPECTED_CATEGORIES,
  EXPECTED_CATEGORY_LABELS,
  EXPECTED_CREDITS,
  EXPECTED_SLUGS,
  loadGeneratedSongs,
  parseSourceIndependently,
} from './support/content-fixture.mjs';

const { songs, categoryLabels } = await loadGeneratedSongs();
const sourceSongs = parseSourceIndependently();
const songsBySlug = new Map(songs.map((song) => [song.id, song]));

describe('credits', () => {
  it('has the exact expected credits for every song', () => {
    assert.equal(songs.length, 20);
    assert.equal(Object.keys(EXPECTED_CREDITS).length, 20);

    for (const slug of EXPECTED_SLUGS) {
      const song = songsBySlug.get(slug);
      assert.ok(song, `missing song ${slug}`);
      assert.deepEqual(song.credits, EXPECTED_CREDITS[slug], `credits for ${slug}`);
    }
  });

  it('parses the same credits from the source as the content spec', () => {
    for (const [index, song] of songs.entries()) {
      assert.deepEqual(
        sourceSongs[index].credits,
        EXPECTED_CREDITS[song.id],
        `${song.id}: the independent source parse differs from the expected credits`,
      );
      assert.deepEqual(
        song.credits,
        sourceSongs[index].credits,
        `${song.id}: generated credits differ from the independently parsed source`,
      );
    }
  });

  it('keeps source credit labels and values intact, without markdown or extra whitespace', () => {
    for (const song of songs) {
      for (const credit of song.credits) {
        const where = `${song.id} / ${credit.label}`;
        assert.ok(
          ALLOWED_CREDIT_LABELS.includes(credit.label),
          `${where}: unexpected credit label ${JSON.stringify(credit.label)}`,
        );
        assert.equal(credit.label, credit.label.trim(), `${where}: label whitespace`);
        assert.ok(!credit.label.endsWith(':'), `${where}: the colon belongs to the markdown, not the label`);
        assert.ok(!credit.label.includes('*'), `${where}: markdown leaked into the label`);
        assert.equal(credit.value, credit.value.trim(), `${where}: value whitespace`);
        assert.ok(credit.value.length > 0, `${where}: empty value`);
        assert.ok(!credit.value.includes('**'), `${where}: markdown leaked into the value`);
        assert.ok(!credit.value.includes('\n'), `${where}: multi-line credit value`);
      }
    }
  });

  it('supports all four source credit label shapes with the expected counts', () => {
    const counts = {};

    for (const song of songs) {
      for (const credit of song.credits) {
        counts[credit.label] = (counts[credit.label] ?? 0) + 1;
      }
    }

    assert.deepEqual(counts, {
      Text: 15,
      Melodie: 6,
      'Text und Melodie': 4,
      'Text und Musik': 1,
    });
    assert.deepEqual(Object.keys(counts).sort(), [...ALLOWED_CREDIT_LABELS].sort());
    assert.equal(
      songs.reduce((total, song) => total + song.credits.length, 0),
      26,
    );
  });

  it('gives every song one or two credits, in source order', () => {
    const withTwoCredits = [];

    for (const song of songs) {
      assert.ok(
        song.credits.length >= 1 && song.credits.length <= 2,
        `${song.id}: expected 1-2 credits, found ${song.credits.length}`,
      );
      if (song.credits.length === 2) {
        withTwoCredits.push(song.id);
        assert.deepEqual(
          song.credits.map((credit) => credit.label),
          ['Text', 'Melodie'],
          `${song.id}: two-credit songs must list Text before Melodie`,
        );
      }
      if (song.credits.length === 1) {
        assert.ok(
          ['Text', 'Text und Melodie', 'Text und Musik'].includes(song.credits[0].label),
          `${song.id}: unexpected single credit label ${song.credits[0].label}`,
        );
      }
    }

    assert.deepEqual(withTwoCredits, [
      'stille-nacht',
      'tochter-zion',
      'alle-jahre-wieder',
      'morgen-kinder-wirds-was-geben',
      'es-wird-scho-glei-dumpa',
      'herbei-o-ihr-glaeubgen',
    ]);
  });

  it('keeps multi-author, descriptive and attributed credit values intact', () => {
    const value = (slug, label) => {
      const credit = songsBySlug.get(slug).credits.find((entry) => entry.label === label);
      assert.ok(credit, `${slug}: missing ${label} credit`);
      return credit.value;
    };

    // Two authors in a single source value.
    assert.equal(
      value('o-du-froehliche', 'Text'),
      'Johannes Daniel Falk (1819), Heinrich Holzschuher (1829)',
    );
    assert.equal(value('o-tannenbaum', 'Text'), 'August Zarnack (1819), Ernst Anschütz (1824)');

    // A colon inside the value must not be mistaken for a label separator.
    assert.equal(
      value('es-ist-ein-ros-entsprungen', 'Text'),
      '16. Jahrhundert, Strophe 2: Michael Praetorius (1609)',
    );

    // En dash in the dates.
    assert.equal(value('kling-gloeckchen', 'Text'), 'Karl Enslin (1814–1875)');
    assert.equal(value('es-wird-scho-glei-dumpa', 'Text'), 'Anton Reidinger (1839–1912)');

    // Descriptive "who/when/where" values.
    assert.equal(
      value('lasst-uns-froh-und-munter-sein', 'Text und Melodie'),
      'aus dem 19. Jahrhundert (Rheinland/Hunsrück)',
    );
    assert.equal(value('schneefloeckchen-weissroeckchen', 'Text'), 'nach Hedwig Haberkern (1869)');
    assert.equal(value('es-wird-scho-glei-dumpa', 'Melodie'), 'trad. Marienlied (publ. 1765)');
    assert.equal(value('in-der-weihnachtsbaeckerei', 'Text und Musik'), 'Rolf Zuckowski (1987)');
    assert.equal(
      value('der-kleine-trommler', 'Text und Melodie'),
      'traditionell (übersetzt aus dem Englischen)',
    );
    assert.equal(value('vom-himmel-hoch', 'Text und Melodie'), 'Martin Luther (1534/1539)');
    assert.equal(value('maria-durch-ein-dornwald-ging', 'Text und Melodie'), 'unbekannt (16. Jahrhundert)');
    assert.equal(value('macht-hoch-die-tuer', 'Text'), 'Georg Weissel (1623)');
    assert.equal(value('tochter-zion', 'Melodie'), 'Georg Friedrich Händel');
    assert.equal(value('herbei-o-ihr-glaeubgen', 'Melodie'), 'John Francis Wade (1743)');
    assert.equal(value('alle-jahre-wieder', 'Melodie'), 'Friedrich Silcher (1842)');
    assert.equal(value('morgen-kinder-wirds-was-geben', 'Melodie'), 'Carl Gottlieb Hering (1809)');
    assert.equal(value('stille-nacht', 'Text'), 'Joseph Mohr (1816)');
    assert.equal(value('stille-nacht', 'Melodie'), 'Franz Xaver Gruber (1818)');
    assert.equal(value('ihr-kinderlein-kommet', 'Text'), 'Christoph von Schmid (1798)');
    assert.equal(value('leise-rieselt-der-schnee', 'Text'), 'Eduard Ebel (1895)');
    assert.equal(value('suesser-die-glocken-nie-klingen', 'Text'), 'Friedrich Wilhelm Kritzinger (1856)');
    assert.equal(value('tochter-zion', 'Text'), 'Friedrich Heinrich Ranke (1826)');
    assert.equal(value('herbei-o-ihr-glaeubgen', 'Text'), 'Friedrich Heinrich Ranke (1826)');
    assert.equal(value('morgen-kinder-wirds-was-geben', 'Text'), 'Karl Friedrich Splittegarb (1795)');
    assert.equal(value('alle-jahre-wieder', 'Text'), 'Wilhelm Hey (1837)');
  });
});

describe('categories', () => {
  const validCategories = Object.keys(EXPECTED_CATEGORY_LABELS);

  it('assigns the curated categories to every song', () => {
    assert.equal(Object.keys(EXPECTED_CATEGORIES).length, 20);
    assert.deepEqual(Object.keys(EXPECTED_CATEGORIES), EXPECTED_SLUGS);

    for (const [index, song] of songs.entries()) {
      assert.equal(song.id, EXPECTED_SLUGS[index]);
      assert.deepEqual(song.categories, EXPECTED_CATEGORIES[song.id], `categories for ${song.id}`);
    }
  });

  it('uses only the controlled vocabulary and 1-2 unique categories per song', () => {
    for (const song of songs) {
      assert.ok(Array.isArray(song.categories), `${song.id}: categories must be an array`);
      assert.ok(
        song.categories.length >= 1 && song.categories.length <= 2,
        `${song.id}: expected 1-2 categories, found ${song.categories.length}`,
      );
      assert.equal(
        new Set(song.categories).size,
        song.categories.length,
        `${song.id}: duplicate categories ${JSON.stringify(song.categories)}`,
      );
      for (const category of song.categories) {
        assert.equal(typeof category, 'string', `${song.id}: category type`);
        assert.ok(
          validCategories.includes(category),
          `${song.id}: invalid category ${JSON.stringify(category)}`,
        );
      }
    }
  });

  it('uses all five categories across the collection', () => {
    const used = [...new Set(songs.flatMap((song) => song.categories))].sort();
    assert.deepEqual(used, [...validCategories].sort());
    assert.equal(used.length, 5);
  });

  it('keeps the expected spread across the vocabulary', () => {
    const counts = Object.fromEntries(validCategories.map((category) => [category, 0]));

    for (const song of songs) {
      for (const category of song.categories) {
        counts[category] += 1;
      }
    }

    assert.deepEqual(counts, {
      klassiker: 8,
      besinnlich: 11,
      froehlich: 7,
      kirchlich: 7,
      kinder: 7,
    });
    assert.equal(
      Object.values(counts).reduce((total, count) => total + count, 0),
      40,
      'every one of the 20 songs has two categories',
    );
  });

  it('labels every category exactly as required', () => {
    assert.deepEqual(categoryLabels, EXPECTED_CATEGORY_LABELS);
    assert.deepEqual(Object.keys(categoryLabels), validCategories);

    for (const category of validCategories) {
      assert.equal(typeof categoryLabels[category], 'string');
      assert.ok(categoryLabels[category].length > 0);
    }

    assert.equal(categoryLabels.klassiker, 'Klassiker');
    assert.equal(categoryLabels.besinnlich, 'Besinnlich');
    assert.equal(categoryLabels.froehlich, 'Fröhlich');
    assert.equal(categoryLabels.kirchlich, 'Kirchlich');
    assert.equal(categoryLabels.kinder, 'Für Kinder');
  });
});
