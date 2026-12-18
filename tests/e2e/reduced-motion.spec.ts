import {
  expectSongContentRendered,
  expectSongIds,
  expectToggleState,
  gotoHome,
  readPrefs,
  visibleSongTitle,
} from './helpers/app';
import { songById } from './helpers/content';
import { expect, resetPrefs, test } from './helpers/fixtures';

test.use({ reducedMotion: 'reduce' });

test.beforeEach(async ({ context }) => {
  await resetPrefs(context);
});

/** Positions of the cream snow dots inside the hero (absolute, 2–9px, cream). */
async function snowPositions(page: import('@playwright/test').Page): Promise<number[][]> {
  return page.evaluate(() => {
    const dots: number[][] = [];
    for (const element of Array.from(document.querySelectorAll<HTMLElement>('div'))) {
      const style = getComputedStyle(element);
      if (style.position !== 'absolute') continue;
      if (style.backgroundColor !== 'rgb(250, 244, 230)') continue;
      const rect = element.getBoundingClientRect();
      if (rect.width < 2 || rect.width > 9 || rect.height < 2 || rect.height > 9) continue;
      dots.push([
        Math.round(rect.left * 10) / 10,
        Math.round(rect.top * 10) / 10,
        Math.round(rect.width),
      ]);
    }
    return dots;
  });
}

test('reduced motion: snow is static on home and song, and the app stays fully usable without errors', async ({
  page,
}) => {
  await gotoHome(page);
  expect(
    await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    'reduced-motion media query is active',
  ).toBe(true);

  // Static snow: at least a handful of flakes are rendered and none of them moves.
  const homeBefore = await snowPositions(page);
  expect(homeBefore.length, 'static snow dots rendered on home').toBeGreaterThanOrEqual(5);
  await page.waitForTimeout(800);
  const homeAfter = await snowPositions(page);
  expect(homeAfter, 'snow must not move under prefers-reduced-motion').toEqual(homeBefore);

  // Interaction still works with motion disabled: search, favourite, copy/toast animations
  // are skipped without errors, and navigation works.
  await page.getByTestId('search-input').fill('krippe');
  await expectSongIds(page, ['ihr-kinderlein-kommet', 'der-kleine-trommler']);
  await page.getByTestId('search-clear').click();
  const heart = page.getByTestId('favorite-stille-nacht');
  await heart.click();
  await expectToggleState(heart, true);
  await expect.poll(async () => (await readPrefs(page))?.favoriteIds).toEqual(['stille-nacht']);

  await page.getByTestId('song-row-stille-nacht').click();
  const song = songById('stille-nacht');
  await expect(visibleSongTitle(page)).toHaveText(song.title);

  // Song hero snow is static too.
  const songBefore = await snowPositions(page);
  expect(songBefore.length, 'static snow dots rendered in the song hero').toBeGreaterThanOrEqual(5);
  await page.waitForTimeout(800);
  expect(await snowPositions(page), 'song snow must be static').toEqual(songBefore);

  // Reading, text sizing, navigation and the toast still function.
  await expectSongContentRendered(page, song);
  await page.getByTestId('font-increase').click();
  await page.getByTestId('font-size-label').scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await expect(page.getByTestId('font-size-label')).toHaveText('Groß');

  // With reduced motion the toast is shown immediately (no fade) and still auto-dismisses.
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByTestId('copy-song').scrollIntoViewIfNeeded();
  await page.getByTestId('copy-song').click();
  await expect(page.getByTestId('toast')).toBeVisible();
  await expect(page.getByTestId('toast')).toContainText('Text kopiert');
  await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 6_000 });

  await page.getByTestId('next-song').scrollIntoViewIfNeeded();
  await page.getByTestId('next-song').click();
  await expect(visibleSongTitle(page)).toHaveText('O du fröhliche');
});
