import type { Page } from '@playwright/test';

import {
  EXPECTED_CATEGORY_COUNTS,
  expectedShareText,
  expectedSongTitle,
  songById,
  songs,
} from './helpers/content';
import {
  activeElementId,
  expectDisabled,
  expectNoHorizontalOverflow,
  expectPageContains,
  expectSongContentRendered,
  expectToggleState,
  focusedElementHasVisibleIndicator,
  gotoSong,
  gotoHome,
  readPrefs,
  readToggleState,
  reloadPage,
  visibleTestId,
  visibleSongTitle,
} from './helpers/app';
import { expect, resetPrefs, test } from './helpers/fixtures';

test.beforeEach(async ({ context }) => {
  await resetPrefs(context);
});

const lyricStyle = (page: Page): Promise<{ fontSize: number; lineHeight: number; fontFamily: string }> =>
  visibleTestId(page, 'stanza-1-lines').evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      fontSize: parseFloat(style.fontSize),
      lineHeight: parseFloat(style.lineHeight),
      fontFamily: style.fontFamily,
    };
  });

// Windows (and the Clipboard API spec) normalises line endings to CRLF in the
// OS clipboard. The app writes LF; compare against LF after normalising.
const clipboardText = async (page: Page): Promise<string> =>
  (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');

const waitForToastGone = async (page: Page): Promise<void> => {
  await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 6_000 });
};

test('song: deep link renders the complete song, credits, closing and onward navigation', async ({
  page,
}) => {
  const song = songById('stille-nacht');
  await gotoSong(page, song.id);

  await expect(page).toHaveTitle(expectedSongTitle(song));
  await expect(page.getByTestId('song-screen')).toBeVisible();
  await expectSongContentRendered(page, song);
  await expectPageContains(page, 'LIED 01 / 20');
  await expect(page.getByTestId('song-lyrics')).toHaveAttribute(
    'aria-label',
    `Liedtext: ${song.title}`,
  );

  // Category eyebrow uses every category of the song.
  const heroText = (await page.getByTestId('song-hero').innerText()).toUpperCase();
  for (const category of song.categories) {
    expect(heroText).toContain(
      (
        {
          klassiker: 'KLASSIKER',
          besinnlich: 'BESINNLICH',
          froehlich: 'FRÖHLICH',
          kirchlich: 'KIRCHLICH',
          kinder: 'FÜR KINDER',
        } as const
      )[category],
    );
  }

  // Controls, labels and initial states.
  await expect(page.getByTestId('back-button')).toHaveAccessibleName('Zurück');
  await expect(page.getByTestId('back-button')).toHaveAttribute('role', 'button');
  await expect(page.getByTestId('favorite-button')).toHaveAccessibleName(
    'Zu Favoriten hinzufügen',
  );
  await expectToggleState(page.getByTestId('favorite-button'), false);
  await expect(page.getByTestId('font-size-label')).toHaveText('Mittel');
  await expect(page.getByTestId('font-size-label')).toHaveAttribute('aria-live', 'polite');
  await expect(page.getByTestId('font-decrease')).toHaveAccessibleName('Schrift kleiner');
  await expect(page.getByTestId('font-increase')).toHaveAccessibleName('Schrift größer');
  await expect(page.getByTestId('copy-song')).toHaveAccessibleName('Liedtext kopieren');
  await expect(page.getByTestId('share-song')).toHaveAccessibleName('Lied teilen');

  // Reading typography: Lora at the default "Mittel" size (19 / 32).
  const style = await lyricStyle(page);
  expect(style.fontFamily).toContain('Lora');
  expect(style.fontSize).toBe(19);
  expect(style.lineHeight).toBe(32);

  // First song: no previous card, next card names song 2.
  await expect(page.getByTestId('prev-song')).toHaveCount(0);
  const next = page.getByTestId('next-song');
  await expect(next).toHaveAccessibleName('Nächstes Lied: O du fröhliche');
  await expect(next).toHaveAttribute('role', 'link');
  await expect(page.getByText('WEITER IM LIEDERBUCH', { exact: true })).toBeVisible();
  await expect(page.getByTestId('back-to-library')).toHaveAccessibleName('Zurück zur Übersicht');

  // The quiet closing + back-to-library link at the end of the page.
  const backToLibrary = page.getByTestId('back-to-library');
  await backToLibrary.scrollIntoViewIfNeeded();
  await expect(backToLibrary).toBeVisible();
  await expect(page.getByText('Frohe Weihnachten', { exact: true })).toBeVisible();

  await expectNoHorizontalOverflow(page, 'song detail deep link');
});

test('song: previous/next cards cover first/last boundaries and navigate between songs', async ({
  page,
}) => {
  const next = () => visibleTestId(page, 'next-song');
  const prev = () => visibleTestId(page, 'prev-song');

  // First song: only "next" exists.
  await gotoSong(page, 'stille-nacht');
  await expect(page.locator('[data-testid="prev-song"]:visible')).toHaveCount(0);
  await expect(next()).toHaveAccessibleName('Nächstes Lied: O du fröhliche');

  await next().scrollIntoViewIfNeeded();
  await next().click();
  await expect(page).toHaveURL(/\/lied\/o-du-froehliche\/?$/);
  await expect(visibleSongTitle(page)).toHaveText('O du fröhliche');
  await expectPageContains(page, 'LIED 02 / 20');
  await expect(prev()).toHaveAccessibleName(
    'Vorheriges Lied: Stille Nacht, heilige Nacht',
  );

  // Continue forward.
  await next().scrollIntoViewIfNeeded();
  await next().click();
  await expect(page).toHaveURL(/\/lied\/o-tannenbaum\/?$/);
  await expect(visibleSongTitle(page)).toHaveText('O Tannenbaum');
  await expectPageContains(page, 'LIED 03 / 20');

  // Last song: only "previous" exists.
  await gotoSong(page, 'der-kleine-trommler');
  await expect(page.locator('[data-testid="next-song"]:visible')).toHaveCount(0);
  await expect(prev()).toHaveAccessibleName(
    "Vorheriges Lied: Herbei, o ihr Gläub'gen",
  );
  await prev().scrollIntoViewIfNeeded();
  await prev().click();
  await expect(page).toHaveURL(/\/lied\/herbei-o-ihr-glaeubgen\/?$/);
  await expect(visibleSongTitle(page)).toHaveText("Herbei, o ihr Gläub'gen");
  await expectPageContains(page, 'LIED 19 / 20');

  // A mid-book song offers both neighbours, with the original content.
  await gotoSong(page, 'vom-himmel-hoch');
  await expect(prev()).toHaveAccessibleName(
    'Vorheriges Lied: Es ist ein Ros entsprungen',
  );
  await expect(next()).toHaveAccessibleName(
    'Nächstes Lied: Macht hoch die Tür',
  );
  await prev().scrollIntoViewIfNeeded();
  await prev().click();
  await expect(page).toHaveURL(/\/lied\/es-ist-ein-ros-entsprungen\/?$/);
  await expect(visibleSongTitle(page)).toHaveText('Es ist ein Ros entsprungen');
});

test('song: navigating to the next song resets the reading scroll to the top', async ({ page }) => {
  await gotoSong(page, 'stille-nacht');
  const scroll = page.locator('[data-testid="song-scroll"]:visible').last();
  await page.getByTestId('next-song').scrollIntoViewIfNeeded();
  const scrolledTop = await scroll.evaluate((element) => element.scrollTop);
  expect(scrolledTop, 'the song page should have scrolled down to the navigation').toBeGreaterThan(
    200,
  );

  await page.getByTestId('next-song').click();
  await expect(visibleSongTitle(page)).toHaveText('O du fröhliche');
  await expect
    .poll(
      async () =>
        page
          .locator('[data-testid="song-scroll"]:visible')
          .last()
          .evaluate((element) => element.scrollTop),
      { message: 'scroll position after navigating to the next song' },
    )
    .toBe(0);
});

test('song: back from a home visit returns to the index; back from a deep link falls back to it', async ({
  page,
}) => {
  // Home -> song -> back button: the index is the previous history entry.
  await gotoHome(page);
  await page.getByTestId('song-row-ihr-kinderlein-kommet').scrollIntoViewIfNeeded();
  await page.getByTestId('song-row-ihr-kinderlein-kommet').click();
  await expect(visibleSongTitle(page)).toHaveText('Ihr Kinderlein, kommet');
  await expect(page).toHaveURL(/\/lied\/ihr-kinderlein-kommet\/?$/);
  await page.getByTestId('back-button').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('home-screen')).toBeVisible();

  // A fresh deep-link load has no in-app history: back replaces the route with "/".
  await gotoSong(page, 'tochter-zion');
  await expect(visibleSongTitle(page)).toHaveText('Tochter Zion, freue dich');
  await page.getByTestId('back-button').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await expect(page.locator('[data-testid="song-screen"]:visible')).toHaveCount(0);
});

test('song: favorite heart syncs between home and detail, persists, and exposes its state', async ({
  page,
}) => {
  await gotoHome(page);

  // Favorite from the home row first.
  await page.getByTestId('favorite-o-tannenbaum').scrollIntoViewIfNeeded();
  await page.getByTestId('favorite-o-tannenbaum').click();
  await expectToggleState(page.getByTestId('favorite-o-tannenbaum'), true);

  await page.getByTestId('song-row-o-tannenbaum').click();
  await expect(visibleSongTitle(page)).toHaveText('O Tannenbaum');

  const favorite = page.getByTestId('favorite-button');
  await expect(favorite).toHaveAttribute('role', 'button');
  await expect(favorite).toHaveAccessibleName('Aus Favoriten entfernen');
  await expectToggleState(favorite, true);
  expect((await readToggleState(favorite))?.attribute).toBe('aria-pressed');

  // Remove on the detail page, then reload: the removal stuck.
  await favorite.click();
  await expect(favorite).toHaveAccessibleName('Zu Favoriten hinzufügen');
  await expectToggleState(favorite, false);
  await expect.poll(async () => (await readPrefs(page))?.favoriteIds).toEqual([]);
  await reloadPage(page);
  await expect(visibleSongTitle(page)).toHaveText('O Tannenbaum');
  await expect(page.getByTestId('favorite-button')).toHaveAccessibleName('Zu Favoriten hinzufügen');
  await expectToggleState(page.getByTestId('favorite-button'), false);

  // Add on the detail page and reload: the favorite persists.
  await page.getByTestId('favorite-button').click();
  await expect(page.getByTestId('favorite-button')).toHaveAccessibleName('Aus Favoriten entfernen');
  await expectToggleState(page.getByTestId('favorite-button'), true);
  await expect.poll(async () => (await readPrefs(page))?.favoriteIds).toEqual(['o-tannenbaum']);
  await reloadPage(page);
  await expect(visibleSongTitle(page)).toHaveText('O Tannenbaum');
  await expect(page.getByTestId('favorite-button')).toHaveAccessibleName('Aus Favoriten entfernen');
  await expectToggleState(page.getByTestId('favorite-button'), true);

  // Back home: the row heart is selected and the favorites filter lists the song.
  await page.getByTestId('back-button').click();
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await expectToggleState(page.getByTestId('favorite-o-tannenbaum'), true);
  await page.getByTestId('filter-favorites').click();
  await expect(page.getByTestId('song-row-o-tannenbaum')).toBeVisible();
  await expect(page.locator('[data-testid^="song-row-"]:visible')).toHaveCount(1);
});

test('song: text-size stepper covers Klein/Mittel/Groß/XL, disabled bounds, computed font size and persistence', async ({
  page,
}) => {
  await gotoSong(page, 'stille-nacht');
  // `visibleTestId` returns a lazy locator, so the same variables keep pointing
  // at the top song screen even after a client-side navigation to song 2.
  const label = visibleTestId(page, 'font-size-label');
  const decrease = visibleTestId(page, 'font-decrease');
  const increase = visibleTestId(page, 'font-increase');
  const lines = visibleTestId(page, 'stanza-1-lines');

  // Default: Mittel (19 / 32); both directions available.
  await expect(label).toHaveText('Mittel');
  await expect(label).toHaveAccessibleName('Schriftgröße: Mittel');
  expect(await lyricStyle(page)).toMatchObject({ fontSize: 19, lineHeight: 32 });
  await expectDisabled(decrease, false);
  await expectDisabled(increase, false);

  // Increase: Groß (22 / 37).
  await increase.click();
  await expect(label).toHaveText('Groß');
  expect(await lyricStyle(page)).toMatchObject({ fontSize: 22, lineHeight: 37 });
  expect(await lines.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBe(22);

  // Increase: XL (25 / 42).
  await increase.click();
  await expect(label).toHaveText('XL');
  expect(await lyricStyle(page)).toMatchObject({ fontSize: 25, lineHeight: 42 });
  await expectDisabled(increase, true);
  await expectDisabled(decrease, false);

  // At XL, the increase boundary is truly inert.
  await increase.click({ force: true });
  await page.waitForTimeout(200);
  await expect(label).toHaveText('XL');
  expect(await lyricStyle(page)).toMatchObject({ fontSize: 25, lineHeight: 42 });

  // Decrease through all steps down to Klein (17 / 29).
  await decrease.click();
  await expect(label).toHaveText('Groß');
  expect(await lyricStyle(page)).toMatchObject({ fontSize: 22, lineHeight: 37 });

  await decrease.click();
  await expect(label).toHaveText('Mittel');
  expect(await lyricStyle(page)).toMatchObject({ fontSize: 19, lineHeight: 32 });

  await decrease.click();
  await expect(label).toHaveText('Klein');
  expect(await lyricStyle(page)).toMatchObject({ fontSize: 17, lineHeight: 29 });
  await expectDisabled(decrease, true);
  await expectDisabled(increase, false);

  // At Klein, the decrease boundary is truly inert.
  await decrease.click({ force: true });
  await page.waitForTimeout(200);
  await expect(label).toHaveText('Klein');
  expect(await lyricStyle(page)).toMatchObject({ fontSize: 17, lineHeight: 29 });

  // Choose Groß and reload: the reading size is persisted and applied on another song.
  await increase.click();
  await expect(label).toHaveText('Mittel');
  await increase.click();
  await expect(label).toHaveText('Groß');
  await expect.poll(async () => (await readPrefs(page))?.lyricSize).toBe(2);

  await reloadPage(page);
  await expect(visibleSongTitle(page)).toHaveText('Stille Nacht, heilige Nacht');
  await expect(label).toHaveText('Groß');
  await expect(label).toHaveAccessibleName('Schriftgröße: Groß');
  expect(await lyricStyle(page)).toMatchObject({ fontSize: 22, lineHeight: 37 });

  const next = visibleTestId(page, 'next-song');
  await next.scrollIntoViewIfNeeded();
  await next.click();
  await expect(visibleSongTitle(page)).toHaveText('O du fröhliche');
  await expect(label).toHaveText('Groß');
  expect(await lyricStyle(page)).toMatchObject({ fontSize: 22, lineHeight: 37 });
});

test.describe('clipboard and Web Share', () => {
  type ShareCall = { title?: string; text?: string };
  type ShareMode = 'resolve' | 'abort' | 'deny';
  type ShareStub = { calls: ShareCall[]; mode: ShareMode };

  test.beforeEach(async ({ context, baseURL }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
      origin: baseURL ?? 'http://127.0.0.1:4173',
    });
  });

  const installShareStub = async (page: Page, initialMode: ShareMode): Promise<void> => {
    await page.addInitScript((mode) => {
      const host = window as unknown as { __shareStub: ShareStub };
      host.__shareStub = { calls: [], mode };
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        writable: true,
        value: async (data: ShareCall) => {
          host.__shareStub.calls.push({ title: data.title, text: data.text });
          if (host.__shareStub.mode === 'abort') {
            throw new DOMException('Share canceled', 'AbortError');
          }
          if (host.__shareStub.mode === 'deny') {
            throw new DOMException('Not allowed', 'NotAllowedError');
          }
        },
      });
    }, initialMode);
  };

  const readShareStub = (page: Page): Promise<ShareStub> =>
    page.evaluate(
      () => (window as unknown as { __shareStub: ShareStub }).__shareStub,
    );

  const setShareMode = async (page: Page, mode: ShareMode): Promise<void> => {
    await page.evaluate(
      (nextMode) => {
        (window as unknown as { __shareStub: ShareStub }).__shareStub.mode = nextMode;
      },
      mode,
    );
  };

  const setClipboardSentinel = async (page: Page): Promise<void> => {
    await page.evaluate(() => navigator.clipboard.writeText('__qa_clipboard_sentinel__'));
    await expect.poll(() => clipboardText(page)).toBe('__qa_clipboard_sentinel__');
  };

  test('copy writes the complete formatted text and announces/auto-dismisses the toast', async ({
    page,
  }) => {
    const song = songById('o-tannenbaum');
    await gotoSong(page, song.id);
    await setClipboardSentinel(page);

    await page.getByTestId('copy-song').click();
    const toast = page.getByTestId('toast');
    await expect(toast).toBeVisible();
    await expect(toast).toContainText('Text kopiert');
    await expect(toast).toHaveAttribute('role', 'alert');
    await expect(toast).toHaveAttribute('aria-live', 'polite');

    await expect.poll(() => clipboardText(page), { message: 'clipboard contents' }).toBe(
      expectedShareText(song),
    );
    const copied = await clipboardText(page);
    expect(copied).toContain(song.title);
    expect(copied).toContain(song.credits[0].label);
    expect(copied).toContain(song.stanzas[0].lines[0]);
    expect(copied).toContain(song.stanzas[song.stanzas.length - 1].lines[0]);
    expect(copied).toContain('— aus „Sternenklang“');

    // Auto-dismisses after roughly 2.2 s without any alert dialog.
    await waitForToastGone(page);
  });

  test('share uses navigator.share for success/cancel and falls back to the clipboard on denial', async ({
    page,
  }) => {
    const song = songById('es-ist-ein-ros-entsprungen');
    await installShareStub(page, 'resolve');
    await gotoSong(page, song.id);
    await setClipboardSentinel(page);

    const share = page.getByTestId('share-song');
    const expectedText = expectedShareText(song);

    // Success: one call with title + complete text, clipboard untouched, no error toast.
    await share.click();
    await expect.poll(async () => (await readShareStub(page)).calls.length).toBe(1);
    expect((await readShareStub(page)).calls[0]).toEqual({
      title: `${song.title} – Sternenklang`,
      text: expectedText,
    });
    await expect(page.getByTestId('toast')).toHaveCount(0);
    expect(await clipboardText(page)).toBe('__qa_clipboard_sentinel__');

    // User cancels the share sheet: stay quiet, no clipboard fallback.
    await setShareMode(page, 'abort');
    await share.click();
    await expect.poll(async () => (await readShareStub(page)).calls.length).toBe(2);
    await page.waitForTimeout(300);
    await expect(page.getByTestId('toast')).toHaveCount(0);
    expect(await clipboardText(page)).toBe('__qa_clipboard_sentinel__');

    // Permission/policy error: fall back to copying and confirm with the toast.
    await setShareMode(page, 'deny');
    await share.click();
    await expect.poll(async () => (await readShareStub(page)).calls.length).toBe(3);
    await expect(page.getByTestId('toast')).toBeVisible();
    await expect(page.getByTestId('toast')).toContainText('Text kopiert');
    await expect.poll(() => clipboardText(page)).toBe(expectedText);
    await waitForToastGone(page);
  });

  test('share falls back to the clipboard when navigator.share is unavailable', async ({ page }) => {
    const song = songById('kling-gloeckchen');
    await page.addInitScript(() => {
      try {
        Object.defineProperty(navigator, 'share', {
          configurable: true,
          writable: true,
          value: undefined,
        });
      } catch {
        // If it cannot be shadowed, the test below still exercises the copy path on Chromium.
      }
    });
    await gotoSong(page, song.id);
    await setClipboardSentinel(page);

    await page.getByTestId('share-song').click();
    await expect(page.getByTestId('toast')).toBeVisible();
    await expect(page.getByTestId('toast')).toContainText('Text kopiert');
    await expect.poll(() => clipboardText(page)).toBe(expectedShareText(song));
    await waitForToastGone(page);
  });
});

test('song: invalid song URL shows a calm fallback with a way back to the library', async ({
  page,
}) => {
  test.info().annotations.push({ type: 'allow-404' });
  const response = await page.goto('/lied/dieses-lied-gibt-es-nicht', {
    waitUntil: 'domcontentloaded',
  });
  // The static host answers unknown routes with the exported 404 page (HTTP 404).
  expect(response?.status(), 'HTTP status for an unknown song URL').toBe(404);

  // After hydration Expo Router resolves `/lied/<unknown>` to the dynamic song
  // route, which renders the calm song-specific fallback.
  await expect(page.getByTestId('song-not-found')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('not-found-title')).toHaveText('Dieses Lied gibt es nicht.');
  await expect(page.locator('body')).toContainText('Dieses Lied gibt es nicht.');
  await expect(page).toHaveTitle(/Lied nicht gefunden|Sternenklang/);
  await expect(page.getByRole('heading').first()).toBeVisible();
  // No song content is rendered for an unknown id.
  await expect(page.getByTestId('song-title')).toHaveCount(0);
  await expect(page.getByTestId('song-lyrics')).toHaveCount(0);
  // The invalid-id fallback lives in the same winter-night design; it is not the
  // generic 404 page.
  await expect(page.getByTestId('not-found-screen')).toHaveCount(0);

  // The fallback offers one obvious way back to the songbook.
  const back = page.getByTestId('back-to-library');
  await expect(back).toHaveAccessibleName('Zurück zum Liederbuch');
  await back.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('home-screen')).toBeVisible();
});

test('song: the 404 page for a completely unknown route is styled, accessible and recoverable', async ({
  page,
}) => {
  test.info().annotations.push({ type: 'allow-404' });
  const response = await page.goto('/gibt-es-diese-seite-nicht', {
    waitUntil: 'domcontentloaded',
  });
  expect(response?.status()).toBe(404);
  await expect(page.getByTestId('not-found-screen')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('SEITE NICHT GEFUNDEN', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Diese Seite klingt leider nicht.' }),
  ).toBeVisible();
  await expect(page.getByTestId('not-found-home')).toHaveAccessibleName('Zurück zum Liederbuch');
  await page.getByTestId('not-found-home').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await expectNoHorizontalOverflow(page, 'not-found page');
  expect((await readToggleState(page.getByTestId('filter-all')))?.value).toBe(true);
});

test('song: content fixtures and category counts stay consistent with the app data', async () => {
  // Guard the hard-coded literal expectations against accidental content drift.
  expect(songs).toHaveLength(20);
  expect(new Set(songs.map((song) => song.id)).size).toBe(20);
  expect(new Set(songs.map((song) => song.title)).size).toBe(20);
  expect(songs.reduce((total, song) => total + song.stanzas.length, 0)).toBe(57);
  expect(songs.reduce((total, song) => total + song.stanzas.reduce((sum, stanza) => sum + stanza.lines.length, 0), 0)).toBe(339);
  for (const [category, count] of Object.entries(EXPECTED_CATEGORY_COUNTS)) {
    expect(songs.filter((song) => song.categories.includes(category as never))).toHaveLength(count);
  }
  expect(songById('vom-himmel-hoch').stanzas.map((stanza) => stanza.label)).toEqual([
    '1. Strophe',
    '2. Strophe',
    '6. Strophe',
  ]);
  expect(songById('macht-hoch-die-tuer').stanzas.map((stanza) => stanza.label)).toEqual([
    '1. Strophe',
    '4. Strophe',
    '5. Strophe',
  ]);
  expect(songById('es-wird-scho-glei-dumpa').stanzas[0].note).toBe(
    'Original in österreichischer Mundart',
  );
  expect(activeElementId).toBeDefined();
});

test('song: pressing Tab moves through the reading controls without a keyboard trap', async ({
  page,
}) => {
  await gotoSong(page, 'stille-nacht');
  await page.locator('body').click({ position: { x: 2, y: 2 } });

  // The ScrollView (toolbar → lyrics → onward cards) precedes the absolutely
  // positioned top bar in DOM order, so keyboard focus starts in the toolbar and
  // reaches back/favourite last. All controls are reachable; see the a11y report
  // note about this focus order not matching the visual top-bar-first order.
  const expected = [
    'font-decrease',
    'font-increase',
    'copy-song',
    'share-song',
    'next-song',
    'back-to-library',
    'back-button',
    'favorite-button',
  ];
  const seen: string[] = [];
  const missingFocusRing: string[] = [];
  for (let step = 0; step < expected.length; step += 1) {
    await page.keyboard.press('Tab');
    const id = await activeElementId(page);
    seen.push(id);
    const focus = await focusedElementHasVisibleIndicator(page);
    if (!focus.indicator) {
      missingFocusRing.push(`${id} (outline ${focus.outlineStyle} ${focus.outlineWidth})`);
    }
  }
  expect(seen, 'Tab order through toolbar, onward navigation and top bar').toEqual(expected);
  expect(missingFocusRing, 'every focused reading control must show a focus indicator').toEqual([]);

  // No keyboard trap: after the last top-bar control focus leaves and reaches a
  // control again (browser chrome / BODY may appear in between in a real browser).
  const afterwards: string[] = [];
  for (let attempt = 0; attempt < 14 && afterwards.length < 2; attempt += 1) {
    await page.keyboard.press('Tab');
    const id = await activeElementId(page);
    if (id) afterwards.push(id);
  }
  expect(afterwards.length, 'focus must return from browser chrome into the page').toBeGreaterThanOrEqual(1);
  for (const id of afterwards) expect(expected, 'focus stays on page controls').toContain(id);
  expect(
    afterwards.some((id) => id !== 'favorite-button'),
    'focus must not be trapped on the last top-bar control',
  ).toBe(true);

  // Shift+Tab moves backwards within the toolbar.
  await page.getByTestId('share-song').focus();
  await page.keyboard.press('Shift+Tab');
  await expect.poll(() => activeElementId(page)).toBe('copy-song');
});
