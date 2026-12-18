import { test, expect, type Page } from '@playwright/test';

import { allSongIds, songById } from './helpers/content';
import { waitForHydration } from './helpers/app';

/**
 * PWA / offline contract. This is the only serial spec: each test registers
 * the production service worker and fills its cache before going offline.
 * The config blocks service workers for all other specs to keep the suite fast,
 * so this file explicitly opts back in.
 */

test.use({ serviceWorkers: 'allow' });
test.describe.configure({ mode: 'serial' });

type SwState = {
  controller: { scriptURL: string; state: string } | null;
  registrations: { scope: string; activeState: string | null; scriptURL: string | null }[];
  caches: { key: string; urls: string[] }[];
};

async function readServiceWorkerState(page: Page): Promise<SwState> {
  return page.evaluate(async () => {
    const registrations = await navigator.serviceWorker.getRegistrations();
    const controller = navigator.serviceWorker.controller;
    const keys = await caches.keys();
    const cachesInfo: { key: string; urls: string[] }[] = [];
    for (const key of keys) {
      const cache = await caches.open(key);
      const requests = await cache.keys();
      cachesInfo.push({ key, urls: requests.map((request) => request.url) });
    }
    return {
      controller: controller
        ? { scriptURL: controller.scriptURL, state: controller.state }
        : null,
      registrations: registrations.map((registration) => ({
        scope: registration.scope,
        activeState: registration.active?.state ?? null,
        scriptURL: registration.active?.scriptURL ?? null,
      })),
      caches: cachesInfo,
    };
  });
}

/** Waits until the service worker is installed, active, controlling the page and filled. */
async function waitForServiceWorkerReady(page: Page, expectedSongUrls = 20): Promise<SwState> {
  await page.waitForFunction(
    async () => {
      const registration = await navigator.serviceWorker.ready;
      return registration.active?.state === 'activated';
    },
    undefined,
    { timeout: 45_000 },
  );
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, {
    timeout: 20_000,
  });

  let state: SwState | null = null;
  await expect
    .poll(
      async () => {
        state = await readServiceWorkerState(page);
        const swCache = state.caches.find((cache) => cache.key.startsWith('sternenklang-'));
        const songUrls = (swCache?.urls ?? []).filter((url) => new URL(url).pathname.startsWith('/lied/'));
        return songUrls.length;
      },
      { message: 'precache should contain every song page', timeout: 45_000 },
    )
    .toBeGreaterThanOrEqual(expectedSongUrls);
  if (!state) throw new Error('service worker state could not be read');
  return state;
}

async function getCachedPathnames(page: Page): Promise<string[]> {
  const state = await readServiceWorkerState(page);
  const swCache = state.caches.find((cache) => cache.key.startsWith('sternenklang-'));
  return (swCache?.urls ?? []).map((url) => new URL(url).pathname);
}

test('service worker registers, controls the page and precaches the app shell + all 20 song pages', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('home-screen')).toBeVisible();

  const state = await waitForServiceWorkerReady(page);

  // Registration + control.
  expect(state.controller, 'page should be controlled by the service worker').not.toBeNull();
  expect(state.controller!.scriptURL).toMatch(/\/sw\.js$/);
  expect(state.registrations.length).toBeGreaterThanOrEqual(1);
  const registration = state.registrations[0];
  expect(registration.scope).toBe(new URL('/', page.url()).href);
  expect(registration.activeState).toBe('activated');
  expect(registration.scriptURL).toMatch(/\/sw\.js$/);

  // Versioned cache containing every precached artifact.
  const swCache = state.caches.find((cache) => /^sternenklang-[0-9a-f]{8,}$/.test(cache.key));
  expect(
    swCache,
    `expected a versioned sternenklang-<hash> cache, found: ${state.caches.map((c) => c.key).join(', ')}`,
  ).toBeTruthy();
  const urls = swCache!.urls;
  const origin = new URL(page.url()).origin;
  expect(urls.length, 'number of precached entries').toBeGreaterThanOrEqual(25);
  expect(urls.every((url) => new URL(url).origin === origin), 'all precache entries are same-origin').toBe(
    true,
  );

  const pathnames = new Set(urls.map((url) => new URL(url).pathname));
  // App shell, manifest, icons, social preview and 404 page.
  expect(pathnames.has('/')).toBe(true);
  expect(pathnames.has('/manifest.webmanifest')).toBe(true);
  expect(pathnames.has('/og-image.png')).toBe(true);
  expect(pathnames.has('/favicon.ico')).toBe(true);
  expect(pathnames.has('/404.html')).toBe(true);
  expect(pathnames.has('/icons/icon-192.png')).toBe(true);
  expect(pathnames.has('/icons/icon-512.png')).toBe(true);

  // Every song clean URL is precached (with or without trailing slash).
  const missing = allSongIds().filter(
    (id) => !pathnames.has(`/lied/${id}/`) && !pathnames.has(`/lied/${id}`),
  );
  expect(missing, 'song pages missing from the precache').toEqual([]);

  // Hashed JS bundles and the bundled web fonts are part of the offline shell.
  const jsAssets = urls.filter((url) => /\/_expo\/static\/js\/.*\.js$/.test(new URL(url).pathname));
  expect(jsAssets.length, 'precached JS bundles').toBeGreaterThanOrEqual(1);
  const fontAssets = urls.filter((url) => /\.(?:ttf|otf|woff2?)$/i.test(new URL(url).pathname));
  expect(fontAssets.length, 'precached web font files').toBeGreaterThanOrEqual(1);

  // SW source is real, versioned and contains no unreplaced template tokens.
  const swResponse = await page.request.get('/sw.js');
  expect(swResponse.status()).toBe(200);
  const swSource = await swResponse.text();
  expect(swSource).not.toMatch(/__[A-Z][A-Z0-9_]*__/);
  expect(swSource).toContain('sternenklang-');
  expect(swSource).toContain('/lied/stille-nacht');
  expect(swSource).not.toContain('__CACHE_HASH__');

  expect(pageErrors, 'no uncaught errors while registering the service worker').toEqual([]);
});

test('offline: reload of home and clean song URLs works from cache, including navigation to further songs', async ({
  page,
  context,
}) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await waitForServiceWorkerReady(page);
  expect(await getCachedPathnames(page)).toContain('/lied/stille-nacht/');

  // Go offline. Nothing below may touch the network.
  await context.setOffline(true);
  try {
    // 1) Reload the home page entirely from the precache.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('song-row-stille-nacht')).toBeVisible();
    await expect(page.locator('[data-testid^="song-row-"]')).toHaveCount(20);
    await expect(page.getByRole('heading', { name: 'Alle Lieder' })).toBeVisible();

    // 2) Open a clean song URL directly while offline.
    const songResponse = await page.goto('/lied/stille-nacht', { waitUntil: 'domcontentloaded' });
    expect(songResponse?.status(), 'offline clean-URL navigation status').toBe(200);
    await expect(page.getByTestId('song-screen')).toBeVisible({ timeout: 20_000 });
    await waitForHydration(page);
    await expect(page.locator('[data-testid="song-title"]:visible')).toHaveText(
      'Stille Nacht, heilige Nacht',
    );
    await expect(page.getByTestId('stanza-1-lines')).toContainText('Stille Nacht, heilige Nacht!');
    const firstSong = songById('stille-nacht');
    await expect(page.getByTestId('stanza-1-lines')).toHaveText(
      firstSong.stanzas[0].lines.join('\n'),
    );

    // 3) Trailing-slash clean URL, then a fully different song by direct offline navigation.
    const secondResponse = await page.goto('/lied/der-kleine-trommler/', {
      waitUntil: 'domcontentloaded',
    });
    expect(secondResponse?.status()).toBe(200);
    await expect(page.locator('[data-testid="song-title"]:visible')).toHaveText(
      'Der kleine Trommler',
    );
    await waitForHydration(page);
    await expect(page.getByTestId('stanza-3-lines')).toBeVisible();

    // 4) Client-side navigation between cached songs also works offline.
    await page.getByTestId('prev-song').scrollIntoViewIfNeeded();
    await page.getByTestId('prev-song').click();
    await expect(page).toHaveURL(/\/lied\/herbei-o-ihr-glaeubgen\/?$/);
    await expect(page.locator('[data-testid="song-title"]:visible')).toHaveText(
      "Herbei, o ihr Gläub'gen",
    );

    // 5) A brand-new tab in the same offline context is served by the active worker.
    const offlinePage = await context.newPage();
    try {
      const freshResponse = await offlinePage.goto('/lied/es-ist-ein-ros-entsprungen', {
        waitUntil: 'domcontentloaded',
      });
      expect(freshResponse?.status(), 'offline first navigation in a new tab').toBe(200);
      await expect(offlinePage.locator('[data-testid="song-title"]:visible')).toHaveText(
        'Es ist ein Ros entsprungen',
      );
      await expect(offlinePage.getByTestId('stanza-2-lines')).toBeVisible();
    } finally {
      await offlinePage.close();
    }

    // 6) Unknown routes still return a truthful 404 page from the cached 404.html.
    const notFoundResponse = await page.goto('/gibt-es-offline-nicht', {
      waitUntil: 'domcontentloaded',
    });
    expect(notFoundResponse?.status(), 'offline unknown route status').toBe(404);
    await expect(page.getByTestId('not-found-screen')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('SEITE NICHT GEFUNDEN', { exact: true })).toBeVisible();

    // 7) And the cached home page is still reachable afterwards.
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[data-testid^="song-row-"]')).toHaveCount(20);
  } finally {
    await context.setOffline(false);
  }
});

test('static server contract: no-cache HTML + sw.js, redirects, cacheable assets and real 404s', async ({
  request,
}) => {
  // Home HTML: not cached by the browser, HTML content type, nosniff.
  const home = await request.get('/');
  expect(home.status()).toBe(200);
  expect(home.headers()['content-type']).toContain('text/html');
  expect(home.headers()['cache-control']).toMatch(/no-cache|no-store/);
  expect(home.headers()['cache-control']).toMatch(/max-age=0/);
  expect(home.headers()['x-content-type-options']).toBe('nosniff');
  expect(home.headers()['referrer-policy']).toBe('strict-origin-when-cross-origin');

  // Service worker: never HTTP-cached, real JavaScript.
  const sw = await request.get('/sw.js');
  expect(sw.status()).toBe(200);
  expect(sw.headers()['content-type']).toContain('javascript');
  expect(sw.headers()['cache-control']).toMatch(/no-store/);
  expect(sw.headers()['cache-control']).toMatch(/no-cache/);
  expect(sw.headers()['cache-control']).toMatch(/max-age=0/);

  // Extensionless clean song URL: server 301 -> directory URL, then HTML no-cache.
  const redirect = await request.get('/lied/stille-nacht', { maxRedirects: 0 });
  expect(redirect.status(), 'extensionless song URL should redirect').toBe(301);
  expect(redirect.headers()['location']).toBe('/lied/stille-nacht/');
  expect(redirect.headers()['cache-control']).toMatch(/no-store/);

  const songPage = await request.get('/lied/stille-nacht');
  expect(songPage.status()).toBe(200);
  expect(songPage.url()).toMatch(/\/lied\/stille-nacht\/$/);
  expect(songPage.headers()['content-type']).toContain('text/html');
  expect(songPage.headers()['cache-control']).toMatch(/no-cache/);
  expect(songPage.headers()['cache-control']).toMatch(/max-age=0/);

  // Manifest: correct MIME type and parseable JSON.
  const manifest = await request.get('/manifest.webmanifest');
  expect(manifest.status()).toBe(200);
  expect(manifest.headers()['content-type']).toContain('application/manifest+json');
  const manifestBody = await manifest.text();
  expect(() => JSON.parse(manifestBody)).not.toThrow();
  const manifestJson = JSON.parse(manifestBody) as { name: string; icons: unknown[] };
  expect(manifestJson.name).toContain('Sternenklang');
  expect(Array.isArray(manifestJson.icons)).toBe(true);

  // Hashed app bundle is served with a cacheable policy and correct MIME.
  const homeHtml = await home.text();
  const scriptMatch = /<script[^>]+src="([^"]+\.js)"/.exec(homeHtml);
  expect(scriptMatch, 'index.html references a JS bundle').toBeTruthy();
  const scriptPath = new URL(scriptMatch![1], 'http://127.0.0.1').pathname;
  const script = await request.get(scriptPath);
  expect(script.status(), `bundle ${scriptPath}`).toBe(200);
  expect(script.headers()['content-type']).toContain('javascript');
  expect(script.headers()['cache-control']).toMatch(/max-age=\d+/);
  expect(script.headers()['x-content-type-options']).toBe('nosniff');

  // Unknown routes and unknown song ids answer with the exported 404 page (HTTP 404).
  const unknown = await request.get('/gibt-es-diese-seite-nicht');
  expect(unknown.status()).toBe(404);
  expect(unknown.headers()['content-type']).toContain('text/html');
  expect(unknown.headers()['cache-control']).toMatch(/no-cache/);
  const unknownHtml = await unknown.text();
  expect(unknownHtml).toContain('not-found-screen');
  expect(unknownHtml).toMatch(/lang="de"/);

  const unknownSong = await request.get('/lied/unbekanntes-lied');
  expect(unknownSong.status(), 'unknown song id status').toBe(404);
  expect(await unknownSong.text()).toContain('not-found-screen');

  const notFoundDirect = await request.get('/404.html');
  expect(notFoundDirect.status()).toBe(404);
  expect(notFoundDirect.headers()['content-type']).toContain('text/html');
});
