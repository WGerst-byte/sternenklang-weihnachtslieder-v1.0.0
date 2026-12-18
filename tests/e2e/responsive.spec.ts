import { songs } from './helpers/content';
import {
  expectNoHorizontalOverflow,
  expectSongContentRendered,
  gotoHome,
  gotoSong,
  visibleSongTitle,
} from './helpers/app';
import { expect, resetPrefs, test } from './helpers/fixtures';

/**
 * Responsive matrix: 320–1440 px. Runs in the desktop project and sets its own
 * viewport for every case, so the full range is covered without duplicating
 * the mobile project's 390×844 checks.
 */
const VIEWPORTS = [
  { name: '320×700', width: 320, height: 700 },
  { name: '360×800', width: 360, height: 800 },
  { name: '390×844', width: 390, height: 844 },
  { name: '768×1024', width: 768, height: 1024 },
  { name: '1024×768', width: 1024, height: 768 },
  { name: '1440×1000', width: 1440, height: 1000 },
] as const;

const LONG_TITLE_SONG = 'suesser-die-glocken-nie-klingen';
/** Song 18 has the longest title and the dialect note; good stress case for 320px + XL. */
const STRESS_SONG = 'es-wird-scho-glei-dumpa';

test.beforeEach(async ({ context }) => {
  await resetPrefs(context);
});

test.describe('responsive layout 320–1440 px', () => {
  for (const viewport of VIEWPORTS) {
    test(`${viewport.name}: home, long titles and XL lyrics never overflow or clip`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      expect(await page.evaluate(() => window.innerWidth)).toBe(viewport.width);

      // ---------- Home ----------
      await gotoHome(page);
      expect(await page.locator('[data-testid^="song-row-"]:visible').count()).toBe(20);
      await expect(page.getByRole('heading', { name: 'Alle Lieder' })).toBeVisible();
      await expectNoHorizontalOverflow(page, `home top @ ${viewport.name}`);

      // Hero headline must sit fully inside the viewport at every width.
      const hero = page.getByRole('heading', { name: /Lieder für\s+stille Abende\./ });
      await expect(hero).toBeVisible();
      const heroBox = await hero.boundingBox();
      expect(heroBox, 'hero headline box').not.toBeNull();
      expect(heroBox!.x, 'hero headline left edge').toBeGreaterThanOrEqual(-1);
      expect(heroBox!.x + heroBox!.width, 'hero headline right edge').toBeLessThanOrEqual(
        viewport.width + 1,
      );

      // Every row can be scrolled to and stays inside the viewport.
      for (const song of songs) {
        const row = page.getByTestId(`song-row-${song.id}`);
        await row.scrollIntoViewIfNeeded();
        await expect(row, `row ${song.id} at ${viewport.name}`).toBeVisible();
        const box = await row.boundingBox();
        expect(box, `row ${song.id} box`).not.toBeNull();
        expect(box!.x, `row ${song.id} left @ ${viewport.name}`).toBeGreaterThanOrEqual(-1);
        expect(
          box!.x + box!.width,
          `row ${song.id} right @ ${viewport.name}`,
        ).toBeLessThanOrEqual(viewport.width + 1);
      }

      // Footer / closing at the very bottom.
      const footerTitle = page.getByText('Frohe Weihnachten', { exact: true });
      await footerTitle.scrollIntoViewIfNeeded();
      await expect(footerTitle).toBeVisible();
      await expect(
        page.getByText('20 Lieder · 57 Strophen · mit Sorgfalt gesammelt', { exact: true }),
      ).toBeVisible();
      await expectNoHorizontalOverflow(page, `home bottom @ ${viewport.name}`);

      // ---------- Long-title song, default reading size ----------
      await gotoSong(page, LONG_TITLE_SONG);
      await expect(visibleSongTitle(page)).toHaveText('Süßer die Glocken nie klingen');
      await expectNoHorizontalOverflow(page, `long-title song @ ${viewport.name}`);
      const titleBox = await visibleSongTitle(page).boundingBox();
      expect(titleBox, 'song title box').not.toBeNull();
      expect(titleBox!.x).toBeGreaterThanOrEqual(-1);
      expect(titleBox!.x + titleBox!.width, 'song title right edge').toBeLessThanOrEqual(
        viewport.width + 1,
      );

      // Scroll through the complete song including navigation.
      await page.getByTestId('back-to-library').scrollIntoViewIfNeeded();
      await expect(page.getByTestId('back-to-library')).toBeVisible();
      await expectNoHorizontalOverflow(page, `long-title song bottom @ ${viewport.name}`);

      // ---------- Song 18 (long title + dialect note) at XL reading size ----------
      await gotoSong(page, STRESS_SONG);
      await expect(visibleSongTitle(page)).toHaveText('Es wird scho glei dumpa');
      await page.getByTestId('font-increase').click();
      await page.getByTestId('font-increase').click();
      await expect(page.getByTestId('font-size-label')).toHaveText('XL');
      await expectNoHorizontalOverflow(page, `song XL top @ ${viewport.name}`);
      const stressTitleBox = await visibleSongTitle(page).boundingBox();
      expect(stressTitleBox!.x + stressTitleBox!.width).toBeLessThanOrEqual(viewport.width + 1);

      await page.getByTestId('stanza-2-lines').scrollIntoViewIfNeeded();
      await expect(page.getByTestId('stanza-2-lines')).toBeVisible();
      await page.getByTestId('back-to-library').scrollIntoViewIfNeeded();
      await expect(page.getByTestId('back-to-library')).toBeVisible();
      await expectNoHorizontalOverflow(page, `song XL bottom @ ${viewport.name}`);

      // XL text: the first stanza is 25px / 42px and nothing is clipped.
      const lyricStyle = await page.getByTestId('stanza-1-lines').evaluate((element) => {
        const style = getComputedStyle(element);
        return { fontSize: parseFloat(style.fontSize), lineHeight: parseFloat(style.lineHeight) };
      });
      expect(lyricStyle).toEqual({ fontSize: 25, lineHeight: 42 });
    });
  }
});

test('responsive: the 320px layout keeps the reading toolbar and controls usable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await gotoSong(page, STRESS_SONG);

  for (const id of [
    'back-button',
    'favorite-button',
    'font-decrease',
    'font-increase',
    'copy-song',
    'share-song',
    'back-to-library',
  ]) {
    const control = page.getByTestId(id);
    await control.scrollIntoViewIfNeeded();
    await expect(control, `${id} at 320px`).toBeVisible();
    const box = await control.boundingBox();
    expect(box, `${id} box`).not.toBeNull();
    expect(box!.x, `${id} left edge at 320px`).toBeGreaterThanOrEqual(-1);
    expect(box!.x + box!.width, `${id} right edge at 320px`).toBeLessThanOrEqual(321);
  }

  // The toolbar wraps instead of overflowing; the lyrics still render completely.
  await expect(page.getByTestId('reading-toolbar')).toBeVisible();
  await expectSongContentRendered(page, songs.find((song) => song.id === STRESS_SONG)!);
  await expectNoHorizontalOverflow(page, '320px song');
});
