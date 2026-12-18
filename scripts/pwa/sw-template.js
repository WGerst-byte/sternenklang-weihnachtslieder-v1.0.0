/*
 * Sternenklang service worker template.
 *
 * scripts/postexport-web.mjs copies this file to dist/sw.js and replaces the
 * placeholders below with the build's content hash, base path and precache
 * manifest. Do not edit dist/sw.js directly; edit this template instead.
 *
 * Strategy
 *   - install: precache every exported page, the 404 page, all JS/CSS/fonts,
 *     icons and the manifest. Each file is fetched individually so redirects
 *     (GitHub Pages adds trailing slashes) are normalized before caching.
 *   - activate: delete caches from older builds and take control of open pages.
 *   - navigations: network-first; when offline fall back to the matching page
 *     from the cache (clean URL "/lied/id" -> "/lied/id/"), then to 404.html.
 *   - static assets: cache-first; same-origin GET requests that were not
 *     precached are fetched and cached at runtime.
 *   - cross-origin requests and non-GET requests are never intercepted.
 */
const BUILD_ID = '__BUILD_ID__';
const CACHE_PREFIX = 'sternenklang-';
const CACHE_NAME = 'sternenklang-__CACHE_HASH__';
const BASE_PATH = '__BASE_PATH__';
const PRECACHE_URLS = __PRECACHE_URLS__;
const PRECACHE_CONCURRENCY = 6;
const NOT_FOUND_URL = `${BASE_PATH}/404.html`;

/** Resolve a root-relative path against this origin. */
function absoluteUrl(pathname) {
  return new URL(pathname, self.location.origin).href;
}

/** True when the pathname lives under the deployment base path. */
function isWithinBasePath(pathname) {
  if (!BASE_PATH) return pathname.startsWith('/');
  return pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`);
}

/**
 * GitHub Pages answers a directory request with a redirect to its trailing
 * slash variant. A service worker must not hand a redirected Response back to
 * a navigation request, so copy it into a clean Response first.
 */
function withoutRedirect(response) {
  if (!response.redirected) return response;
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

/** Strip query/hash so a page is cached under its stable URL. */
function cacheKeyFor(url) {
  return `${url.origin}${url.pathname}`;
}

/** All cache keys that could hold the page for a navigation URL. */
function navigationCandidates(url) {
  let relative = url.pathname;
  if (BASE_PATH && (relative === BASE_PATH || relative.startsWith(`${BASE_PATH}/`))) {
    relative = relative.slice(BASE_PATH.length) || '/';
  }
  if (!relative.startsWith('/')) relative = `/${relative}`;

  const paths = [];
  const add = (relativePath) => {
    const full = absoluteUrl(`${BASE_PATH}${relativePath}`);
    if (!paths.includes(full)) paths.push(full);
  };

  if (relative === '/') {
    add('/');
    add('/index.html');
  } else if (relative.endsWith('/')) {
    add(relative);
    add(`${relative}index.html`);
  } else {
    add(`${relative}/`);
    add(`${relative}/index.html`);
    add(relative);
    add(`${relative}.html`);
  }
  return paths;
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  const queue = PRECACHE_URLS.slice();
  let firstError = null;

  const worker = async () => {
    while (queue.length > 0 && !firstError) {
      const pathname = queue.shift();
      try {
        const url = absoluteUrl(pathname);
        const response = await fetch(url, { cache: 'reload', credentials: 'same-origin' });
        // `404.html` is intentionally served with HTTP 404, but it is still a
        // valid offline fallback document and must be allowed into the cache.
        const isNotFoundFallback = pathname === NOT_FOUND_URL && response.status === 404;
        if (!response.ok && !isNotFoundFallback) {
          throw new Error(`HTTP ${response.status} for ${pathname}`);
        }
        await cache.put(url, withoutRedirect(response));
      } catch (error) {
        firstError = error;
      }
    }
  };

  await Promise.all(Array.from({ length: PRECACHE_CONCURRENCY }, worker));
  if (firstError) {
    // Do not leave a half-filled cache behind for a failed install.
    await caches.delete(CACHE_NAME).catch(() => {});
    throw firstError;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const stale = keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME);
      await Promise.all(stale.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

async function cachedNotFound(cache) {
  const cached = await cache.match(absoluteUrl(NOT_FOUND_URL), { ignoreSearch: true });
  if (!cached) return null;
  // Re-wrap the cached page so offline visitors get a truthful 404 status and
  // no stale Content-Encoding header from the original host.
  const body = await cached.arrayBuffer();
  return new Response(body, {
    status: 404,
    statusText: 'Not Found',
    headers: { 'Content-Type': cached.headers.get('Content-Type') || 'text/html; charset=utf-8' },
  });
}

async function handleNavigation(request, url) {
  try {
    const response = withoutRedirect(await fetch(request));
    if (response && response.ok && response.type === 'basic') {
      const cache = await caches.open(CACHE_NAME);
      const copy = response.clone();
      const keys = new Set([cacheKeyFor(url)]);
      if (response.url) {
        const finalUrl = new URL(response.url);
        if (finalUrl.origin === self.location.origin) keys.add(cacheKeyFor(finalUrl));
      }
      await Promise.all(
        Array.from(keys).map((key) =>
          cache.put(key, copy.clone()).catch(() => {
            // Filling the runtime cache is best-effort; never break navigation.
          }),
        ),
      );
    }
    return response;
  } catch {
    const cache = await caches.open(CACHE_NAME);
    for (const candidate of navigationCandidates(url)) {
      const cached = await cache.match(candidate, { ignoreSearch: true });
      if (cached) return cached;
    }
    const notFound = await cachedNotFound(cache);
    if (notFound) return notFound;
    return new Response(
      '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Offline – Sternenklang</title></head><body style="margin:0;background:#071B17;color:#FAF4E6;font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center"><div><h1 style="font-size:24px">Du bist gerade offline.</h1><p style="color:#A8C1B5">Bitte verbinde dich kurz mit dem Internet und lade die Seite erneut.</p></div></body></html>',
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      },
    );
  }
}

async function handleAsset(request, url) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;

  if (url.search) {
    const withoutSearch = await cache.match(cacheKeyFor(url));
    if (withoutSearch) return withoutSearch;
  }

  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic' && !response.redirected) {
      const copy = response.clone();
      cache.put(request, copy).catch(() => {
        // Runtime caching is best-effort only.
      });
    }
    return response;
  } catch {
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!isWithinBasePath(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request, url));
  } else {
    event.respondWith(handleAsset(request, url));
  }
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'GET_BUILD_ID' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({
      buildId: BUILD_ID,
      cacheName: CACHE_NAME,
      basePath: BASE_PATH,
      precacheCount: PRECACHE_URLS.length,
    });
  }
});
