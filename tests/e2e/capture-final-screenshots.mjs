#!/usr/bin/env node
/**
 * Captures the curated README screenshots from the production build.
 *
 *   EXPO_BASE_PATH="" pnpm build:web
 *   node tests/e2e/capture-final-screenshots.mjs
 *
 * Starts `node scripts/serve-web.mjs dist` on port 4173 itself when nothing is
 * listening there. Uses the locally installed Microsoft Edge (channel msedge)
 * when present, otherwise Playwright's bundled Chromium (run
 * `pnpm exec playwright install chromium` first on a fresh CI machine).
 *
 * Output (crisp 1× CSS-pixel viewport screenshots, no browser chrome):
 *   docs/screenshots/home-mobile.png      390×844
 *   docs/screenshots/song-mobile.png      390×844  (Stille Nacht, heilige Nacht)
 *   docs/screenshots/home-desktop.png     1440×1000
 *   docs/screenshots/song-desktop.png     1440×1000
 *   docs/screenshots/favorites-mobile.png 390×844  (optional extra)
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(ROOT, 'docs', 'screenshots');
const BASE_URL = process.env.PW_BASE_URL ?? 'http://127.0.0.1:4173';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const SONG_SLUG = 'stille-nacht';
const SONG_TITLE = 'Stille Nacht, heilige Nacht';

async function serverIsUp() {
  try {
    const response = await fetch(BASE_URL, { signal: AbortSignal.timeout(1500) });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (await serverIsUp()) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Static server did not become ready at ${BASE_URL}`);
}

async function ensureServer() {
  if (await serverIsUp()) return null;
  if (!existsSync(path.join(ROOT, 'dist', 'index.html'))) {
    throw new Error('dist/index.html is missing. Run "EXPO_BASE_PATH=\"\" pnpm build:web" first.');
  }
  console.log('Starting static server on', BASE_URL);
  const child = spawn(process.execPath, ['scripts/serve-web.mjs', 'dist'], {
    cwd: ROOT,
    stdio: 'ignore',
    windowsHide: true,
  });
  await waitForServer();
  return child;
}

async function settle(page, extraMs = 1100) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((image) =>
        image.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              image.addEventListener('load', resolve, { once: true });
              image.addEventListener('error', resolve, { once: true });
            }),
      ),
    );
  });
  await page.waitForTimeout(extraMs);
}

async function prepareContext(browser, { width, height, mobile }) {
  const context = await browser.newContext({
    viewport: { width, height },
    screen: { width, height },
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    locale: 'de-DE',
    timezoneId: 'Europe/Vienna',
    colorScheme: 'light',
  });
  return context;
}

async function captureViewport(page, url, file, extraMs) {
  const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
  if (!response || response.status() !== 200) {
    throw new Error(`GET ${url} returned ${response?.status()}`);
  }
  await page.evaluate(async () => {
    await document.fonts.ready;
    const scroller = document.querySelector('[data-testid="home-scroll"], [data-testid="song-scroll"]');
    if (scroller) scroller.scrollTop = 0;
  });
  await settle(page, extraMs);
  const target = path.join(OUT_DIR, file);
  await page.screenshot({ path: target, animations: 'allow' });
  console.log('saved', path.relative(ROOT, target));
}

const server = await ensureServer();
mkdirSync(OUT_DIR, { recursive: true });

const launchOptions = process.env.PW_EXECUTABLE_PATH
  ? { executablePath: process.env.PW_EXECUTABLE_PATH }
  : process.env.PW_CHANNEL === 'chromium'
    ? {}
    : existsSync(EDGE_PATH)
      ? { channel: 'msedge' }
      : {};
const browser = await chromium.launch({ headless: true, ...launchOptions });

try {
  // ---------- Mobile 390×844 ----------
  const mobile = await prepareContext(browser, { width: 390, height: 844, mobile: true });
  const mpage = await mobile.newPage();
  await captureViewport(mpage, `${BASE_URL}/`, 'home-mobile.png', 1300);
  await captureViewport(mpage, `${BASE_URL}/lied/${SONG_SLUG}`, 'song-mobile.png', 1300);
  await mpage.getByTestId('song-title').waitFor({ state: 'visible' });
  if ((await mpage.getByTestId('song-title').innerText()).trim() !== SONG_TITLE) {
    throw new Error('Song screenshot is not Stille Nacht');
  }

  // Optional extra: saved favourites, shown in the favourites filter.
  await captureViewport(mpage, `${BASE_URL}/`, 'home-mobile.png', 900);
  for (const id of ['stille-nacht', 'o-tannenbaum', 'kling-gloeckchen']) {
    const heart = mpage.getByTestId(`favorite-${id}`);
    await heart.scrollIntoViewIfNeeded();
    await heart.click();
  }
  await mpage.getByTestId('filter-favorites').click();
  await mpage.getByTestId('filter-favorites').scrollIntoViewIfNeeded();
  await mpage.evaluate(() => {
    const scroller = document.querySelector('[data-testid="home-scroll"]');
    if (scroller) scroller.scrollTop = Math.max(0, scroller.scrollTop - 130);
  });
  await settle(mpage, 900);
  await mpage.screenshot({ path: path.join(OUT_DIR, 'favorites-mobile.png') });
  console.log('saved', path.relative(ROOT, path.join(OUT_DIR, 'favorites-mobile.png')));
  await mobile.close();

  // ---------- Desktop 1440×1000 ----------
  const desktop = await prepareContext(browser, { width: 1440, height: 1000, mobile: false });
  const dpage = await desktop.newPage();
  await captureViewport(dpage, `${BASE_URL}/`, 'home-desktop.png', 1300);
  await captureViewport(dpage, `${BASE_URL}/lied/${SONG_SLUG}`, 'song-desktop.png', 1300);
  await dpage.getByTestId('song-title').waitFor({ state: 'visible' });
  if ((await dpage.getByTestId('song-title').innerText()).trim() !== SONG_TITLE) {
    throw new Error('Song screenshot is not Stille Nacht');
  }
  await desktop.close();
  console.log('Final screenshots written to docs/screenshots/.');
} finally {
  await browser.close();
  if (server) server.kill();
}
