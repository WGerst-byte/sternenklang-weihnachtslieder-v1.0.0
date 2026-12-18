#!/usr/bin/env node
/**
 * Zero-dependency static server for local QA of the exported PWA.
 *
 * It intentionally mirrors how GitHub Pages serves the exported `dist/`
 * directory, so what you test locally is what gets deployed:
 *
 *   - `/` and `/dir/` are served from `index.html` inside that directory.
 *   - Extensionless URLs such as `/lied/stille-nacht` redirect (301) to the
 *     directory-style URL `/lied/stille-nacht/`, just like GitHub Pages does
 *     for a directory containing `index.html`.
 *   - Unknown URLs return `404.html` (when present) with status 404.
 *   - `sw.js` and HTML documents are never cached by the browser during QA.
 *
 * Usage:
 *   node scripts/serve-web.mjs [directory] [--port 4173] [--host 127.0.0.1]
 *                              [--base-path /weihnachtslieder-app] [--verbose]
 *
 * `directory` defaults to `dist` (relative to the current working directory).
 * `PORT` (or `--port`) defaults to 4173. `--base-path` (or `SERVE_BASE_PATH`)
 * mounts the export under a sub-path for testing sub-path builds; leave it
 * empty (the default) for a build made with `EXPO_BASE_PATH=""`.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_PORT = 4173;
const DEFAULT_HOST = '127.0.0.1';

/** @type {Record<string, string>} */
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
};

function normalizeBasePath(value) {
  const trimmed = String(value ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}` : '';
}

/**
 * @param {string} filePath
 * @returns {string}
 */
function contentTypeFor(filePath) {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
}

/**
 * Resolves a URL pathname (relative to the site root) to a file inside `root`.
 * Returns a redirect target for directory-style clean URLs, or null when the
 * path cannot be served. An empty/missing result is signalled separately.
 *
 * @param {string} root absolute path of the exported site directory
 * @param {string} pathname URL pathname relative to the site root (starts with "/")
 * @param {string} search query string including the leading "?" (or "")
 * @returns {{ kind: 'file'; filePath: string; status: number } | { kind: 'redirect'; location: string } | { kind: 'missing' }}
 */
function resolveRequest(root, pathname, search) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return { kind: 'missing' };
  }
  // Reject NUL bytes and backslashes outright; both are never valid here.
  if (decoded.includes('\0') || decoded.includes('\\')) return { kind: 'missing' };

  const relative = decoded.replace(/^\/+/, '');
  const segments = relative.split('/');
  // Never traverse above the export directory.
  if (segments.some((segment) => segment === '..' || segment === '.')) return { kind: 'missing' };

  const candidatePath = (value) => {
    const resolved = path.resolve(root, value);
    if (resolved !== root && !resolved.startsWith(root + path.sep)) return null;
    return resolved;
  };

  const isFile = (filePath) => {
    if (!filePath) return false;
    try {
      return statSync(filePath).isFile();
    } catch {
      return false;
    }
  };

  if (relative === '' || relative.endsWith('/')) {
    const index = candidatePath(`${relative}index.html`);
    if (isFile(index)) return { kind: 'file', filePath: index, status: 200 };
    return { kind: 'missing' };
  }

  const hasExtension = path.posix.extname(relative) !== '';
  if (hasExtension) {
    const direct = candidatePath(relative);
    if (isFile(direct)) {
      const is404 = decoded === '/404.html';
      return { kind: 'file', filePath: direct, status: is404 ? 404 : 200 };
    }
    return { kind: 'missing' };
  }

  // Extensionless URL: prefer the directory index (GitHub Pages style)...
  const directoryIndex = candidatePath(`${relative}/index.html`);
  if (isFile(directoryIndex)) {
    return { kind: 'redirect', location: `${pathname}/${search}` };
  }

  // ...then a sibling `<route>.html` file, for exports that were not normalized.
  const siblingHtml = candidatePath(`${relative}.html`);
  if (isFile(siblingHtml)) return { kind: 'file', filePath: siblingHtml, status: 200 };

  // ...and finally an exact extensionless file, should one ever exist.
  const exact = candidatePath(relative);
  if (isFile(exact)) return { kind: 'file', filePath: exact, status: 200 };

  return { kind: 'missing' };
}

/**
 * Creates (but does not start) the static HTTP server.
 *
 * @param {{ root?: string; basePath?: string; verbose?: boolean }} [options]
 */
export function createStaticServer(options = {}) {
  const root = path.resolve(options.root ?? 'dist');
  const basePath = normalizeBasePath(options.basePath);
  const verbose = Boolean(options.verbose);

  if (!existsSync(root) || !statSync(root).isDirectory()) {
    throw new Error(`Static export directory not found: ${root}. Run "pnpm build:web" first.`);
  }

  const notFoundFile = path.join(root, '404.html');

  /** @param {import('node:http').ServerResponse} res */
  const sendNotFound = (res, method) => {
    const headers = {
      'Cache-Control': 'no-cache, max-age=0, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    };
    if (existsSync(notFoundFile)) {
      const body = createReadStream(notFoundFile);
      res.writeHead(404, { ...headers, 'Content-Type': 'text/html; charset=utf-8' });
      if (method === 'HEAD') {
        res.end();
        return;
      }
      body.on('error', () => res.end());
      body.pipe(res);
      return;
    }
    res.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(method === 'HEAD' ? undefined : '404 – Nicht gefunden\n');
  };

  return createServer((req, res) => {
    const method = req.method ?? 'GET';
    const startedAt = Date.now();
    const finish = () => {
      if (verbose) {
        console.log(`${method} ${req.url} -> ${res.statusCode} (${Date.now() - startedAt} ms)`);
      }
    };
    res.on('finish', finish);

    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed\n');
      return;
    }

    let url;
    try {
      url = new URL(req.url ?? '/', 'http://localhost');
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request\n');
      return;
    }

    let pathname = url.pathname.replace(/\/{2,}/g, '/');
    if (basePath) {
      if (pathname === '/') {
        res.writeHead(302, { Location: `${basePath}/${url.search}`, 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      if (pathname === basePath) {
        res.writeHead(301, { Location: `${basePath}/${url.search}`, 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      if (!pathname.startsWith(`${basePath}/`)) {
        sendNotFound(res, method);
        return;
      }
      pathname = pathname.slice(basePath.length) || '/';
    }

    const result = resolveRequest(root, pathname, url.search);
    if (result.kind === 'missing') {
      sendNotFound(res, method);
      return;
    }
    if (result.kind === 'redirect') {
      // `resolveRequest` works on the path relative to the mounted base path;
      // re-attach the base path so the redirect stays inside the sub-path
      // (GitHub Pages likewise redirects `/repo/lied/id` -> `/repo/lied/id/`).
      const location = `${basePath}${result.location}`;
      res.writeHead(301, {
        Location: location,
        'Cache-Control': 'no-store',
        'Content-Type': 'text/plain; charset=utf-8',
      });
      res.end(method === 'HEAD' ? undefined : `Redirecting to ${location}\n`);
      return;
    }

    const { filePath, status } = result;
    const extension = path.extname(filePath).toLowerCase();
    let cacheControl = 'public, max-age=3600';
    if (extension === '.html') cacheControl = 'no-cache, max-age=0, must-revalidate';
    else if (path.basename(filePath) === 'sw.js')
      cacheControl = 'no-store, no-cache, max-age=0, must-revalidate';

    let size = 0;
    try {
      size = statSync(filePath).size;
    } catch {
      sendNotFound(res, method);
      return;
    }

    res.writeHead(status, {
      'Content-Type': contentTypeFor(filePath),
      'Content-Length': size,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    if (method === 'HEAD') {
      res.end();
      return;
    }
    const stream = createReadStream(filePath);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  });
}

function parseArgs(argv) {
  /** @type {{ directory?: string; port?: number; host?: string; basePath?: string; verbose?: boolean }} */
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--verbose' || token === '-v') {
      args.verbose = true;
    } else if (token === '--port' || token === '-p') {
      args.port = Number(argv[++index]);
    } else if (token === '--host') {
      args.host = argv[++index];
    } else if (token === '--base-path') {
      args.basePath = argv[++index] ?? '';
    } else if (token === '--help' || token === '-h') {
      console.log(
        [
          'Usage: node scripts/serve-web.mjs [directory] [options]',
          '',
          'Options:',
          '  --port, -p <port>       Port to listen on (default: PORT or 4173)',
          '  --host <host>           Host to bind (default: 127.0.0.1)',
          '  --base-path <path>      Serve the export under this sub-path (e.g. /weihnachtslieder-app)',
          '  --verbose, -v           Log every request',
          '  --help, -h              Show this help',
        ].join('\n'),
      );
      process.exit(0);
    } else if (!token.startsWith('-') && args.directory === undefined) {
      args.directory = token;
    } else {
      console.error(`Unknown argument: ${token}`);
      process.exit(2);
    }
  }
  return args;
}

const isMainModule =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  const cli = parseArgs(process.argv.slice(2));
  const root = path.resolve(cli.directory ?? 'dist');
  const port = Number(process.env.PORT ?? cli.port ?? DEFAULT_PORT);
  const host = cli.host ?? process.env.HOST ?? DEFAULT_HOST;
  const basePath = normalizeBasePath(cli.basePath ?? process.env.SERVE_BASE_PATH ?? '');
  const verbose = cli.verbose || process.env.SERVE_LOG === '1';

  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error(`Invalid port: ${port}`);
    process.exit(2);
  }

  try {
    const server = createStaticServer({ root, basePath, verbose });
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${port} is already in use. Try --port <other> or PORT=<other>.`);
      } else {
        console.error('Static server error:', error);
      }
      process.exit(1);
    });
    server.listen(port, host, () => {
      const address = server.address();
      const actualPort = typeof address === 'object' && address ? address.port : port;
      const displayHost = host === '0.0.0.0' || host === '::' ? '127.0.0.1' : host;
      console.log(
        `Sternenklang static server: http://${displayHost}:${actualPort}${basePath}/ (root: ${root})`,
      );
    });

    const shutdown = () => {
      server.close(() => process.exit(0));
      // Do not hang forever on keep-alive connections.
      setTimeout(() => process.exit(0), 1500).unref();
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

export { normalizeBasePath, fileURLToPath };
