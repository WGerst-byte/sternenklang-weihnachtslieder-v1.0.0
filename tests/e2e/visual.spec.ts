/// <reference types="node" />
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';

import {
  gotoHome,
  gotoSong,
  visibleSongTitle,
  waitForAssets,
} from './helpers/app';
import { expect, resetPrefs, test } from './helpers/fixtures';

/**
 * Visual QA artifacts. Every screenshot is written to tests/artifacts/qa/screens
 * and inspected with read_image; none of them are golden-file comparisons.
 * Marketing shots for the README are captured separately from a clean build
 * via tests/e2e/capture-final-screenshots.mjs.
 */
const SCREEN_DIR = path.resolve(process.cwd(), 'tests/artifacts/qa/screens');

test.beforeAll(() => {
  mkdirSync(SCREEN_DIR, { recursive: true });
});

test.beforeEach(async ({ context }) => {
  await resetPrefs(context);
});

async function settle(page: Page, waitMs = 700): Promise<void> {
  await waitForAssets(page);
  await page.waitForTimeout(waitMs);
}

async function screenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: path.join(SCREEN_DIR, name), animations: 'disabled' });
}

test('visual: home viewport, full page, search, empty and favourites states', async ({
  page,
}, testInfo) => {
  const project = testInfo.project.name;
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('viewport is not configured');

  await gotoHome(page);
  await settle(page);
  await screenshot(page, `home-${project}-viewport.png`);

  // Full page: expand the viewport to the inner scroll height so the whole
  // in-app ScrollView is captured (the page body itself does not scroll).
  const scrollHeight = await page
    .locator('[data-testid="home-scroll"]')
    .evaluate((element) => element.scrollHeight);
  await page.setViewportSize({ width: viewport.width, height: Math.min(scrollHeight + 2, 6500) });
  await settle(page, 500);
  await screenshot(page, `home-${project}-full.png`);
  await page.setViewportSize(viewport);
  await settle(page, 400);

  // Search results state (two songs for "krippe", with lyric snippets).
  await page.getByTestId('search-input').fill('krippe');
  await page.getByTestId('search-input').scrollIntoViewIfNeeded();
  await settle(page);
  await screenshot(page, `home-search-${project}.png`);

  // No-results state.
  await page.getByTestId('search-input').fill('quarkstrudel');
  await settle(page);
  await screenshot(page, `home-empty-${project}.png`);
  await page.getByTestId('empty-action').click();

  // Favourites state: three saved songs, favourites filter active.
  for (const id of ['stille-nacht', 'o-tannenbaum', 'kling-gloeckchen']) {
    const heart = page.getByTestId(`favorite-${id}`);
    await heart.scrollIntoViewIfNeeded();
    await heart.click();
  }
  await page.getByTestId('filter-favorites').click();
  await page.getByTestId('filter-favorites').scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const scroll = document.querySelector('[data-testid="home-scroll"]');
    if (scroll) scroll.scrollTop = Math.max(0, scroll.scrollTop - 140);
  });
  await settle(page);
  await screenshot(page, `home-favorites-${project}.png`);

  await expect(page.getByTestId('home-screen')).toBeVisible();
});

test('visual: song viewport, full page, XL lyrics, long title and toast', async ({
  page,
}, testInfo) => {
  const project = testInfo.project.name;
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('viewport is not configured');

  await gotoSong(page, 'stille-nacht');
  await settle(page);
  await screenshot(page, `song-${project}-viewport.png`);

  const scrollHeight = await page
    .locator('[data-testid="song-scroll"]:visible')
    .last()
    .evaluate((element) => element.scrollHeight);
  await page.setViewportSize({ width: viewport.width, height: Math.min(scrollHeight + 2, 6500) });
  await settle(page, 500);
  await screenshot(page, `song-${project}-full.png`);
  await page.setViewportSize(viewport);
  await settle(page, 400);

  // Long title + long song at default size.
  await gotoSong(page, 'suesser-die-glocken-nie-klingen');
  await settle(page);
  await screenshot(page, `song-long-title-${project}.png`);

  // XL reading size: toolbar + first stanzas visible.
  await gotoSong(page, 'es-wird-scho-glei-dumpa');
  await page.getByTestId('font-increase').scrollIntoViewIfNeeded();
  await page.getByTestId('font-increase').click();
  await page.getByTestId('font-increase').click();
  await expect(page.getByTestId('font-size-label')).toHaveText('XL');
  await page.getByTestId('stanza-1-lines').scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const scroll = document.querySelector('[data-testid="song-scroll"]');
    if (scroll) scroll.scrollTop = Math.max(0, scroll.scrollTop - 80);
  });
  await settle(page);
  await screenshot(page, `song-xl-${project}.png`);

  // Copy toast (clipboard permission granted per-context for this capture).
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await gotoSong(page, 'o-tannenbaum');
  await page.getByTestId('copy-song').scrollIntoViewIfNeeded();
  await page.getByTestId('copy-song').click();
  await expect(page.getByTestId('toast')).toContainText('Text kopiert');
  await page.waitForTimeout(300);
  await screenshot(page, `song-toast-${project}.png`);

  await expect(visibleSongTitle(page)).toHaveText('O Tannenbaum');
});

test('visual: 320px narrow home and XL song screenshots', async ({ page }, testInfo) => {
  test.info().annotations.push({ type: 'allow-404' });
  test.skip(testInfo.project.name !== 'desktop', 'narrow-width captures run once, in the desktop project');
  await page.setViewportSize({ width: 320, height: 700 });

  await gotoHome(page);
  await settle(page);
  await screenshot(page, 'home-320x700.png');
  await page.getByTestId('song-row-es-wird-scho-glei-dumpa').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await screenshot(page, 'home-320x700-rows.png');

  await gotoSong(page, 'es-wird-scho-glei-dumpa');
  await page.getByTestId('font-increase').scrollIntoViewIfNeeded();
  await page.getByTestId('font-increase').click();
  await page.getByTestId('font-increase').click();
  await settle(page);
  await screenshot(page, 'song-320x700-xl.png');
  await page.getByTestId('stanza-1-lines').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await screenshot(page, 'song-320x700-xl-lyrics.png');

  // Narrow 404 page.
  await page.goto('/gibt-es-diese-seite-nicht');
  await expect(page.getByTestId('not-found-screen')).toBeVisible({ timeout: 15_000 });
  await settle(page, 500);
  await screenshot(page, 'not-found-320x700.png');
});
