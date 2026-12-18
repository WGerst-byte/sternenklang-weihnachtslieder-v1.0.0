/// <reference types="node" />
import { existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

/**
 * Sternenklang – End-to-End QA configuration.
 *
 * Prerequisites (the suite tests the *production* static export, not the dev server):
 *
 *   EXPO_BASE_PATH="" pnpm build:web          # writes dist/ (including sw.js + 404.html)
 *   pnpm test:e2e                             # starts `node scripts/serve-web.mjs dist` on :4173
 *
 * The webServer below starts `node scripts/serve-web.mjs dist` once and reuses an
 * already running server outside CI. Run a fresh build before the suite; the service
 * worker is versioned per build, and each Playwright test gets a clean browser context
 * (so no stale caches from earlier runs).
 *
 * Browsers: locally the installed Microsoft Edge is used through `channel: 'msedge'`
 * when present (the bundled Chromium is the CI fallback). Override with:
 *   PW_CHANNEL=chromium   -> use Playwright's bundled Chromium even on a machine with Edge
 *   PW_EXECUTABLE_PATH=…  -> explicit browser executable (wins over PW_CHANNEL)
 *   PW_BASE_URL=…         -> test against an already running deployment
 *   PW_WORKERS=n          -> override the worker count
 *
 * Projects:
 *   mobile  – 390×844, isMobile + hasTouch (Chromium/Edge mobile emulation)
 *   desktop – 1440×1000
 *
 * Request-level / SW-offline / viewport-matrix / 20-song content sweeps only run in the
 * desktop project (they set their own viewports and would otherwise be duplicated); all
 * interactive home, detail, a11y and visual checks run in both projects.
 */

const PORT = Number(process.env.PORT ?? 4173);
const BASE_URL = process.env.PW_BASE_URL ?? `http://127.0.0.1:${PORT}`;
const IS_CI = Boolean(process.env.CI);
const ROOT_DIR = __dirname;
const DIST_INDEX = path.join(ROOT_DIR, 'dist', 'index.html');
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

function resolveLaunchOptions(): { channel?: 'msedge'; executablePath?: string } {
  const executablePath = process.env.PW_EXECUTABLE_PATH;
  if (executablePath) return { executablePath };

  const channel = process.env.PW_CHANNEL?.trim();
  if (channel === 'msedge') return { channel: 'msedge' };
  if (channel === 'chromium') return {};
  if (channel) throw new Error(`Unsupported PW_CHANNEL="${channel}". Use "msedge" or "chromium".`);

  // Local default: Microsoft Edge is installed on the QA machine; CI falls back to bundled Chromium.
  return !IS_CI && existsSync(EDGE_PATH) ? { channel: 'msedge' } : {};
}

const launchOptions = resolveLaunchOptions();

const DESKTOP_ONLY_SPECS = [
  '**/metadata.spec.ts',
  '**/pwa.spec.ts',
  '**/content.spec.ts',
  '**/responsive.spec.ts',
];

// Fail fast with a clear instruction instead of a cryptic webServer timeout.
if (!existsSync(DIST_INDEX) && !process.env.PW_BASE_URL) {
  throw new Error(
    'dist/index.html was not found. Build the production export first:\n' +
      '  EXPO_BASE_PATH="" pnpm build:web\n' +
      'then run `pnpm test:e2e` from the project root.',
  );
}

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './tests/artifacts/qa/test-results',
  fullyParallel: true,
  forbidOnly: IS_CI,
  retries: IS_CI ? 2 : 0,
  // Each Edge context loads a ~5 MB bundle + 9 fonts; 2–3 workers keep the run fast and
  // avoid the resource starvation/timeouts that 6+ parallel Edge instances caused locally.
  workers: process.env.PW_WORKERS ? Number(process.env.PW_WORKERS) : IS_CI ? 2 : 3,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: './tests/artifacts/qa/playwright-report', open: 'never' }],
    ['json', { outputFile: './tests/artifacts/qa/results.json' }],
  ],
  use: {
    baseURL: BASE_URL,
    locale: 'de-DE',
    timezoneId: 'Europe/Vienna',
    // The PWA precaches ~104 files / 12.6 MB on every page load. Ordinary UI,
    // accessibility and visual tests do not need that and would each pay for a
    // full precache in their fresh context, so the worker is blocked there.
    // The dedicated pwa.spec.ts opts back in with `serviceWorkers: 'allow'`.
    serviceWorkers: 'block',
    launchOptions,
    actionTimeout: 12_000,
    navigationTimeout: 25_000,
    // Tracing snapshots the whole DOM on every action, which makes the long
    // keyboard-tour specs several times slower locally. Capture a trace only on
    // the first CI retry; failure screenshots + error contexts are always kept.
    trace: IS_CI ? 'on-first-retry' : 'off',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  webServer: process.env.PW_BASE_URL
    ? undefined
    : {
        command: 'node scripts/serve-web.mjs dist',
        url: BASE_URL,
        reuseExistingServer: !IS_CI,
        timeout: 120_000,
        stdout: 'pipe',
        stderr: 'pipe',
      },
  projects: [
    {
      name: 'mobile',
      testIgnore: DESKTOP_ONLY_SPECS,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        screen: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
      },
    },
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 1000 },
        screen: { width: 1440, height: 1000 },
        isMobile: false,
        hasTouch: false,
        deviceScaleFactor: 1,
      },
    },
  ],
});
