import {
  categoryLabels,
  expectedSongTitle,
  getTotalLineCount,
  getTotalStanzaCount,
  songs,
  TOTAL_LINES,
  TOTAL_SONGS,
  TOTAL_STANZAS,
} from './helpers/content';
import {
  expectNoHorizontalOverflow,
  expectSongContentRendered,
  gotoHome,
  gotoSong,
  visiblePageText,
} from './helpers/app';
import { expect, test } from './helpers/fixtures';

/**
 * Content consistency: the rendered DOM of every static song page is compared
 * against the generated content source of truth (`src/data/songs.ts`).
 *
 * Direct navigation for all 20 slugs is part of this sweep: every clean URL
 * must return 200 and pre-render its complete song (title, credits, stanza
 * labels, notes, every lyric line with exact line breaks, closing).
 */
test('content: the source data has exactly 20 unique songs, 57 unique stanzas and 339 lines (no duplicated collection)', async () => {
  expect(songs).toHaveLength(TOTAL_SONGS);
  expect(getTotalStanzaCount()).toBe(TOTAL_STANZAS);
  expect(getTotalLineCount()).toBe(TOTAL_LINES);

  const ids = songs.map((song) => song.id);
  const titles = songs.map((song) => song.title);
  expect(new Set(ids).size).toBe(TOTAL_SONGS);
  expect(new Set(titles).size).toBe(TOTAL_SONGS);
  expect(ids, 'song order / numbering').toEqual(
    [...songs].sort((a, b) => a.number - b.number).map((song) => song.id),
  );
  expect(songs.map((song) => song.number)).toEqual(
    Array.from({ length: TOTAL_SONGS }, (_, index) => index + 1),
  );

  // A duplicated collection would double the songs or stanzas; all stanza
  // texts are unique, so a copy-paste duplicate cannot hide in the data.
  const stanzaTexts = songs.flatMap((song) => song.stanzas.map((stanza) => stanza.lines.join('\n')));
  expect(new Set(stanzaTexts).size).toBe(TOTAL_STANZAS);
  for (const song of songs) {
    expect(song.credits.length, `credits for ${song.id}`).toBeGreaterThanOrEqual(1);
    expect(song.categories.length, `categories for ${song.id}`).toBeGreaterThanOrEqual(1);
    for (const stanza of song.stanzas) {
      expect(stanza.lines.length, `lines in ${song.id} ${stanza.label}`).toBeGreaterThanOrEqual(2);
      expect(stanza.label).toMatch(/^\d+\. Strophe$/);
    }
  }
});

// Split the 20-song DOM sweep into parallel chunks of four for fast feedback.
for (let start = 0; start < TOTAL_SONGS; start += 4) {
  const chunk = songs.slice(start, start + 4);
  test(`content: songs ${String(start + 1).padStart(2, '0')}–${String(start + chunk.length).padStart(2, '0')} render title, credits, every stanza + lyric line and clean URL`, async ({
    page,
  }) => {
    for (const song of chunk) {
      await gotoSong(page, song.id);
      await expect(page).toHaveTitle(expectedSongTitle(song));
      await expect(page.locator('html')).toHaveAttribute('lang', 'de');

      await expectSongContentRendered(page, song);

      // Position label and lyric header.
      const position = `LIED ${String(song.number).padStart(2, '0')} / ${String(TOTAL_SONGS).padStart(2, '0')}`;
      const body = await visiblePageText(page);
      expect(body, `position label for ${song.id}`).toContain(position);
      expect(body, `lyrics header for ${song.id}`).toContain('LIEDTEXT');
      expect(body, `closing wish for ${song.id}`).toContain('Frohe Weihnachten');
      expect(body, `onward label for ${song.id}`).toContain('WEITER IM LIEDERBUCH');
      // UTF-8 integrity: no mojibake (e.g. "Â·" instead of "·") in visible text.
      expect(body, `mojibake in ${song.id}`).not.toMatch(/Ã|Â|â€|�/);
      expect(body, `category eyebrow for ${song.id}`).toContain(
        song.categories
          .map((category) => categoryLabels[category])
          .join(' · ')
          .toUpperCase(),
      );

      // Credits are verbatim (original spelling preserved, including umlauts).
      const heroText = await page.getByTestId('song-hero').innerText();
      for (const credit of song.credits) {
        expect(heroText, `credit ${credit.label} for ${song.id}`).toContain(credit.value);
      }

      await expectNoHorizontalOverflow(page, `song ${song.id}`);
    }
  });
}

test('content: songs 8 and 9 keep the original stanza numbering (1,2,6 and 1,4,5)', async ({ page }) => {
  // Song 8 "Vom Himmel hoch": stanzas 1, 2, 6.
  const song8 = songs.find((song) => song.id === 'vom-himmel-hoch')!;
  expect(song8.stanzas.map((stanza) => stanza.label)).toEqual([
    '1. Strophe',
    '2. Strophe',
    '6. Strophe',
  ]);
  await gotoSong(page, 'vom-himmel-hoch');
  // The decorative two-digit number ("01", "06", …) is aria-hidden and sits
  // directly before the original label in textContent ("011. Strophe"), so the
  // label assertions are case-insensitive regexes rather than exact strings.
  await expect(page.getByTestId('stanza-1')).toContainText(/1\.\s*Strophe/i);
  await expect(page.getByTestId('stanza-2')).toContainText(/2\.\s*Strophe/i);
  await expect(page.getByTestId('stanza-3')).toContainText(/6\.\s*Strophe/i);
  await expect(page.getByTestId('stanza-3')).toContainText('06');
  // It must not renumber the third stanza as "3. Strophe".
  await expect(page.getByTestId('stanza-3')).not.toContainText(/3\.\s*Strophe/i);
  await expect(page.getByTestId('stanza-1')).not.toContainText(/6\.\s*Strophe/i);

  // Song 9 "Macht hoch die Tür": stanzas 1, 4, 5.
  const song9 = songs.find((song) => song.id === 'macht-hoch-die-tuer')!;
  expect(song9.stanzas.map((stanza) => stanza.label)).toEqual([
    '1. Strophe',
    '4. Strophe',
    '5. Strophe',
  ]);
  await gotoSong(page, 'macht-hoch-die-tuer');
  await expect(page.getByTestId('stanza-1')).toContainText(/1\.\s*Strophe/i);
  await expect(page.getByTestId('stanza-2')).toContainText(/4\.\s*Strophe/i);
  await expect(page.getByTestId('stanza-2')).toContainText('04');
  await expect(page.getByTestId('stanza-3')).toContainText(/5\.\s*Strophe/i);
  await expect(page.getByTestId('stanza-3')).toContainText('05');
  await expect(page.getByTestId('stanza-2')).not.toContainText(/2\.\s*Strophe/i);
  await expect(page.getByTestId('stanza-3')).not.toContainText(/3\.\s*Strophe/i);

  // The stanza count label still reports the real number of stanzas (3 each).
  await expect(page.getByTestId('song-lyrics').locator('..')).toContainText('3 Strophen');
});

test('content: song 18 carries the original Austrian dialect note on its first stanza', async ({
  page,
}) => {
  const song = songs.find((candidate) => candidate.id === 'es-wird-scho-glei-dumpa')!;
  expect(song.stanzas[0].note).toBe('Original in österreichischer Mundart');
  expect(song.stanzas.slice(1).every((stanza) => !stanza.note)).toBe(true);

  await gotoSong(page, 'es-wird-scho-glei-dumpa');
  await expect(page.getByTestId('song-title')).toHaveText('Es wird scho glei dumpa');
  await expect(page.getByTestId('stanza-1-note')).toHaveText(
    'Original in österreichischer Mundart',
  );
  await expect(page.locator('[data-testid$="-note"]')).toHaveCount(1);
  await expectSongContentRendered(page, song);
});

test('content: all 20 song pages are directly reachable by their clean URL and linked from home', async ({
  page,
}) => {
  const decodeHtml = (value: string): string =>
    value
      .replace(/&#x27;|&#39;|&apos;/g, "'")
      .replace(/&quot;|&#34;/g, '"')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');

  await gotoHome(page);
  const rowIds = await page
    .locator('[data-testid^="song-row-"]')
    .evaluateAll((elements) =>
      elements.map((element) => (element.getAttribute('data-testid') ?? '').replace(/^song-row-/, '')),
    );
  expect(rowIds).toEqual(songs.map((song) => song.id));

  // Each row links to its own clean song URL: verify the target page exists and
  // is the correct song (direct request, no client-side state).
  for (const song of songs) {
    const response = await page.request.get(`/lied/${song.id}`);
    expect(response.status(), `/lied/${song.id}`).toBe(200);
    const html = decodeHtml(await response.text());
    expect(html, `server-rendered lyrics for ${song.id}`).toContain(song.stanzas[0].lines[0]);
    // The serialized route page must not contain another song's stanza block
    // instead of its own. Checking the first line plus title is a cheap guard
    // against wrong static params.
    expect(html).toContain(expectedSongTitle(song));
  }
});
