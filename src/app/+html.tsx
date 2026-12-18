import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import { isValidElement, type ReactNode, type PropsWithChildren } from 'react';

/**
 * Root HTML document for the statically exported web app (SDK 58+).
 *
 * This component runs only in Node during static rendering (and in the dev
 * server's server renderer). It must not touch browser APIs. `headNodes`
 * carries the per-route metadata (title, description) plus React Native Web's
 * generated styles; `bodyNodes` carries fonts and the hydration scripts, so
 * both have to be rendered for the app to hydrate correctly.
 */

type RootProps = PropsWithChildren<{
  /** Route pathname without the deploy base path, e.g. "/" or "/lied/stille-nacht". */
  pathname?: string;
}>;

const DEFAULT_TITLE = 'Sternenklang – Weihnachtslieder zum Mitsingen';
const DEFAULT_DESCRIPTION =
  '20 bekannte deutsche Weihnachtslieder mit vollständigen Texten – offline lesen, mitsingen und teilen. Ein stilles Liederbuch für Advent und Weihnachten.';
const SITE_NAME = 'Sternenklang – Weihnachtslieder';
const OG_IMAGE_ALT =
  'Sternenklang – Weihnachtslieder zum Mitsingen: funkelnder Stern über tiefem Tannengrün.';
const LOCAL_SITE_URL = 'http://localhost:4173';
const THEME_COLOR = '#071B17';

function normalizeBasePath(value: string | undefined): string {
  const trimmed = (value ?? '').trim().replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}` : '';
}

/**
 * `EXPO_BASE_PATH` is used for hosting under a sub-path (for example a GitHub
 * Pages project site). GitHub Actions derives it from `configure-pages`.
 */
const basePath = normalizeBasePath(process.env.EXPO_BASE_PATH);

/** Prefixes a file in `public/` (or an exported asset) with the deploy base path. */
function withBasePath(path: string): string {
  return `${basePath}/${path.replace(/^\/+/, '')}`;
}

/**
 * Resolves the public site root (origin + optional base path).
 * `EXPO_PUBLIC_SITE_URL` may be the full public URL (including the base path,
 * as emitted by `actions/configure-pages` -> `base_url`) or only the origin.
 */
function resolveSiteRoot(rawValue: string | undefined): string {
  const raw = (rawValue ?? '').trim().replace(/\/+$/g, '');
  if (!raw) return `${LOCAL_SITE_URL}${basePath}`;
  try {
    const parsed = new URL(raw);
    const rawPath = parsed.pathname.replace(/\/+$/g, '');
    if (rawPath === '' || rawPath === basePath) return `${parsed.origin}${basePath}`;
    return `${parsed.origin}${rawPath}${basePath}`;
  } catch {
    return `${raw}${basePath}`;
  }
}

const siteRoot = resolveSiteRoot(process.env.EXPO_PUBLIC_SITE_URL);
const ogImageUrl = `${siteRoot}/og-image.png`;
const enableServiceWorker =
  process.env.NODE_ENV !== 'development' && process.env.EXPO_PUBLIC_PWA_SW !== 'false';

/** Normalizes the route pathname to the canonical, directory-style URL path. */
function resolveCanonicalPath(pathname: string | undefined): string | undefined {
  if (!pathname) return undefined;
  let path = pathname.split(/[?#]/, 1)[0] || '/';
  if (basePath && (path === basePath || path.startsWith(`${basePath}/`))) {
    path = path.slice(basePath.length) || '/';
  }
  if (!path.startsWith('/')) path = `/${path}`;
  // The not-found page is exported as 404.html and must never be canonical.
  if (path.includes('not-found') || path === '/404' || path === '/404.html') return undefined;
  if (path === '/index' || path === '/index.html') return '/';
  return path.endsWith('/') ? path : `${path}/`;
}

type HeadSummary = {
  title?: string;
  description?: string;
  meta: Set<string>;
  hasCanonical: boolean;
};

function textContent(value: ReactNode): string | undefined {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    return value.map(textContent).filter(Boolean).join('');
  }
  return undefined;
}

/**
 * Inspects the metadata nodes generated from the route's `generateMetadata()`
 * so the fallback tags (and the social preview tags) never duplicate what the
 * route already provides.
 */
function summarizeHeadNodes(nodes: ReactNode): HeadSummary {
  const meta = new Set<string>();
  let title: string | undefined;
  let description: string | undefined;
  let hasCanonical = false;

  const visit = (node: ReactNode): void => {
    if (node === null || node === undefined || typeof node === 'boolean') return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!isValidElement(node)) return;
    const props = node.props as Record<string, unknown>;
    if (node.type === 'title') {
      const text = textContent(props.children as ReactNode);
      if (text) title = text;
    } else if (node.type === 'meta') {
      const property =
        typeof props.property === 'string' ? props.property.toLowerCase() : undefined;
      const name = typeof props.name === 'string' ? props.name.toLowerCase() : undefined;
      if (property) meta.add(property);
      if (name) meta.add(name);
      if (name === 'description' && typeof props.content === 'string') description = props.content;
    } else if (node.type === 'link' && props.rel === 'canonical') {
      hasCanonical = true;
    }
    if (props.children !== undefined && node.type !== 'style' && node.type !== 'script') {
      visit(props.children as ReactNode);
    }
  };

  visit(nodes);
  return { title, description, meta, hasCanonical };
}

const SERVICE_WORKER_SCRIPT = (() => {
  const swUrl = `${basePath}/sw.js`;
  const scope = `${basePath}/`;
  return [
    '(function () {',
    "  if (!('serviceWorker' in navigator)) return;",
    `  var swUrl = ${JSON.stringify(swUrl)};`,
    `  var scope = ${JSON.stringify(scope)};`,
    '  function register() {',
    '    navigator.serviceWorker',
    '      .register(swUrl, { scope: scope, updateViaCache: "none" })',
    '      .catch(function (error) {',
    '        if (typeof console !== "undefined" && console.warn) {',
    '          console.warn("[Sternenklang] Service Worker konnte nicht registriert werden.", error);',
    '        }',
    '      });',
    '  }',
    '  if (document.readyState === "complete") register();',
    '  else window.addEventListener("load", register, { once: true });',
    '})();',
  ].join('\n');
})();

/**
 * Global CSS. Imported here via a plain <style> element because global CSS
 * imports are not supported in +html.tsx. It must be emitted BEFORE
 * `headNodes`: React hydrates the streamed document and extra nodes placed
 * after Expo's generated style/hydration nodes trigger a hydration mismatch
 * (React error #418). For the same reason the service worker registration
 * script below is rendered before `{bodyNodes}`. The body reset from
 * <ScrollViewStyleReset /> (height: 100%, body overflow hidden) is left
 * untouched: screens scroll inside their own ScrollView.
 */
const GLOBAL_CSS = `
html {
  background-color: ${THEME_COLOR};
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
  -webkit-tap-highlight-color: rgba(231, 183, 92, 0.18);
  scrollbar-width: thin;
  scrollbar-color: rgba(231, 183, 92, 0.6) rgba(7, 27, 23, 0.25);
}
body {
  margin: 0;
  background-color: ${THEME_COLOR};
  color: #FAF4E6;
  font-family: 'DMSans_400Regular', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}
#root {
  min-height: 100%;
  background-color: ${THEME_COLOR};
}
::selection {
  background-color: #E7B75C;
  color: #071B17;
}
a, button, [role='button'], [role='link'], [role='tab'], [role='menuitem'] {
  cursor: pointer;
}
a {
  color: inherit;
}
:focus-visible {
  outline: 2px solid #E7B75C;
  outline-offset: 2px;
}
input:focus, textarea:focus, select:focus {
  outline: none;
}
input:focus-visible, textarea:focus-visible, select:focus-visible {
  outline: 2px solid #E7B75C;
  outline-offset: 2px;
}
::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background-color: rgba(231, 183, 92, 0.5);
  border: 2px solid transparent;
  border-radius: 999px;
  background-clip: content-box;
}
::-webkit-scrollbar-thumb:hover {
  background-color: rgba(231, 183, 92, 0.78);
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    scroll-behavior: auto !important;
  }
}
`;

export default function Root({ children, pathname }: RootProps) {
  const { bodyAttributes, bodyNodes, headNodes, htmlAttributes } = useServerDocumentContext();
  const summary = summarizeHeadNodes(headNodes);
  const pageTitle = summary.title ?? DEFAULT_TITLE;
  const pageDescription = summary.description ?? DEFAULT_DESCRIPTION;
  const canonicalPath = resolveCanonicalPath(pathname);
  const canonicalUrl = canonicalPath ? `${siteRoot}${canonicalPath}` : undefined;
  const hasTitle = Boolean(summary.title);
  const hasDescription = Boolean(summary.description);
  const has = (key: string) => summary.meta.has(key.toLowerCase());

  const { lang: _language, ...restHtmlAttributes } = htmlAttributes ?? {};

  return (
    <html lang="de" {...restHtmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no"
        />

        {/* Keeps body scrolling disabled so inner ScrollViews behave like native. */}
        <ScrollViewStyleReset />

        {!hasTitle && <title>{DEFAULT_TITLE}</title>}
        {!hasDescription && <meta name="description" content={DEFAULT_DESCRIPTION} />}

        <meta name="application-name" content="Sternenklang" />
        <meta name="theme-color" content={THEME_COLOR} />
        <meta name="color-scheme" content="dark light" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Sternenklang" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />

        <link rel="manifest" href={withBasePath('manifest.webmanifest')} />
        <link rel="icon" href={withBasePath('favicon.ico')} sizes="any" />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href={withBasePath('icons/favicon-32.png')}
        />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href={withBasePath('icons/favicon-16.png')}
        />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href={withBasePath('icons/apple-touch-icon-180.png')}
        />

        {canonicalUrl && !summary.hasCanonical && <link rel="canonical" href={canonicalUrl} />}

        {!has('og:type') && <meta property="og:type" content="website" />}
        {!has('og:site_name') && <meta property="og:site_name" content={SITE_NAME} />}
        {!has('og:locale') && <meta property="og:locale" content="de_DE" />}
        {!has('og:title') && <meta property="og:title" content={pageTitle} />}
        {!has('og:description') && <meta property="og:description" content={pageDescription} />}
        {canonicalUrl && !has('og:url') && <meta property="og:url" content={canonicalUrl} />}
        {!has('og:image') && <meta property="og:image" content={ogImageUrl} />}
        {!has('og:image') && <meta property="og:image:type" content="image/png" />}
        {!has('og:image') && <meta property="og:image:width" content="1200" />}
        {!has('og:image') && <meta property="og:image:height" content="630" />}
        {!has('og:image') && <meta property="og:image:alt" content={OG_IMAGE_ALT} />}

        {!has('twitter:card') && <meta name="twitter:card" content="summary_large_image" />}
        {!has('twitter:title') && <meta name="twitter:title" content={pageTitle} />}
        {!has('twitter:description') && (
          <meta name="twitter:description" content={pageDescription} />
        )}
        {!has('twitter:image') && <meta name="twitter:image" content={ogImageUrl} />}
        {!has('twitter:image') && <meta name="twitter:image:alt" content={OG_IMAGE_ALT} />}

        <style id="sternenklang-global-css" dangerouslySetInnerHTML={{ __html: GLOBAL_CSS }} />

        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {enableServiceWorker && (
          <script
            id="sternenklang-sw-registration"
            dangerouslySetInnerHTML={{ __html: SERVICE_WORKER_SCRIPT }}
          />
        )}
        {bodyNodes}
      </body>
    </html>
  );
}
