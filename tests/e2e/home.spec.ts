import {
  allSongIds,
  CATEGORY_ORDER,
  EXPECTED_CATEGORY_COUNTS,
  FILTER_ORDER,
  NO_RESULTS_QUERY,
  SEARCH_CASES,
  SEARCH_FILTER_CASES,
  songById,
  songIdsForCategory,
  songs,
  categoryLabels,
  TOTAL_SONGS,
} from './helpers/content';
import {
  ALL_SONG_ROWS,
  expectNoHorizontalOverflow,
  expectPageContains,
  expectSongIds,
  expectToggleState,
  goBack,
  gotoHome,
  readPrefs,
  reloadPage,
  visiblePageText,
  visibleSongTitle,
} from './helpers/app';
import { expect, resetPrefs, test } from './helpers/fixtures';

test.beforeEach(async ({ context }) => {
  await resetPrefs(context);
});

test('home: hero, metadata and the full 20-song index render', async ({ page }) => {
  await gotoHome(page);
  await expect(page).toHaveTitle('Sternenklang – Weihnachtslieder zum Mitsingen');

  const text = await visiblePageText(page);
  expect(text).toContain('Sternenklang');
  expect(text).toContain('Adventszeit');
  expect(text).toContain('DEIN WEIHNACHTSLIEDERBUCH');
  expect(text).toContain('Lieder für stille Abende.');
  expect(text).toContain(
    '20 bekannte Weihnachtslieder zum Mitsingen, Innehalten und Teilen – alle Texte auch offline.',
  );
  expect(text).toContain('20 Lieder · 57 Strophen');

  // Headline is exposed as a heading; the section heading is a second heading.
  await expect(
    page.getByRole('heading', { name: /Lieder für\s+stille Abende\./ }),
    'hero headline should be exposed as a heading',
  ).toBeVisible();

  // The plain list contains every song exactly once, in book order.
  await expect(page.getByTestId('song-list')).toBeVisible();
  await expectSongIds(page, allSongIds());
  await expect(page.locator(ALL_SONG_ROWS)).toHaveCount(TOTAL_SONGS);

  for (const song of songs) {
    const row = page.getByTestId(`song-row-${song.id}`);
    await expect(row).toHaveAttribute('role', 'link');
    const rowText = await row.innerText();
    expect(rowText, `row ${song.id} title`).toContain(song.title);
    expect(rowText, `row ${song.id} number`).toContain(String(song.number).padStart(2, '0'));
    expect(rowText.toUpperCase(), `row ${song.id} stanza count`).toContain(
      `${song.stanzas.length} ${song.stanzas.length === 1 ? 'STROPHE' : 'STROPHEN'}`,
    );
    expect(rowText.toUpperCase(), `row ${song.id} primary category`).toContain(
      categoryLabels[song.categories[0] as (typeof CATEGORY_ORDER)[number]].toUpperCase(),
    );
    // The heart is a sibling button, never nested inside the row link.
    expect(
      await page.getByTestId(`favorite-${song.id}`).evaluate((el) => !!el.closest('[role="link"]')),
      `favorite-${song.id} must not be nested in the row link`,
    ).toBe(false);
  }

  // Footer / closing benediction.
  await page.getByText('Frohe Weihnachten', { exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByText('Frohe Weihnachten', { exact: true })).toBeVisible();
  await expect(
    page.getByText('20 Lieder · 57 Strophen · mit Sorgfalt gesammelt', { exact: true }),
  ).toBeVisible();
});

test('home: all 20 rows are reachable, open the right song and browser-back returns to the index', async ({
  page,
}) => {
  await gotoHome(page);

  // Every single row can be scrolled into view (no clipped / unreachable entries).
  for (const song of songs) {
    const row = page.getByTestId(`song-row-${song.id}`);
    await row.scrollIntoViewIfNeeded();
    await expect(row, `row ${song.id} should be reachable`).toBeVisible();
  }

  const last = songs[songs.length - 1];
  const lastRow = page.getByTestId(`song-row-${last.id}`);
  await lastRow.scrollIntoViewIfNeeded();
  await lastRow.click();
  await expect(page).toHaveURL(new RegExp(`/lied/${last.id}(?:/)?$`));
  await expect(visibleSongTitle(page)).toHaveText(last.title);
  await expect(page.getByTestId('song-screen')).toBeVisible();

  await goBack(page);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await expectSongIds(page, allSongIds());

  // And the first row opens song #1.
  const first = songs[0];
  await page.getByTestId(`song-row-${first.id}`).scrollIntoViewIfNeeded();
  await page.getByTestId(`song-row-${first.id}`).click();
  await expect(page).toHaveURL(new RegExp(`/lied/${first.id}(?:/)?$`));
  await expect(visibleSongTitle(page)).toHaveText(first.title);
});

test('home: category chips produce the expected counts, headings and selected states', async ({
  page,
}) => {
  await gotoHome(page);

  // The data contract behind the counts: 20 songs, 57 stanzas.
  expect(songs).toHaveLength(20);
  expect(songs.reduce((total, song) => total + song.stanzas.length, 0)).toBe(57);
  expect(songIdsForCategory('klassiker')).toHaveLength(EXPECTED_CATEGORY_COUNTS.klassiker);
  expect(songIdsForCategory('besinnlich')).toHaveLength(EXPECTED_CATEGORY_COUNTS.besinnlich);
  expect(songIdsForCategory('froehlich')).toHaveLength(EXPECTED_CATEGORY_COUNTS.froehlich);
  expect(songIdsForCategory('kirchlich')).toHaveLength(EXPECTED_CATEGORY_COUNTS.kirchlich);
  expect(songIdsForCategory('kinder')).toHaveLength(EXPECTED_CATEGORY_COUNTS.kinder);

  // All chips exist in the designed order with correct names and exposed toggle states.
  const chips = page.locator('[data-testid^="filter-"]:visible');
  await expect(chips).toHaveCount(FILTER_ORDER.length);
  const chipIds = await chips.evaluateAll((els) =>
    els.map((el) => (el.getAttribute('data-testid') ?? '').replace(/^filter-/, '')),
  );
  expect(chipIds).toEqual([...FILTER_ORDER]);

  await expectToggleState(page.getByTestId('filter-all'), true);
  for (const id of FILTER_ORDER.slice(1)) {
    await expectToggleState(page.getByTestId(`filter-${id}`), false);
    if (id !== 'favorites') {
      await expect(page.getByTestId(`filter-${id}`)).toHaveAccessibleName(
        new RegExp(`^${categoryLabels[id as (typeof CATEGORY_ORDER)[number]]}`),
      );
    }
  }
  await expect(page.getByRole('heading', { name: 'Alle Lieder' })).toBeVisible();
  await expect(page.getByText('20 Lieder', { exact: true })).toBeVisible();

  for (const category of CATEGORY_ORDER) {
    const expectedIds = songIdsForCategory(category);
    await page.getByTestId(`filter-${category}`).click();

    await expectSongIds(page, expectedIds);
    expect(expectedIds.length).toBe(EXPECTED_CATEGORY_COUNTS[category]);
    await expect(
      page.getByRole('heading', { name: categoryLabels[category], exact: true }),
    ).toBeVisible();
    await expect(page.getByText(`${expectedIds.length} von 20 Liedern`, { exact: true })).toBeVisible();
    await expectToggleState(page.getByTestId(`filter-${category}`), true);

    // Every other chip must now report the unselected state.
    for (const other of FILTER_ORDER) {
      if (other !== category) {
        await expectToggleState(page.getByTestId(`filter-${other}`), false);
      }
    }
  }

  // Back to the complete index.
  await page.getByTestId('filter-all').click();
  await expectSongIds(page, allSongIds());
  await expect(page.getByRole('heading', { name: 'Alle Lieder' })).toBeVisible();
  await expect(page.getByText('20 Lieder', { exact: true })).toBeVisible();
  await expectToggleState(page.getByTestId('filter-all'), true);
});

// The 13 search foldings are split across two tests (7 + 6) so each stays well
// under the per-test timeout while still covering every required query.
const SEARCH_PARTS = [SEARCH_CASES.slice(0, 7), SEARCH_CASES.slice(7)] as const;

for (const [partIndex, cases] of SEARCH_PARTS.entries()) {
  test(`home: search folds umlauts and ß, matches titles and lyric lines, and clears cleanly (part ${partIndex + 1}/2)`, async ({
    page,
  }) => {
    await gotoHome(page);
    const input = page.getByTestId('search-input');

    await expect(input).toHaveAttribute('placeholder', 'Lied oder Zeile suchen …');
    await expect(input).toHaveAccessibleName('Weihnachtslieder durchsuchen');
    await expect(page.getByTestId('search-clear')).toHaveCount(0);

    for (const { query, ids } of cases) {
      await input.fill(query);

      await expectSongIds(page, ids);
      await expect(page.getByRole('heading', { name: 'Suchergebnisse' })).toBeVisible();
      const countText = `${ids.length} von 20 Liedern`;
      await expect(page.getByText(countText, { exact: true })).toBeVisible();

      // The live count is announced to assistive technology.
      const liveRegion = page.locator('[aria-live="polite"]').filter({ hasText: countText });
      await expect(liveRegion.first(), 'live search result count').toBeVisible();

      // The clear affordance appears for a non-empty query and clears both the
      // input and the result list (the active filter, if any, is kept).
      await expect(page.getByTestId('search-clear')).toBeVisible();
      await expect(page.getByTestId('search-clear')).toHaveAccessibleName('Suche leeren');

      await page.getByTestId('search-clear').click();
      await expect(input).toHaveValue('');
      await expectSongIds(page, allSongIds());
      await expect(page.getByTestId('search-clear')).toHaveCount(0);
    }

    if (partIndex === 1) {
      // Lyric search from the middle of a stanza finds the song and surfaces a snippet.
      await input.fill('krippe');
      await expectSongIds(page, ['ihr-kinderlein-kommet', 'der-kleine-trommler']);
      await expect(page.getByTestId('song-snippet-ihr-kinderlein-kommet')).toBeVisible();
      await expect(page.getByTestId('song-snippet-der-kleine-trommler')).toBeVisible();

      // Clearing the query keeps an active category filter (search "leeren" only).
      await page.getByTestId('search-clear').click();
      await page.getByTestId('filter-kinder').click();
      await expectSongIds(page, songIdsForCategory('kinder'));
      await input.fill('schnee');
      await expectSongIds(page, ['schneefloeckchen-weissroeckchen']);
      await page.getByTestId('search-clear').click();
      await expect(input).toHaveValue('');
      await expectSongIds(page, songIdsForCategory('kinder'));
      await expectToggleState(page.getByTestId('filter-kinder'), true);
      await expect(page.getByRole('heading', { name: 'Für Kinder', exact: true })).toBeVisible();
    }
  });
}

test('home: filter and query combine with AND semantics; no-results state resets cleanly', async ({
  page,
}) => {
  await gotoHome(page);
  const input = page.getByTestId('search-input');

  for (const { filter, query, ids } of SEARCH_FILTER_CASES) {
    if (ids.length === 0) continue;
    await page.getByTestId(`filter-${filter}`).click();
    await input.fill(query);
    await expectSongIds(page, ids);
    await expect(page.getByRole('heading', { name: 'Suchergebnisse' })).toBeVisible();
    await expect(page.getByText(`${ids.length} von 20 Liedern`, { exact: true })).toBeVisible();
    await expectToggleState(page.getByTestId(`filter-${filter}`), true);
    await page.getByTestId('search-clear').click();
    await input.fill('');
  }

  // A query that yields nothing while a category filter is active.
  await page.getByTestId('filter-all').click();
  await page.getByTestId('filter-kinder').click();
  await input.fill('glocken');
  await expectSongIds(page, []);
  await expect(page.getByTestId('song-list')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Suchergebnisse' })).toBeVisible();
  await expect(page.getByText('0 von 20 Liedern', { exact: true })).toBeVisible();
  await expect(page.getByTestId('random-song-button')).toHaveCount(0);
  await expect(page.getByTestId('empty-state')).toBeVisible();
  const emptyText = await page.getByTestId('empty-state').innerText();
  expect(emptyText).toContain('Kein Lied gefunden');
  expect(emptyText).toContain('Versuch es mit einem anderen Titel oder einer Zeile.');
  await expect(page.getByTestId('empty-action')).toHaveAccessibleName('Suche zurücksetzen');
  await expectToggleState(page.getByTestId('filter-kinder'), true);

  // Reset clears the query, keeps the explicitly chosen category and brings its songs back.
  await page.getByTestId('empty-action').click();
  await expect(input).toHaveValue('');
  await expectSongIds(page, songIdsForCategory('kinder'));
  await expect(page.getByRole('heading', { name: 'Für Kinder', exact: true })).toBeVisible();
  await expectToggleState(page.getByTestId('filter-kinder'), true);
  await expect(page.getByTestId('random-song-button')).toBeVisible();

  // A nonsense query from the "Alle" state resets to the full index.
  await page.getByTestId('filter-all').click();
  await input.fill(NO_RESULTS_QUERY);
  await expectSongIds(page, []);
  await expect(page.getByTestId('empty-state')).toBeVisible();
  await expect(page.getByText('Kein Lied gefunden', { exact: true })).toBeVisible();
  await expect(page.getByTestId('random-song-button')).toHaveCount(0);
  await page.getByTestId('empty-action').click();
  await expect(input).toHaveValue('');
  await expectSongIds(page, allSongIds());
  await expect(page.getByTestId('empty-state')).toHaveCount(0);
  await expectToggleState(page.getByTestId('filter-all'), true);
});

test('home: favorites toggle, filter, persist across reload and show thoughtful empty states', async ({
  page,
}) => {
  await gotoHome(page);

  // Empty favourites state.
  await page.getByTestId('filter-favorites').click();
  await expectSongIds(page, []);
  await expect(page.getByRole('heading', { name: 'Deine Favoriten' })).toBeVisible();
  await expect(page.getByTestId('random-song-button')).toHaveCount(0);
  const empty = page.getByTestId('empty-state');
  await expect(empty).toBeVisible();
  const emptyText = await empty.innerText();
  expect(emptyText).toContain('Noch keine Favoriten');
  expect(emptyText).toContain('Tippe bei einem Lied auf das Herz, um es hier zu sammeln.');
  await expect(page.getByTestId('empty-action')).toHaveAccessibleName('Alle Lieder ansehen');

  await page.getByTestId('empty-action').click();
  await expectSongIds(page, allSongIds());
  await expectToggleState(page.getByTestId('filter-all'), true);

  const first = page.getByTestId('favorite-stille-nacht');
  const third = page.getByTestId('favorite-o-tannenbaum');

  // Initial state + accessible names.
  await expect(first).toHaveAttribute('role', 'button');
  await expect(first).toHaveAccessibleName('Zu Favoriten hinzufügen: Stille Nacht, heilige Nacht');
  await expectToggleState(first, false);

  // Toggling the heart must not navigate away.
  await first.click();
  await expect(page).toHaveURL(/\/$/);
  await expectToggleState(first, true);
  await expect(first).toHaveAccessibleName('Aus Favoriten entfernen: Stille Nacht, heilige Nacht');

  await third.scrollIntoViewIfNeeded();
  await third.click();
  await expectToggleState(third, true);
  await expect(page).toHaveURL(/\/$/);

  // Favorites chip count + accessible name reflect two saved songs.
  const favoritesChip = page.getByTestId('filter-favorites');
  await expect(favoritesChip).toHaveAccessibleName('Favoriten, 2 Favoriten');
  await expect(favoritesChip).toContainText('2');

  // Persisted immediately to localStorage (AsyncStorage web) in book order.
  await expect.poll(async () => (await readPrefs(page))?.favoriteIds).toEqual([
    'stille-nacht',
    'o-tannenbaum',
  ]);

  // Favorites filter shows only saved songs, in book order.
  await favoritesChip.click();
  await expectSongIds(page, ['stille-nacht', 'o-tannenbaum']);
  await expect(page.getByRole('heading', { name: 'Deine Favoriten' })).toBeVisible();
  await expect(page.getByText('2 von 20 Liedern', { exact: true })).toBeVisible();

  // Removing one while the filter is active makes the row disappear immediately.
  await page.getByTestId('favorite-o-tannenbaum').click();
  await expectSongIds(page, ['stille-nacht']);
  await expect(page.getByText('1 von 20 Liedern', { exact: true })).toBeVisible();
  await expect(favoritesChip).toHaveAccessibleName('Favoriten, 1 Favorit');
  await expect(page.getByTestId('favorite-o-tannenbaum')).toHaveCount(0);

  // Reload: the favorite survived; the transient filter resets to "Alle".
  await reloadPage(page);
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await expectSongIds(page, allSongIds());
  await expectToggleState(page.getByTestId('favorite-stille-nacht'), true);
  await expectToggleState(page.getByTestId('favorite-o-tannenbaum'), false);
  await expect(page.getByTestId('filter-favorites')).toHaveAccessibleName('Favoriten, 1 Favorit');
  expect((await readPrefs(page))?.favoriteIds).toEqual(['stille-nacht']);

  await page.getByTestId('filter-favorites').click();
  await expectSongIds(page, ['stille-nacht']);

  // Removing the last favorite shows the (still persistent) empty state.
  await page.getByTestId('favorite-stille-nacht').click();
  await expectSongIds(page, []);
  await expect(page.getByTestId('empty-state')).toContainText('Noch keine Favoriten');
  await expect.poll(async () => (await readPrefs(page))?.favoriteIds).toEqual([]);
  await reloadPage(page);
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await page.getByTestId('filter-favorites').click();
  await expect(page.getByTestId('empty-state')).toContainText('Noch keine Favoriten');
  await expect(page.getByTestId('empty-action')).toHaveAccessibleName('Alle Lieder ansehen');
});

test('home: Zufallslied draws only from the visible results and is absent when empty', async ({
  page,
}) => {
  await gotoHome(page);

  // Narrow the pool to two songs, then the random pick must be one of them.
  await page.getByTestId('filter-kinder').click();
  await page.getByTestId('search-input').fill('krippe');
  const visible = ['ihr-kinderlein-kommet', 'der-kleine-trommler'];
  await expectSongIds(page, visible);
  await expect(page.getByTestId('random-song-button')).toBeVisible();
  await expect(page.getByTestId('random-song-button')).toHaveAccessibleName('Zufallslied');

  await page.getByTestId('random-song-button').click();
  await expect(page).toHaveURL(/\/lied\/[a-z0-9-]+\/?$/);
  const openedId = new URL(page.url()).pathname.replace(/^\/lied\//, '').replace(/\/$/, '');
  expect(visible, 'random song must come from the visible result set').toContain(openedId);
  await expect(visibleSongTitle(page)).toHaveText(songById(openedId).title);

  await goBack(page);
  await expect(page.getByTestId('home-screen')).toBeVisible();

  // With zero results the control disappears entirely.
  await page.getByTestId('search-input').fill(NO_RESULTS_QUERY);
  await expectSongIds(page, []);
  await expect(page.getByTestId('random-song-button')).toHaveCount(0);

  // From the full index any of the 20 songs is valid.
  await page.getByTestId('filter-all').click();
  await page.getByTestId('search-input').fill('');
  await expectSongIds(page, allSongIds());
  await page.getByTestId('random-song-button').click();
  await expect(page).toHaveURL(/\/lied\/[a-z0-9-]+\/?$/);
  const randomId = new URL(page.url()).pathname.replace(/^\/lied\//, '').replace(/\/$/, '');
  expect(allSongIds()).toContain(randomId);
  await expect(visibleSongTitle(page)).toHaveText(songById(randomId).title);
});

test('home: a search followed by navigation and back keeps the index usable', async ({ page }) => {
  await gotoHome(page);
  await page.getByTestId('search-input').fill('suesser glocken');
  await expectSongIds(page, ['suesser-die-glocken-nie-klingen']);
  await page.getByTestId('song-row-suesser-die-glocken-nie-klingen').click();
  await expect(page.getByTestId('song-screen')).toBeVisible();
  await expect(visibleSongTitle(page)).toHaveText('Süßer die Glocken nie klingen');

  await page.getByTestId('back-button').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('home-screen')).toBeVisible();
  // Home stays in the stack: the query state is still there after browser-back.
  await expect(page.getByTestId('search-input')).toHaveValue('suesser glocken');
  await expectSongIds(page, ['suesser-die-glocken-nie-klingen']);
  await expectNoHorizontalOverflow(page, 'home after back');
  await expectPageContains(page, '1 von 20 Liedern');
});
