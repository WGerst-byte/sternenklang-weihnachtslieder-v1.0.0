import { colors } from '../../src/theme/tokens';
import {
  allSongIds,
  categoryLabels,
  FILTER_ORDER,
  songById,
  songIdsForCategory,
  songs,
} from './helpers/content';
import {
  activeElementId,
  escapeRegExp,
  expectDisabled,
  expectSongIds,
  expectToggleState,
  focusedElementHasVisibleIndicator,
  gotoHome,
  gotoSong,
  measureInteractiveControls,
  readPrefs,
  reloadPage,
  visibleSongTitle,
} from './helpers/app';
import { auditTextContrast, findUnnamedControls } from './helpers/audit';
import { expect, resetPrefs, test } from './helpers/fixtures';

test.beforeEach(async ({ context }) => {
  await resetPrefs(context);
});

const normalize = (value: string): string => value.replace(/\s+/g, ' ').trim();

/** WCAG relative luminance / contrast for #rrggbb design tokens. */
function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
  const linear = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground: string, background: string): number {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

test('a11y home: roles, accessible names, selected states, live regions and headings', async ({
  page,
}) => {
  await gotoHome(page);

  // No visible interactive control may lack an accessible name.
  expect(await findUnnamedControls(page), 'interactive controls without accessible names').toEqual(
    [],
  );

  // Search field.
  const input = page.getByTestId('search-input');
  await expect(input).toHaveAccessibleName('Weihnachtslieder durchsuchen');
  expect(await input.evaluate((element) => element.tagName)).toBe('INPUT');

  // Filter chips: role=button, selected state exposed, names from the visible labels.
  for (const id of FILTER_ORDER) {
    const chip = page.getByTestId(`filter-${id}`);
    await expect(chip).toHaveAttribute('role', 'button');
    await expect(chip).toBeVisible();
    await expectToggleState(chip, id === 'all');
    if (id !== 'favorites') {
      const expected =
        id === 'all' ? 'Alle' : categoryLabels[id as keyof typeof categoryLabels];
      await expect(chip).toHaveAccessibleName(new RegExp(`^${escapeRegExp(expected)}(?:,|$)`));
    }
  }
  await expect(page.getByTestId('filter-favorites')).toHaveAccessibleName('Favoriten');

  // Random button.
  const random = page.getByTestId('random-song-button');
  await expect(random).toHaveAttribute('role', 'button');
  await expect(random).toHaveAccessibleName('Zufallslied');

  // Song rows are links; hearts are sibling buttons with names that include title + action.
  for (const song of songs) {
    const row = page.getByTestId(`song-row-${song.id}`);
    await expect(row).toHaveAttribute('role', 'link');
    const rowName = (await row.getAttribute('aria-label')) ?? '';
    expect(rowName, `accessible name of row ${song.id}`).toContain(song.title);
    expect(rowName, `row ${song.id} stanza info`).toContain(
      `${song.stanzas.length} ${song.stanzas.length === 1 ? 'Strophe' : 'Strophen'}`,
    );
    expect(rowName, `row ${song.id} primary category`).toContain(
      categoryLabels[song.categories[0] as keyof typeof categoryLabels],
    );

    const heart = page.getByTestId(`favorite-${song.id}`);
    await expect(heart).toHaveAttribute('role', 'button');
    await expect(heart).toHaveAccessibleName(
      new RegExp(`Favoriten.*${escapeRegExp(song.title)}`),
    );
    await expectToggleState(heart, false);
  }

  // Headings: hero headline and the dynamic section title are real headings.
  const headings = (await page.getByRole('heading').allInnerTexts()).map(normalize);
  expect(headings).toEqual(
    expect.arrayContaining(['Lieder für stille Abende.', 'Alle Lieder']),
  );

  // Result count is a polite live region; empty states and the favourite count announce too.
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: '20 Lieder' }).first(),
  ).toBeVisible();

  await input.fill('krippe');
  await expectSongIds(page, ['ihr-kinderlein-kommet', 'der-kleine-trommler']);
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: '2 von 20 Liedern' }).first(),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Suchergebnisse' })).toBeVisible();
  await expect(page.getByTestId('search-clear')).toHaveAccessibleName('Suche leeren');

  await input.fill('quarkstrudel');
  await expectSongIds(page, []);
  await expect(page.getByTestId('empty-state')).toHaveAttribute('aria-live', 'polite');
  const emptyAction = page.getByTestId('empty-action');
  await expect(emptyAction).toHaveAttribute('role', 'button');
  await expect(emptyAction).toHaveAccessibleName('Suche zurücksetzen');
  // With zero results the random action is removed (not just visually hidden).
  await expect(page.getByTestId('random-song-button')).toHaveCount(0);
  expect(await findUnnamedControls(page), 'empty state controls without names').toEqual([]);
});

test('a11y home: every control is reachable in a logical Tab order with a visible focus ring and no trap', async ({
  page,
}) => {
  await gotoHome(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

  const expectedOrder = [
    'search-input',
    ...FILTER_ORDER.map((id) => `filter-${id}`),
    'random-song-button',
  ];
  for (const song of songs) {
    expectedOrder.push(`song-row-${song.id}`, `favorite-${song.id}`);
  }

  const stops: string[] = [];
  const missingFocusRing: string[] = [];
  for (let index = 0; index < expectedOrder.length; index += 1) {
    await page.keyboard.press('Tab');
    const id = await activeElementId(page);
    stops.push(id);
    const focus = await focusedElementHasVisibleIndicator(page);
    if (!focus.indicator) {
      missingFocusRing.push(`${id} (outline ${focus.outlineStyle} ${focus.outlineWidth})`);
    }
  }

  expect(stops, 'complete Tab order through search, chips, random and all 20 rows + hearts').toEqual(
    expectedOrder,
  );
  expect(missingFocusRing, 'every focused control must show a visible focus indicator').toEqual([]);

  // Tabbing past the last heart must not trap focus. In a real browser focus may
  // briefly leave the document (activeElement = BODY / browser chrome) before it
  // wraps to the first control; a keyboard trap would keep it on the last heart.
  let wrappedTo = '';
  let tabbedOut = false;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await page.keyboard.press('Tab');
    const next = await activeElementId(page);
    if (next === '') {
      tabbedOut = true;
      continue;
    }
    tabbedOut = true;
    wrappedTo = next;
    break;
  }
  expect(tabbedOut, 'Tab must move focus away from the last heart').toBe(true);
  // Depending on the browser, focus wraps to the search field or to the first
  // filter chip; either way keyboard users are back inside the app's controls.
  expect(
    ['search-input', 'filter-all'],
    'focus should wrap from the last heart to the first controls',
  ).toContain(wrappedTo);

  // Shift+Tab moves backwards through the controls (no trap in reverse either).
  await page.getByTestId('filter-besinnlich').focus();
  await page.keyboard.press('Shift+Tab');
  await expect.poll(() => activeElementId(page)).toBe('filter-klassiker');
});

test('a11y home: keyboard typing, Enter and Space operate search, chips, hearts and song links', async ({
  page,
}) => {
  await gotoHome(page);
  const input = page.getByTestId('search-input');
  await input.focus();
  await page.keyboard.type('krippe');
  await expectSongIds(page, ['ihr-kinderlein-kommet', 'der-kleine-trommler']);
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('');
  await expectSongIds(page, allSongIds());

  // Enter activates a filter chip.
  await page.getByTestId('filter-kinder').focus();
  await page.keyboard.press('Enter');
  await expectSongIds(page, songIdsForCategory('kinder'));
  await expectToggleState(page.getByTestId('filter-kinder'), true);

  // Space toggles a heart.
  const heart = page.getByTestId('favorite-ihr-kinderlein-kommet');
  await heart.focus();
  await page.keyboard.press('Space');
  await expectToggleState(heart, true);
  await expect.poll(async () => (await readPrefs(page))?.favoriteIds).toContain(
    'ihr-kinderlein-kommet',
  );

  // Enter follows a song link.
  const row = page.getByTestId('song-row-ihr-kinderlein-kommet');
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/lied\/ihr-kinderlein-kommet\/?$/);
  await expect(visibleSongTitle(page)).toHaveText('Ihr Kinderlein, kommet');
});

test('a11y song: heading, labelled controls, toggle/disabled state, live regions and no unnamed controls', async ({
  page,
}) => {
  const song = songById('macht-hoch-die-tuer');
  await gotoSong(page, song.id);

  expect(await findUnnamedControls(page), 'song controls without accessible names').toEqual([]);

  // The song title is the (single, visible) heading of the reading page.
  const headings = page.getByRole('heading');
  await expect(headings).toHaveCount(1);
  await expect(headings).toHaveText(song.title);
  await expect(page.getByTestId('song-title')).toHaveAttribute('role', 'heading');

  // Position is announced in words, not only as "LIED 09 / 20".
  await expect(page.locator('[aria-label="Lied 9 von 20"]')).toBeVisible({ timeout: 5_000 });

  // Top bar controls.
  await expect(page.getByTestId('back-button')).toHaveAttribute('role', 'button');
  await expect(page.getByTestId('back-button')).toHaveAccessibleName('Zurück');
  const favorite = page.getByTestId('favorite-button');
  await expect(favorite).toHaveAttribute('role', 'button');
  await expect(favorite).toHaveAccessibleName('Zu Favoriten hinzufügen');
  await expectToggleState(favorite, false);
  await favorite.click();
  await expect(favorite).toHaveAccessibleName('Aus Favoriten entfernen');
  await expectToggleState(favorite, true);

  // Toolbar: named buttons, a polite size label and disabled bounds exposed to AT.
  await expect(page.getByTestId('font-size-label')).toHaveAccessibleName('Schriftgröße: Mittel');
  await expect(page.getByTestId('font-size-label')).toHaveAttribute('aria-live', 'polite');
  await expect(page.getByTestId('font-decrease')).toHaveAccessibleName('Schrift kleiner');
  await expect(page.getByTestId('font-increase')).toHaveAccessibleName('Schrift größer');
  await expect(page.getByTestId('copy-song')).toHaveAccessibleName('Liedtext kopieren');
  await expect(page.getByTestId('share-song')).toHaveAccessibleName('Lied teilen');
  await expect(page.getByTestId('copy-song')).toHaveAttribute('role', 'button');
  await expect(page.getByTestId('share-song')).toHaveAttribute('role', 'button');

  await expectDisabled(page.getByTestId('font-decrease'), false);
  await expectDisabled(page.getByTestId('font-increase'), false);
  await page.getByTestId('font-increase').click();
  await page.getByTestId('font-increase').click();
  await expect(page.getByTestId('font-size-label')).toHaveText('XL');
  await expect(page.getByTestId('font-size-label')).toHaveAccessibleName('Schriftgröße: XL');
  await expectDisabled(page.getByTestId('font-increase'), true);
  expect(
    await page.getByTestId('font-increase').getAttribute('aria-disabled'),
    'disabled increase must expose aria-disabled',
  ).toBe('true');
  expect(
    await page.getByTestId('font-increase').getAttribute('tabindex'),
    'disabled increase must leave the Tab order',
  ).toBe('-1');

  // Onward navigation links and their accessible names.
  const prev = page.getByTestId('prev-song');
  const next = page.getByTestId('next-song');
  await expect(prev).toHaveAttribute('role', 'link');
  await expect(prev).toHaveAccessibleName('Vorheriges Lied: Vom Himmel hoch, da komm ich her');
  await expect(next).toHaveAccessibleName('Nächstes Lied: Tochter Zion, freue dich');
  await expect(page.getByTestId('back-to-library')).toHaveAccessibleName('Zurück zur Übersicht');
  await expect(page.getByTestId('back-to-library')).toHaveAttribute('role', 'link');

  // Lyrics are a labelled region; every stanza text block is present.
  await expect(page.getByTestId('song-lyrics')).toHaveAttribute(
    'aria-label',
    `Liedtext: ${song.title}`,
  );
  await expect(page.locator('[data-testid^="stanza-"][data-testid$="-lines"]')).toHaveCount(
    song.stanzas.length,
  );

  expect(await findUnnamedControls(page), 'after XL + favourite change').toEqual([]);
});

test('a11y: every interactive control meets the 44×44 px touch target on the mobile layout', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'touch-target measurement uses the mobile project');

  const failures: string[] = [];
  const measure = (controls: Awaited<ReturnType<typeof measureInteractiveControls>>, screen: string) => {
    for (const control of controls) {
      if (control.testId === 'search-input') continue; // checked separately: input inside its 54px field
      if (control.width < 43.5 || control.height < 43.5) {
        failures.push(
          `${screen}: ${control.testId || control.name || control.tag} (${control.role}) = ${control.width}×${control.height}`,
        );
      }
    }
  };

  // Home controls (buttons, links and inputs; empty-state action is checked below).
  await gotoHome(page);
  const homeControls = await measureInteractiveControls(page);
  expect(homeControls.length, 'home interactive controls measured').toBeGreaterThanOrEqual(49);
  measure(homeControls, 'home');

  // The search input's clickable pill must be at least 44px tall (it is 54–58px by design).
  const searchHitHeight = await page.getByTestId('search-input').evaluate((input) => {
    let node: HTMLElement | null = input.parentElement;
    for (let depth = 0; depth < 5 && node; depth += 1) {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      if (rect.height >= 44 && style.backgroundColor !== 'rgba(0, 0, 0, 0)') {
        return rect.height;
      }
      node = node.parentElement;
    }
    return 0;
  });
  expect(searchHitHeight, 'search pill height').toBeGreaterThanOrEqual(44);

  // Search clear + empty-state action.
  await page.getByTestId('search-input').fill('krippe');
  await expectSongIds(page, ['ihr-kinderlein-kommet', 'der-kleine-trommler']);
  measure(await measureInteractiveControls(page), 'home (search active)');
  await page.getByTestId('search-input').fill('quarkstrudel');
  await expectSongIds(page, []);
  measure(await measureInteractiveControls(page), 'home (empty state)');

  // Favourites empty-state action.
  await reloadPage(page);
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await page.getByTestId('filter-favorites').click();
  await expect(page.getByTestId('empty-state')).toContainText('Noch keine Favoriten');
  measure(await measureInteractiveControls(page), 'home (favourites empty)');

  // Detail controls: top bar, toolbar, both neighbour cards and back-to-library.
  await gotoSong(page, 'vom-himmel-hoch'); // has both previous and next cards
  const songControls = await measureInteractiveControls(page);
  expect(songControls.length, 'song interactive controls measured').toBeGreaterThanOrEqual(9);
  measure(songControls, 'song');

  // First/last song boundaries (only one neighbour card) must still be comfortably tappable.
  await gotoSong(page, 'stille-nacht');
  measure(await measureInteractiveControls(page), 'song (first)');
  await gotoSong(page, 'der-kleine-trommler');
  measure(await measureInteractiveControls(page), 'song (last)');

  expect(failures, 'all touch targets must be at least 44×44 CSS pixels').toEqual([]);
});

test('a11y: main text/control colour pairs meet WCAG AA and the rendered DOM matches them', async ({
  page,
}) => {
  // The final step visits the 404 page, which legitimately logs a 404 resource line.
  test.info().annotations.push({ type: 'allow-404' });
  // 1) Design-token pairs used for text and controls (normal-size text threshold 4.5:1).
  const tokenPairs: [string, string, string][] = [
    ['ink on cream', colors.ink, colors.cream],
    ['ink on paper', colors.ink, colors.paper],
    ['ink on paperWarm', colors.ink, colors.paperWarm],
    ['inkSoft on cream', colors.inkSoft, colors.cream],
    ['inkSoft on paper', colors.inkSoft, colors.paper],
    ['inkSoft on paperWarm', colors.inkSoft, colors.paperWarm],
    ['goldText on cream', colors.goldText, colors.cream],
    ['goldText on paper', colors.goldText, colors.paper],
    ['goldText on paperWarm', colors.goldText, colors.paperWarm],
    ['cream on pine', colors.cream, colors.pine],
    ['cream on berry', colors.cream, colors.berry],
    ['cream on ink', colors.cream, colors.ink],
    ['cream on night', colors.cream, colors.night],
    ['ink on gold', colors.ink, colors.gold],
    ['pine on gold', colors.pine, colors.gold],
    ['sage on night', colors.sage, colors.night],
    ['sage on pine', colors.sage, colors.pine],
    ['sage on pineRaised', colors.sage, colors.pineRaised],
    ['mist on pineRaised', colors.mist, colors.pineRaised],
    ['gold on pineRaised', colors.gold, colors.pineRaised],
    ['goldSoft on pineRaised', colors.goldSoft, colors.pineRaised],
  ];
  const failingPairs = tokenPairs
    .map(([label, foreground, background]) => ({
      label,
      ratio: Number(contrastRatio(foreground, background).toFixed(2)),
    }))
    .filter(({ ratio }) => ratio < 4.5);
  expect(failingPairs, 'token pairs below 4.5:1').toEqual([]);

  // 2) Rendered DOM: audit every text element on a solid, resolvable background.
  await gotoHome(page);
  const homeAudit = await auditTextContrast(page);
  expect(homeAudit.checked, 'home text elements audited').toBeGreaterThanOrEqual(20);
  expect(homeAudit.failures, 'home contrast failures').toEqual([]);

  await page.getByTestId('search-input').fill('krippe');
  await expectSongIds(page, ['ihr-kinderlein-kommet', 'der-kleine-trommler']);
  const searchAudit = await auditTextContrast(page);
  expect(searchAudit.checked).toBeGreaterThanOrEqual(8);
  expect(searchAudit.failures, 'search-results contrast failures').toEqual([]);

  await page.getByTestId('search-clear').click();
  await page.getByTestId('favorite-stille-nacht').click();
  await page.getByTestId('favorite-o-tannenbaum').click();
  await page.getByTestId('filter-favorites').click();
  await expectSongIds(page, ['stille-nacht', 'o-tannenbaum']);
  const favoritesAudit = await auditTextContrast(page);
  expect(favoritesAudit.failures, 'favorites contrast failures').toEqual([]);

  await gotoSong(page, 'stille-nacht');
  const songAudit = await auditTextContrast(page);
  expect(songAudit.checked, 'song text elements audited').toBeGreaterThanOrEqual(20);
  expect(songAudit.failures, 'song contrast failures').toEqual([]);

  // XL reading size (and the large display sizes) still pass.
  await page.getByTestId('font-increase').click();
  await page.getByTestId('font-increase').click();
  const xlAudit = await auditTextContrast(page);
  expect(xlAudit.failures, 'XL reading contrast failures').toEqual([]);

  // 404 page text over the solid cream button and its dark background.
  await page.goto('/gibt-es-diese-seite-nicht', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('not-found-screen')).toBeVisible({ timeout: 15_000 });
  const notFoundAudit = await auditTextContrast(page);
  expect(notFoundAudit.failures, '404 contrast failures').toEqual([]);
});
