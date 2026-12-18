/// <reference types="node" />
import { test, expect, type APIRequestContext } from '@playwright/test';

import {
  categoryLabels,
  expectedSongTitle,
  songs,
  type Song,
} from './helpers/content';

const HOME_TITLE = 'Sternenklang – Weihnachtslieder zum Mitsingen';

function decodeEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, code: string) => {
    if (code.startsWith('#x') || code.startsWith('#X')) {
      return String.fromCodePoint(parseInt(code.slice(2), 16));
    }
    if (code.startsWith('#')) return String.fromCodePoint(parseInt(code.slice(1), 10));
    const named: Record<string, string> = {
      amp: '&',
      quot: '"',
      apos: "'",
      lt: '<',
      gt: '>',
      nbsp: '\u00a0',
      middot: '·',
      ndash: '–',
      mdash: '—',
      hellip: '…',
      auml: 'ä',
      ouml: 'ö',
      uuml: 'ü',
      Auml: 'Ä',
      Ouml: 'Ö',
      Uuml: 'Ü',
      szlig: 'ß',
      copy: '©',
    };
    return named[code] ?? match;
  });
}

function parseAttributes(tag: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  const body = tag.replace(/^<\w+/, '').replace(/\/?>$/, '');
  const pattern = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(body)) !== null) {
    attributes[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? '');
  }
  return attributes;
}

function tags(html: string, name: string): string[] {
  const pattern = new RegExp(`<${name}\\b[^>]*>`, 'gi');
  return html.match(pattern) ?? [];
}

function metaContent(html: string, key: string): string | undefined {
  for (const tag of tags(html, 'meta')) {
    const attributes = parseAttributes(tag);
    if (attributes.name === key || attributes.property === key) return attributes.content;
  }
  return undefined;
}

function metaKeys(html: string): string[] {
  return tags(html, 'meta')
    .map((tag) => parseAttributes(tag))
    .flatMap((attributes) => [attributes.name, attributes.property].filter(Boolean) as string[]);
}

function links(html: string): Record<string, string>[] {
  return tags(html, 'link').map(parseAttributes);
}

function linkByRel(html: string, rel: string): Record<string, string> | undefined {
  return links(html).find((link) => (link.rel ?? '').split(/\s+/).includes(rel));
}

function titleOf(html: string): string {
  const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return match ? decodeEntities(match[1]).trim() : '';
}

function pngSize(buffer: Buffer): { width: number; height: number } {
  expect(buffer.subarray(0, 8).toString('hex'), 'PNG signature').toBe('89504e470d0a1a0a');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function expectedDescription(song: Song): string {
  const categories = song.categories.map((category) => categoryLabels[category]).join(' · ');
  return `${song.title} (${categories}): Liedtext mit allen Strophen – offline lesen, mitsingen und teilen.`;
}

async function fetchHtml(
  request: APIRequestContext,
  path: string,
): Promise<{ status: number; html: string; contentType: string }> {
  const response = await request.get(path);
  const status = response.status();
  const html = await response.text();
  return { status, html, contentType: response.headers()['content-type'] ?? '' };
}

test.describe('metadata, Open Graph, manifest and icons', () => {
  test('home document head: German language, title, description, manifest, theme-color and social tags', async ({
    request,
    page,
    baseURL,
  }) => {
    const { status, html, contentType } = await fetchHtml(request, '/');
    expect(status).toBe(200);
    expect(contentType).toContain('text/html');
    expect(html).toMatch(/<html[^>]*\blang="de"/i);
    expect(titleOf(html)).toBe(HOME_TITLE);

    const description = metaContent(html, 'description');
    expect(description, 'home meta description').toBeTruthy();
    expect(description!.length).toBeGreaterThan(80);
    expect(description).toContain('20');
    expect(description!.toLowerCase()).toContain('weihnachtslieder');
    expect(description).not.toBe('');

    const viewport = metaContent(html, 'viewport');
    expect(viewport).toContain('width=device-width');
    expect(viewport).toContain('initial-scale=1');

    expect(metaContent(html, 'theme-color')).toBe('#071B17');
    expect(metaContent(html, 'application-name')).toBe('Sternenklang');
    expect(metaContent(html, 'apple-mobile-web-app-capable')).toBe('yes');
    expect(metaContent(html, 'apple-mobile-web-app-title')).toBe('Sternenklang');
    expect(metaContent(html, 'mobile-web-app-capable')).toBe('yes');

    // Open Graph + Twitter cards (absolute image URL; tags present once each).
    expect(metaContent(html, 'og:type')).toBe('website');
    expect(metaContent(html, 'og:title')).toBe(HOME_TITLE);
    expect(metaContent(html, 'og:description')).toBe(description);
    expect(metaContent(html, 'og:locale')).toBe('de_DE');
    expect(metaContent(html, 'og:site_name')).toContain('Sternenklang');
    const ogImage = metaContent(html, 'og:image');
    expect(ogImage, 'og:image URL').toMatch(/^https?:\/\/.+\/og-image\.png$/);
    expect(metaContent(html, 'og:image:width')).toBe('1200');
    expect(metaContent(html, 'og:image:height')).toBe('630');
    expect(metaContent(html, 'og:image:type')).toBe('image/png');
    expect(metaContent(html, 'og:image:alt')).toBeTruthy();
    expect(metaContent(html, 'twitter:card')).toBe('summary_large_image');
    expect(metaContent(html, 'twitter:title')).toBe(HOME_TITLE);
    expect(metaContent(html, 'twitter:image')).toBe(ogImage);

    // Social tags are not duplicated.
    const keys = metaKeys(html);
    for (const key of ['og:title', 'og:description', 'og:image', 'twitter:card', 'description']) {
      expect(keys.filter((entry) => entry === key).length, `${key} should appear exactly once`).toBe(
        1,
      );
    }

    // Canonical link for the home page.
    const canonical = linkByRel(html, 'canonical');
    expect(canonical, 'canonical link').toBeTruthy();
    expect(new URL(canonical!.href).pathname).toBe('/');

    // Manifest link resolves to a 200, parseable manifest with the expected fields.
    const manifestLink = linkByRel(html, 'manifest');
    expect(manifestLink, 'manifest link').toBeTruthy();
    const manifestUrl = new URL(manifestLink!.href, baseURL);
    expect(manifestUrl.pathname).toBe('/manifest.webmanifest');
    const manifestResponse = await request.get(manifestUrl.pathname);
    expect(manifestResponse.status()).toBe(200);
    const manifestText = await manifestResponse.text();
    const manifest = JSON.parse(manifestText) as {
      name: string;
      short_name: string;
      description: string;
      lang: string;
      dir: string;
      start_url: string;
      scope: string;
      display: string;
      orientation?: string;
      theme_color: string;
      background_color: string;
      icons: { src: string; sizes: string; type: string; purpose?: string }[];
    };
    expect(manifest.name).toBe('Sternenklang – Weihnachtslieder');
    expect(manifest.short_name).toBe('Sternenklang');
    expect(manifest.description.length).toBeGreaterThan(40);
    expect(manifest.lang).toBe('de');
    expect(manifest.dir).toBe('ltr');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.display).toBe('standalone');
    expect(manifest.orientation).toBe('portrait-primary');
    expect(manifest.theme_color).toBe('#071B17');
    expect(manifest.background_color).toBe('#071B17');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
    expect(manifest.icons.some((icon) => icon.sizes === '192x192' && icon.purpose === 'any')).toBe(
      true,
    );
    expect(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'any')).toBe(
      true,
    );
    expect(
      manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'maskable'),
    ).toBe(true);

    for (const icon of manifest.icons) {
      const resolved = new URL(icon.src, manifestUrl);
      const iconResponse = await request.get(resolved.pathname);
      expect(iconResponse.status(), `manifest icon ${icon.src}`).toBe(200);
      expect(iconResponse.headers()['content-type'], `icon type ${icon.src}`).toContain('image/png');
      const [width, height] = icon.sizes.split('x').map(Number);
      expect(pngSize(await iconResponse.body()), `dimensions of ${icon.src}`).toEqual({
        width,
        height,
      });
    }

    // Favicons / apple touch icon links in the document are reachable with real PNG dimensions.
    for (const size of ['16x16', '32x32']) {
      const iconLink = links(html).find(
        (link) =>
          (link.rel ?? '').split(/\s+/).includes('icon') &&
          link.type === 'image/png' &&
          link.sizes === size,
      );
      expect(iconLink, `favicon ${size} link`).toBeTruthy();
      const response = await request.get(new URL(iconLink!.href, baseURL).pathname);
      expect(response.status(), `favicon ${size}`).toBe(200);
      expect(pngSize(await response.body())).toEqual({
        width: Number(size.split('x')[0]),
        height: Number(size.split('x')[0]),
      });
    }
    const appleTouch = linkByRel(html, 'apple-touch-icon');
    expect(appleTouch?.sizes).toBe('180x180');
    const appleResponse = await request.get(new URL(appleTouch!.href, baseURL).pathname);
    expect(appleResponse.status()).toBe(200);
    expect(pngSize(await appleResponse.body())).toEqual({ width: 180, height: 180 });

    const icoLink = links(html).find(
      (link) => (link.rel ?? '').split(/\s+/).includes('icon') && (link.href ?? '').endsWith('.ico'),
    );
    expect(icoLink, 'favicon.ico link').toBeTruthy();
    const icoResponse = await request.get(new URL(icoLink!.href, baseURL).pathname);
    expect(icoResponse.status()).toBe(200);
    expect(icoResponse.headers()['content-type']).toContain('image');

    const faviconRoot = await request.get('/favicon.ico');
    expect(faviconRoot.status()).toBe(200);

    // The social preview is a real 1200×630 PNG served by the site.
    const ogPath = new URL(ogImage!).pathname;
    const ogResponse = await request.get(ogPath);
    expect(ogResponse.status(), 'og-image.png reachable').toBe(200);
    expect(ogResponse.headers()['content-type']).toContain('image/png');
    const ogBuffer = await ogResponse.body();
    expect(pngSize(ogBuffer)).toEqual({ width: 1200, height: 630 });
    expect(ogBuffer.length).toBeGreaterThan(20_000);

    // Browser-level: the live document really has lang=de and a resolved manifest link.
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      'href',
      '/manifest.webmanifest',
    );
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#071B17');
  });

  test('every song page has a unique title and description, lang=de, canonical URL and OG image', async ({
    request,
    baseURL,
  }) => {
    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();

    for (const song of songs) {
      const { status, html, contentType } = await fetchHtml(request, `/lied/${song.id}`);
      expect(status, `status for /lied/${song.id}`).toBe(200);
      expect(contentType, `content-type for /lied/${song.id}`).toContain('text/html');
      expect(html, `lang for /lied/${song.id}`).toMatch(/<html[^>]*\blang="de"/i);

      // Exact per-song title from generateMetadata().
      expect(titleOf(html), `title for ${song.id}`).toBe(expectedSongTitle(song));
      seenTitles.add(titleOf(html));

      // Description: title, all category labels and the reading/offline phrase.
      const description = metaContent(html, 'description') ?? '';
      expect(description, `description for ${song.id}`).toBe(expectedDescription(song));
      expect(description).toContain(song.title);
      for (const category of song.categories) {
        expect(description, `category label for ${song.id}`).toContain(categoryLabels[category]);
      }
      expect(description).toContain(
        'Liedtext mit allen Strophen – offline lesen, mitsingen und teilen.',
      );
      seenDescriptions.add(description);

      // Social preview mirrors the per-song metadata.
      expect(metaContent(html, 'og:title'), `og:title for ${song.id}`).toBe(titleOf(html));
      expect(metaContent(html, 'og:description'), `og:description for ${song.id}`).toBe(description);
      expect(metaContent(html, 'og:image'), `og:image for ${song.id}`).toMatch(
        /^https?:\/\/.+\/og-image\.png$/,
      );
      expect(metaContent(html, 'twitter:title'), `twitter:title for ${song.id}`).toBe(titleOf(html));

      // Canonical URL is the directory-style clean song URL.
      const canonical = linkByRel(html, 'canonical');
      expect(canonical, `canonical link for ${song.id}`).toBeTruthy();
      expect(new URL(canonical!.href).pathname, `canonical path for ${song.id}`).toBe(
        `/lied/${song.id}/`,
      );
      expect(metaContent(html, 'og:url'), `og:url for ${song.id}`).toBe(canonical!.href);

      // The manifest / theme tags are repeated on every exported page.
      expect(linkByRel(html, 'manifest')?.href).toBe('/manifest.webmanifest');
      expect(metaContent(html, 'theme-color')).toBe('#071B17');
    }

    expect(seenTitles.size, '20 unique song titles').toBe(20);
    expect(seenDescriptions.size, '20 unique song descriptions').toBe(20);
    expect(seenTitles.has(HOME_TITLE), 'song titles differ from home title').toBe(false);

    // The generic 404 page should still be a German document; it must not be canonicalised
    // as a real song page.
    const notFound = await fetchHtml(request, '/404.html');
    expect(notFound.status).toBe(404);
    expect(notFound.html).toMatch(/<html[^>]*\blang="de"/i);
    expect(linkByRel(notFound.html, 'canonical'), '404 page must not expose a canonical URL').toBeUndefined();

    // A few extra sanity checks on the home document as served next to the songs.
    const home = await fetchHtml(request, '/');
    expect(home.status).toBe(200);
    expect(metaContent(home.html, 'description')).not.toBe(
      metaContent(notFound.html, 'description') ?? '',
    );

    // Social preview serving under the base URL path used by tests.
    const ogResponse = await request.get(new URL(metaContent(home.html, 'og:image')!).pathname.replace(/^\/+/, '/'));
    expect(ogResponse.status()).toBe(200);
    expect(pngSize(await ogResponse.body())).toEqual({ width: 1200, height: 630 });
    expect(baseURL).toBeTruthy();
  });
});
