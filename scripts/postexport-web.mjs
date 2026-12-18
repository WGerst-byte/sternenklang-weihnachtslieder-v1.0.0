#!/usr/bin/env node
/**
 * Post-export step for the statically rendered web/PWA build.
 *
 * Runs after `expo export --platform web` (see `pnpm build:web`) and turns the
 * exported `dist/` into a site that works on GitHub Pages (and any other plain
 * static host):
 *
 *   1. Normalizes route HTML files to directory-style clean URLs:
 *        dist/lied/stille-nacht.html  ->  dist/lied/stille-nacht/index.html
 *      so that `/repo/lied/stille-nacht` resolves on GitHub Pages.
 *   2. Produces `dist/404.html` from the exported `+not-found` page (falling
 *      back to `index.html`) and ensures `dist/.nojekyll` exists so GitHub
 *      Pages does not run Jekyll over `_expo/`.
 *   3. Generates a content-hashed cache manifest and a versioned service
 *      worker at `dist/sw.js` from `scripts/pwa/sw-template.js`, precaching the
 *      app shell, every route page, the 404 page, all JS/CSS/fonts, icons,
 *      the manifest and the social preview image.
 *   4. Fails the build when required assets, precache URLs, the PWA head tags
 *      or the service worker registration are missing or inconsistent.
 *
 * Usage: node scripts/postexport-web.mjs [dist-directory]
 * Environment: EXPO_BASE_PATH and EXPO_PUBLIC_SITE_URL are the same values
 * that were passed to `expo export` (read by app.config.ts and +html.tsx).
 */
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '..');
const SW_TEMPLATE_PATH = path.join(SCRIPT_DIR, 'pwa', 'sw-template.js');

const RAW_BASE_PATH = process.env.EXPO_BASE_PATH ?? '';
const BASE_PATH = normalizeBasePath(RAW_BASE_PATH);

/** Files that never belong in the precache manifest. */
const EXCLUDED_FILES = new Set([
  'sw.js',
  '.nojekyll',
  'metadata.json',
  'assetmap.json',
  '_expo/.routes.json',
  '_expo/routes.json',
]);
const EXCLUDED_PREFIXES = ['_expo/functions/', 'server/'];
const EXCLUDED_EXTENSIONS = new Set(['.map']);

function normalizeBasePath(value) {
  const trimmed = String(value ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}` : '';
}

function log(message) {
  console.log(`[postexport] ${message}`);
}

function fail(message) {
  console.error(`[postexport] FEHLER: ${message}`);
  process.exit(1);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function encodeRelativePath(relativePath) {
  // encodeURI leaves characters that are valid in a URL path untouched, so
  // the precache key is byte-for-byte the URL the exported HTML and JS
  // actually request: e.g. "_expo/static/js/web/+not-found-….js" keeps its
  // "+", and the route chunk "_expo/static/js/web/[id]-<hash>.js" keeps its
  // literal square brackets (Expo's loader references it in that exact form;
  // the browser requests it literally too).
  return encodeURI(relativePath).replace(/%5B/gi, '[').replace(/%5D/gi, ']');
}

/** Recursively lists files (relative POSIX paths), sorted deterministically. */
function listFiles(root, current = '') {
  const absolute = current ? path.join(root, ...current.split('/')) : root;
  /** @type {string[]} */
  const results = [];
  const entries = readdirSync(absolute, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  for (const entry of entries) {
    const relative = current ? `${current}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      results.push(...listFiles(root, relative));
    } else if (entry.isFile()) {
      results.push(relative);
    }
  }
  return results;
}

/** Reads width/height from a PNG's IHDR chunk. Returns null for non-PNGs. */
function readPngSize(filePath) {
  try {
    const buffer = readFileSync(filePath);
    const signature = '89504e470d0a1a0a';
    if (buffer.length < 24 || buffer.subarray(0, 8).toString('hex') !== signature) return null;
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  } catch {
    return null;
  }
}

/**
 * Ensures `404.html` exists, removes `+not-found` from the public URL space
 * and converts every remaining non-index `.html` route to `<route>/index.html`.
 */
function normalizeRoutes(distDir) {
  // Expo also emits a fallback document for the dynamic route itself, e.g.
  // `lied/[id].html` (which renders the "song not found" state). That literal
  // bracket URL is not a real page on a static host and must not be precached
  // or counted as a song page, so drop any `[...]` path segments first.
  //
  // Only HTML route fallbacks may be removed here. Metro also emits async
  // route chunks under `_expo/static/js/web/` whose filenames start with the
  // dynamic segment (`[id]-<hash>.js`); those chunks are referenced by every
  // exported song page and must survive untouched.
  const dynamicTargets = [];
  const findDynamicTargets = (directory) => {
    for (const child of readdirSync(directory, { withFileTypes: true })) {
      const childPath = path.join(directory, child.name);
      if (child.isDirectory()) {
        if (['_expo', '_sitemap', 'assets', 'icons'].includes(child.name)) continue;
        if (/^\[.+\]$/.test(child.name)) dynamicTargets.push(childPath);
        else findDynamicTargets(childPath);
      } else if (/^\[.+\]\.html$/.test(child.name)) {
        dynamicTargets.push(childPath);
      }
    }
  };
  findDynamicTargets(distDir);
  for (const target of dynamicTargets) rmSync(target, { recursive: true, force: true });
  const removedDynamicTemplates = dynamicTargets.length;

  const notFoundPage = ['+not-found.html', '+not-found/index.html'].find((candidate) =>
    existsSync(path.join(distDir, candidate)),
  );
  const notFoundTarget = path.join(distDir, '404.html');
  let notFoundSource = 'vorhandene 404.html';

  if (notFoundPage) {
    writeFileSync(notFoundTarget, readFileSync(path.join(distDir, notFoundPage)));
    notFoundSource = notFoundPage;
    rmSync(path.join(distDir, notFoundPage), { force: true });
    rmSync(path.join(distDir, '+not-found'), { recursive: true, force: true });
  } else if (!existsSync(notFoundTarget)) {
    writeFileSync(notFoundTarget, readFileSync(path.join(distDir, 'index.html')));
    notFoundSource = 'index.html (Fallback, keine +not-found Seite exportiert)';
  }

  /** @type {{ from: string; to: string }[]} */
  const converted = [];
  for (const relative of listFiles(distDir)) {
    if (!relative.endsWith('.html')) continue;
    if (relative === 'index.html' || relative === '404.html') continue;
    if (relative.startsWith('_expo/')) continue;
    if (relative.endsWith('/index.html')) continue; // already directory-style

    const source = path.join(distDir, relative);
    const targetRelative = `${relative.slice(0, -'.html'.length)}/index.html`;
    const target = path.join(distDir, ...targetRelative.split('/'));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, readFileSync(source));
    rmSync(source, { force: true });
    converted.push({ from: relative, to: targetRelative });
  }

  // Belt and braces: also add .nojekyll in case public/.nojekyll was missing.
  writeFileSync(path.join(distDir, '.nojekyll'), '');

  return { converted, notFoundSource, removedDynamicTemplates };
}

/** Verifies the manifest, its icons and the brand assets referenced by +html. */
function verifyAssets(distDir) {
  const manifestPath = path.join(distDir, 'manifest.webmanifest');
  if (!existsSync(manifestPath)) {
    fail('dist/manifest.webmanifest fehlt – public/manifest.webmanifest wurde nicht exportiert.');
  }

  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    fail(`dist/manifest.webmanifest ist kein gültiges JSON: ${error.message}`);
  }

  if (!Array.isArray(manifest.icons) || manifest.icons.length === 0) {
    fail('manifest.webmanifest enthält keine icons.');
  }
  if (manifest.start_url !== './' || manifest.scope !== './') {
    fail('manifest.webmanifest: start_url und scope müssen relativ ("./") sein.');
  }
  if (
    manifest.icons.some(
      (icon) =>
        typeof icon.src !== 'string' || /^[a-z]+:|\/\//i.test(icon.src) || icon.src.startsWith('/'),
    )
  ) {
    fail('manifest.webmanifest: icon.src müssen relative URLs sein.');
  }

  for (const icon of manifest.icons) {
    const iconFile = path.join(distDir, ...icon.src.split('/'));
    if (!existsSync(iconFile)) fail(`Manifest-Icon fehlt im Export: ${icon.src}`);
    if (icon.type === 'image/png' && /^\d+x\d+$/.test(icon.sizes ?? '')) {
      const [width, height] = icon.sizes.split('x').map(Number);
      const actual = readPngSize(iconFile);
      if (!actual) fail(`Manifest-Icon ist kein gültiges PNG: ${icon.src}`);
      if (actual.width !== width || actual.height !== height) {
        fail(
          `Manifest-Icon ${icon.src}: sizes sagt ${width}x${height}, die Datei ist aber ${actual.width}x${actual.height}.`,
        );
      }
    }
  }

  const requiredAssets = [
    'index.html',
    '404.html',
    'manifest.webmanifest',
    'favicon.ico',
    'og-image.png',
    'icons/favicon-16.png',
    'icons/favicon-32.png',
    'icons/apple-touch-icon-180.png',
    'robots.txt',
  ];
  for (const asset of requiredAssets) {
    if (!existsSync(path.join(distDir, ...asset.split('/')))) {
      fail(`Erwartete Datei fehlt im Export: dist/${asset}`);
    }
  }

  const ogImage = readPngSize(path.join(distDir, 'og-image.png'));
  if (!ogImage || ogImage.width !== 1200 || ogImage.height !== 630) {
    fail('dist/og-image.png muss ein 1200x630 PNG sein (Open Graph).');
  }

  return manifest;
}

/** Collects every file to precache, with the URL it is requested under. */
function collectPrecache(distDir) {
  const files = listFiles(distDir).filter((relative) => {
    if (EXCLUDED_FILES.has(relative)) return false;
    if (EXCLUDED_PREFIXES.some((prefix) => relative.startsWith(prefix))) return false;
    if (EXCLUDED_EXTENSIONS.has(path.posix.extname(relative).toLowerCase())) return false;
    // Root dotfiles (.nojekyll, .DS_Store, ...) are not served as app assets.
    // Dot-directories deeper in the tree are legitimate: Expo emits the bundled
    // fonts and imported images under assets/node_modules/.pnpm/… .
    if (path.posix.basename(relative).startsWith('.')) return false;
    return true;
  });

  const priority = (relative) => {
    if (relative === 'index.html') return 0;
    if (relative.endsWith('/index.html')) return 1;
    if (relative === '404.html') return 2;
    return 3;
  };
  files.sort((a, b) => priority(a) - priority(b) || a.localeCompare(b));

  const fileEntries = files.map((relative) => {
    let url;
    if (relative === 'index.html') {
      url = `${BASE_PATH}/`;
    } else if (relative.endsWith('/index.html')) {
      const directory = relative.slice(0, -'index.html'.length);
      url = `${BASE_PATH}/${encodeRelativePath(directory)}`;
    } else {
      url = `${BASE_PATH}/${encodeRelativePath(relative)}`;
    }
    return {
      relative,
      absolute: path.join(distDir, ...relative.split('/')),
      url,
      size: statSync(path.join(distDir, ...relative.split('/'))).size,
    };
  });

  // Browsers may normalize "[" / "]" in a URL path to %5B / %5D. The async
  // route chunk is referenced literally by Expo's loader, so make sure both
  // spellings resolve from the cache on every browser.
  const entries = [];
  for (const entry of fileEntries) {
    entries.push(entry);
    if (entry.url.includes('[') || entry.url.includes(']')) {
      const encodedUrl = entry.url.replace(/\[/g, '%5B').replace(/\]/g, '%5D');
      if (encodedUrl !== entry.url) entries.push({ ...entry, url: encodedUrl });
    }
  }

  // Validate every URL before it ends up in the service worker.
  const seen = new Set();
  for (const entry of entries) {
    if (!entry.url.startsWith(`${BASE_PATH}/`)) {
      fail(`Precache-URL liegt außerhalb des Base-Path "${BASE_PATH}": ${entry.url}`);
    }
    if (seen.has(entry.url)) fail(`Doppelte Precache-URL: ${entry.url}`);
    seen.add(entry.url);
    if (!existsSync(entry.absolute)) fail(`Precache-Datei fehlt: ${entry.relative}`);
    let urlPath;
    try {
      urlPath = decodeURIComponent(new URL(entry.url, 'https://example.invalid').pathname);
    } catch {
      fail(`Ungültige Precache-URL: ${entry.url}`);
    }
    let mapped = urlPath.slice(BASE_PATH.length);
    if (mapped === '' || mapped === '/') mapped = '/index.html';
    else if (mapped.endsWith('/')) mapped += 'index.html';
    const expected = path.join(distDir, ...mapped.split('/').filter(Boolean));
    if (!existsSync(expected)) {
      fail(`Precache-URL ${entry.url} zeigt auf keine Datei im Export (${mapped}).`);
    }
  }

  return entries;
}

/** Ensures the PWA head tags and the service worker registration shipped. */
function verifyExportedHtml(distDir, routeFiles) {
  const htmlFiles = listFiles(distDir).filter((relative) => relative.endsWith('.html'));
  if (htmlFiles.length === 0) fail('Keine HTML-Seiten im Export gefunden.');

  for (const relative of htmlFiles) {
    const html = readFileSync(path.join(distDir, ...relative.split('/')), 'utf8');
    const failures = [];
    if (!/<html[^>]*\blang="de"/i.test(html)) failures.push('lang="de"');
    if (!html.includes(`${BASE_PATH}/manifest.webmanifest`)) failures.push('manifest-Link');
    if (!html.includes('name="theme-color"')) failures.push('theme-color');
    if (!html.includes(`${BASE_PATH}/og-image.png`)) failures.push('og:image');
    if (!html.includes('sternenklang-sw-registration')) failures.push('SW-Registrierung');
    if (!html.includes('sternenklang-global-css')) failures.push('globales CSS');
    if (failures.length > 0) {
      fail(`Exportierte Seite ${relative} ist unvollständig (${failures.join(', ')}).`);
    }
  }

  const indexHtml = readFileSync(path.join(distDir, 'index.html'), 'utf8');
  if (indexHtml.includes('/_expo/') && BASE_PATH && !indexHtml.includes(`${BASE_PATH}/_expo/`)) {
    fail(`index.html referenziert _expo ohne Base-Path "${BASE_PATH}".`);
  }
  if (routeFiles.length === 0) {
    fail('Keine Liedseiten (lied/*/index.html) exportiert – generateStaticParams prüfen.');
  }
}

function buildServiceWorker(distDir, entries, convertedCount) {
  if (!existsSync(SW_TEMPLATE_PATH)) fail(`SW-Template fehlt: ${SW_TEMPLATE_PATH}`);
  const template = readFileSync(SW_TEMPLATE_PATH, 'utf8');
  const tokens = ['__BUILD_ID__', '__CACHE_HASH__', '__BASE_PATH__', '__PRECACHE_URLS__'];
  for (const token of tokens) {
    if (!template.includes(token)) fail(`SW-Template enthält den Platzhalter ${token} nicht.`);
  }

  // Content-hash every precached file plus the template and the base path, so
  // any deploy that changes content (or the worker logic) gets a new cache.
  const hash = createHash('sha256');
  hash.update('sternenklang-pwa-v1\n');
  hash.update(template);
  hash.update(`\nbase:${BASE_PATH}\n`);
  let totalBytes = 0;
  for (const entry of entries) {
    hash.update(`\n${entry.url}\n`);
    hash.update(readFileSync(entry.absolute));
    totalBytes += entry.size;
  }
  const buildId = hash.digest('hex').slice(0, 12);
  const urls = entries.map((entry) => entry.url);

  let sw = template
    .replaceAll('__BUILD_ID__', buildId)
    .replaceAll('__CACHE_HASH__', buildId)
    .replaceAll('__BASE_PATH__', BASE_PATH)
    .replaceAll('__PRECACHE_URLS__', JSON.stringify(urls, null, 2));
  if (/__[A-Z][A-Z0-9_]*__/.test(sw)) fail('SW enthält nicht ersetzte Platzhalter.');
  // Parse-only syntax check (never executes the worker code).
  try {
    new Function(sw);
  } catch (error) {
    fail(`Generierter Service Worker ist syntaktisch ungültig: ${error.message}`);
  }

  const swPath = path.join(distDir, 'sw.js');
  writeFileSync(swPath, sw);

  return { buildId, urls, totalBytes, swSize: Buffer.byteLength(sw) };
}

function main() {
  const distArg = process.argv[2];
  const distDir = path.resolve(distArg ?? path.join(PROJECT_ROOT, 'dist'));

  if (!existsSync(path.join(distDir, 'index.html'))) {
    fail(
      `Kein Export gefunden: ${path.join(distDir, 'index.html')} fehlt. Zuerst "expo export --platform web" ausführen.`,
    );
  }
  log(`Export: ${distDir}`);
  log(`Base-Path: ${BASE_PATH || '(Wurzelverzeichnis)'}`);

  const { converted, notFoundSource, removedDynamicTemplates } = normalizeRoutes(distDir);
  log(`${converted.length} HTML-Route(n) auf Verzeichnis-URLs umgestellt.`);
  if (removedDynamicTemplates > 0) {
    log(`${removedDynamicTemplates} dynamische Platzhalter-Seite(n) (z. B. lied/[id]) entfernt.`);
  }
  if (converted.length > 0) {
    const sample = converted.slice(0, 3).map(({ from, to }) => `${from} -> ${to}`);
    log(`  z. B. ${sample.join(' | ')}${converted.length > 3 ? ' | …' : ''}`);
  }
  log(`404.html: ${notFoundSource}`);
  log('.nojekyll gesetzt.');

  verifyAssets(distDir);

  const entries = collectPrecache(distDir);
  const routeFiles = entries.filter(
    (entry) => entry.relative.startsWith('lied/') && entry.relative.endsWith('/index.html'),
  );
  if (routeFiles.length === 0) {
    fail('Keine Liedseiten (lied/*/index.html) exportiert – generateStaticParams prüfen.');
  }
  verifyExportedHtml(distDir, routeFiles);

  const { buildId, urls, totalBytes, swSize } = buildServiceWorker(
    distDir,
    entries,
    converted.length,
  );
  log(
    `Precache: ${urls.length} URLs (${routeFiles.length} Liedseiten), ${formatBytes(totalBytes)}.`,
  );
  log(
    `Service Worker: dist/sw.js (${formatBytes(swSize)}), Build ${buildId}, Cache sternenklang-${buildId}.`,
  );
  log('Fertig.');
}

if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith('postexport-web.mjs')
) {
  try {
    main();
  } catch (error) {
    fail(error instanceof Error ? (error.stack ?? error.message) : String(error));
  }
}
