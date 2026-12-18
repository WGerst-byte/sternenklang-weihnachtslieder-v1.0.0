import { test as base, expect, type BrowserContext } from '@playwright/test';

/**
 * Shared test fixture: every test that uses `test` from here (almost all UI
 * specs) automatically fails when the page logs a console error or throws an
 * uncaught exception. The offline/PWA spec imports Playwright's base test
 * directly because failed network attempts there are expected.
 */
export const test = base.extend<{ browserErrors: string[] }>({
  browserErrors: [
    async ({ page }, use) => {
      const collected: string[] = [];
      page.on('pageerror', (error) => {
        collected.push(`pageerror: ${error.message}`);
      });
      page.on('console', (message) => {
        if (message.type() === 'error') {
          collected.push(`console.error: ${message.text()}`);
        }
      });
      await use(collected);
      // Tests that deliberately navigate to a 404 document may opt out of the
      // browser's own "Failed to load resource ... 404" console line. Every
      // other console error / page error remains a hard failure.
      const allow404 = test.info().annotations.some((entry) => entry.type === 'allow-404');
      const unexpected = allow404
        ? collected.filter(
            (entry) =>
              !/Failed to load resource: the server responded with a status of 404/.test(entry),
          )
        : collected;
      expect(unexpected, 'no console errors or uncaught page errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Clears the one-time QA preference marker so persistence is deterministic per test. */
export async function resetPrefs(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    try {
      if (!window.sessionStorage.getItem('__qa_prefs_reset')) {
        window.localStorage.removeItem('sternenklang.preferences.v1');
        window.sessionStorage.setItem('__qa_prefs_reset', '1');
      }
    } catch {
      // Storage unavailable: a fresh context is empty anyway.
    }
  });
}
