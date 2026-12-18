import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test';

import { PREFS_STORAGE_KEY, type Song } from './content';

export const HOME_SCREEN = '[data-testid="home-screen"]';
export const SONG_SCREEN = '[data-testid="song-screen"]';
export const SONG_ROWS = '[data-testid^="song-row-"]:visible';
export const ALL_SONG_ROWS = '[data-testid^="song-row-"]';

export type PersistedPrefs = { favoriteIds: string[]; lyricSize: number };

/** The currently displayed song title (previous stack screens may stay mounted but hidden). */
export function visibleSongTitle(page: Page): Locator {
  return page.locator('[data-testid="song-title"]:visible');
}

/**
 * Locator for a control on the *visible* screen. React Navigation keeps the
 * previous stack screen mounted (hidden) after a client-side push, so detail
 * testIDs such as `next-song` or `font-size-label` can exist twice in the DOM.
 */
export function visibleTestId(page: Page, testId: string): Locator {
  return page.locator(`[data-testid="${testId}"]:visible`).last();
}

/** The currently visible song screen (the top of the stack). */
export function visibleSongScope(page: Page): Locator {
  return page.locator('[data-testid="song-screen"]:visible').last();
}

/** Waits until React has hydrated the static HTML (React attaches fiber props on hydration). */
export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const candidates = Array.from(
        document.querySelectorAll('[data-testid="home-screen"], [data-testid="song-screen"]'),
      );
      return candidates.some((el) => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        const shown =
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== 'none' &&
          style.visibility !== 'hidden';
        if (!shown) return false;
        return Object.keys(el).some(
          (key) => key.startsWith('__reactFiber$') || key.startsWith('__reactProps$'),
        );
      });
    },
    undefined,
    { timeout: 20_000 },
  );
}

/** Waits for web fonts and the in-app icon images to finish loading. */
export async function waitForAssets(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((image) =>
        image.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              image.addEventListener('load', () => resolve(), { once: true });
              image.addEventListener('error', () => resolve(), { once: true });
            }),
      ),
    );
  });
}

export async function gotoHome(page: Page): Promise<void> {
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  expect(response?.status(), 'GET / status').toBe(200);
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await waitForHydration(page);
  await waitForAssets(page);
}

export async function gotoSong(page: Page, id: string): Promise<void> {
  const response = await page.goto(`/lied/${id}`, { waitUntil: 'domcontentloaded' });
  expect(response?.status(), `GET /lied/${id} status`).toBe(200);
  await expect(page.locator('[data-testid="song-screen"]:visible')).toBeVisible();
  await waitForHydration(page);
  await waitForAssets(page);
}

/**
 * Reloads the current page and waits for hydration + fonts. The static HTML is
 * visible long before React attaches its event handlers, so tests must never
 * interact with a freshly navigated/reloaded page before hydration settles.
 */
export async function reloadPage(page: Page): Promise<void> {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForHydration(page);
  await waitForAssets(page);
}

/** Browser-back navigation, then wait for the restored document to be interactive. */
export async function goBack(page: Page): Promise<void> {
  await page.goBack({ waitUntil: 'domcontentloaded' });
  await waitForHydration(page);
  await waitForAssets(page);
}

/** IDs of all currently rendered, visible song rows, in DOM order. */
export async function visibleSongIds(page: Page): Promise<string[]> {
  const testIds = await page.locator(SONG_ROWS).evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('data-testid') ?? ''),
  );
  return testIds.map((testId) => testId.replace(/^song-row-/, ''));
}

/** Asserts the exact ordered list of visible song rows (waits for the list to settle). */
export async function expectSongIds(page: Page, ids: readonly string[]): Promise<void> {
  await expect(page.locator(SONG_ROWS)).toHaveCount(ids.length);
  await expect.poll(() => visibleSongIds(page), { message: 'visible song row ids' }).toEqual(ids);
}

/** Collapsed visible text of the page (browser innerText: respects CSS and line breaks). */
export async function visiblePageText(page: Page): Promise<string> {
  return (await page.locator('body').innerText()).replace(/\s+/g, ' ').trim();
}

export async function expectPageContains(page: Page, text: string | RegExp): Promise<void> {
  if (typeof text === 'string') {
    await expect
      .poll(() => visiblePageText(page), { message: `page should contain "${text}"` })
      .toContain(text);
  } else {
    await expect
      .poll(() => visiblePageText(page), { message: `page should match ${text}` })
      .toMatch(text);
  }
}

export async function readPrefs(page: Page): Promise<PersistedPrefs | null> {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PersistedPrefs;
    } catch {
      return null;
    }
  }, PREFS_STORAGE_KEY);
}

export async function writePrefs(page: Page, prefs: PersistedPrefs): Promise<void> {
  await page.evaluate(
    ({ key, value }) => {
      window.localStorage.setItem(key, JSON.stringify(value));
    },
    { key: PREFS_STORAGE_KEY, value: prefs },
  );
}

/**
 * Adds a one-time preference reset for the first document load of a browser
 * context. A sessionStorage marker keeps preferences across reloads and
 * same-tab navigations (so persistence tests are real), while every fresh
 * Playwright context still starts with clean storage.
 */
export async function resetPrefsOnFirstLoad(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    try {
      if (!window.sessionStorage.getItem('__qa_prefs_reset')) {
        window.localStorage.removeItem('sternenklang.preferences.v1');
        window.sessionStorage.setItem('__qa_prefs_reset', '1');
      }
    } catch {
      // Storage may be unavailable; the fresh context is empty anyway.
    }
  });
}

export type ToggleState = { attribute: string; value: boolean };

/**
 * Reads the exposed toggle state of a control. React Native Web 0.21 ignores
 * `accessibilityState`, so the app mirrors it as flat ARIA (`aria-pressed` on
 * buttons, `aria-selected` on filter chips). Any of the three is accepted.
 */
export async function readToggleState(locator: Locator): Promise<ToggleState | null> {
  for (const attribute of ['aria-pressed', 'aria-selected', 'aria-checked']) {
    const raw = await locator.getAttribute(attribute);
    if (raw === 'true') return { attribute, value: true };
    if (raw === 'false') return { attribute, value: false };
  }
  return null;
}

export async function expectToggleState(
  locator: Locator,
  expected: boolean,
  message?: string,
): Promise<void> {
  const state = await readToggleState(locator);
  expect(
    state,
    message ??
      'control must expose its toggle state via aria-pressed / aria-selected / aria-checked',
  ).not.toBeNull();
  expect(state?.value, message ?? `toggle state (${state?.attribute})`).toBe(expected);
}

/** True when the control is disabled via the native attribute or aria-disabled. */
export async function isDisabled(locator: Locator): Promise<boolean> {
  const ariaDisabled = await locator.getAttribute('aria-disabled');
  const disabled = await locator.getAttribute('disabled');
  return ariaDisabled === 'true' || disabled !== null;
}

export async function expectDisabled(locator: Locator, expected: boolean): Promise<void> {
  await expect
    .poll(() => isDisabled(locator), { message: 'disabled state' })
    .toBe(expected);
}

/** Bounding boxes of every visible control with an interactive role. */
export type ControlBox = {
  testId: string;
  role: string;
  name: string;
  tag: string;
  width: number;
  height: number;
  left: number;
  top: number;
};

export async function measureInteractiveControls(page: Page): Promise<ControlBox[]> {
  return page.evaluate(() => {
    const selector = '[role="button"], [role="link"], [role="tab"], [role="checkbox"], input, a[href]';
    const seen = new Set<Element>();
    const out: {
      testId: string;
      role: string;
      name: string;
      tag: string;
      width: number;
      height: number;
      left: number;
      top: number;
    }[] = [];
    for (const element of Array.from(document.querySelectorAll(selector))) {
      if (seen.has(element)) continue;
      seen.add(element);
      if (element.closest('[aria-hidden="true"]')) continue;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (rect.width === 0 || rect.height === 0) continue;
      const html = element as HTMLElement;
      out.push({
        testId: html.getAttribute('data-testid') ?? '',
        role: html.getAttribute('role') ?? html.tagName.toLowerCase(),
        name:
          html.getAttribute('aria-label') ??
          (html.getAttribute('aria-labelledby')
            ? document
                .getElementById(html.getAttribute('aria-labelledby') ?? '')
                ?.textContent?.trim() ?? ''
            : (html.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)),
        tag: html.tagName.toLowerCase(),
        width: Math.round(rect.width * 10) / 10,
        height: Math.round(rect.height * 10) / 10,
        left: Math.round(rect.left * 10) / 10,
        top: Math.round(rect.top * 10) / 10,
      });
    }
    return out;
  });
}

export type OverflowReport = {
  viewportWidth: number;
  documentOverflow: number;
  scrollContainers: { testId: string; scrollWidth: number; clientWidth: number }[];
  textOffenders: {
    testId: string;
    text: string;
    left: number;
    right: number;
    kind: 'outside-viewport' | 'clipped';
  }[];
};

/**
 * Detects horizontal overflow and clipped text:
 *  - documentElement/body must not scroll horizontally;
 *  - vertical scroll containers must not have a horizontally overflowing child;
 *  - visible text must stay inside the viewport (unless it lives in a legible
 *    horizontal scroller such as the filter chip rail or in decorative,
 *    aria-hidden artwork) and must not be clipped by an overflow-hidden box.
 */
export async function auditHorizontalOverflow(page: Page): Promise<OverflowReport> {
  return page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    const scrollContainers: { testId: string; scrollWidth: number; clientWidth: number }[] =
      [];
    const textOffenders: {
      testId: string;
      text: string;
      left: number;
      right: number;
      kind: 'outside-viewport' | 'clipped';
    }[] = [];

    const elements = Array.from(document.querySelectorAll<HTMLElement>('body *'));
    for (const element of elements) {
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      const overflowX = style.overflowX;
      const overflowY = style.overflowY;
      const horizontalScroller = overflowX === 'auto' || overflowX === 'scroll';
      const verticalScroller = overflowY === 'auto' || overflowY === 'scroll';

      if (verticalScroller && !horizontalScroller && element.scrollWidth > element.clientWidth + 1) {
        scrollContainers.push({
          testId: element.getAttribute('data-testid') ?? element.tagName.toLowerCase(),
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth,
        });
      }

      const hasOwnText = Array.from(element.childNodes).some(
        (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim().length > 0,
      );
      if (!hasOwnText) continue;

      // Decorative text (watermarks, ornaments) is hidden from assistive tech and
      // may be intentionally bled. Real content must remain unclipped.
      if (element.closest('[aria-hidden="true"]')) continue;

      let inHorizontalScroller = false;
      for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
        const ancestorStyle = getComputedStyle(ancestor);
        if (ancestorStyle.overflowX === 'auto' || ancestorStyle.overflowX === 'scroll') {
          inHorizontalScroller = true;
          break;
        }
      }
      if (inHorizontalScroller) continue;

      const text = (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 70);
      const testId = element.getAttribute('data-testid') ?? element.tagName.toLowerCase();

      if (rect.right > viewportWidth + 1 || rect.left < -1) {
        textOffenders.push({
          testId,
          text,
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          kind: 'outside-viewport',
        });
        continue;
      }

      if (
        (overflowX === 'hidden' || overflowX === 'clip') &&
        element.scrollWidth > element.clientWidth + 1
      ) {
        textOffenders.push({
          testId,
          text,
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          kind: 'clipped',
        });
      }
    }

    return {
      viewportWidth,
      documentOverflow:
        Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - viewportWidth,
      scrollContainers,
      textOffenders,
    };
  });
}

export async function expectNoHorizontalOverflow(page: Page, label = ''): Promise<void> {
  const report = await auditHorizontalOverflow(page);
  expect(
    report.documentOverflow,
    `${label}: document must not scroll horizontally (report: ${JSON.stringify(report)})`,
  ).toBeLessThanOrEqual(1);
  expect(
    report.scrollContainers,
    `${label}: vertical scroll containers must not overflow horizontally`,
  ).toEqual([]);
  expect(
    report.textOffenders,
    `${label}: no visible text may be clipped or extend outside the viewport`,
  ).toEqual([]);
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Elements with a real keyboard focus ring: outline or a visible gold border change. */
export async function focusedElementHasVisibleIndicator(page: Page): Promise<{
  testId: string;
  outlineStyle: string;
  outlineWidth: string;
  indicator: boolean;
}> {
  return page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    if (!active) {
      return { testId: '', outlineStyle: '', outlineWidth: '', indicator: false };
    }
    const style = getComputedStyle(active);
    const outlineVisible =
      style.outlineStyle !== 'none' &&
      style.outlineStyle !== '' &&
      parseFloat(style.outlineWidth) >= 1;
    // A focused ring/border also counts when it is rendered as an overlay
    // *inside* the control (e.g. the heart) or next to the input inside the same
    // pill (the search field draws its gold ring on the surrounding paper pill).
    // Search up to two ancestor containers for such an absolutely positioned ring.
    let childIndicator = false;
    const scopes: HTMLElement[] = [active];
    if (active.parentElement) scopes.push(active.parentElement);
    if (active.parentElement?.parentElement) scopes.push(active.parentElement.parentElement);
    for (const scope of scopes) {
      for (const child of Array.from(scope.querySelectorAll<HTMLElement>('*'))) {
        const cs = getComputedStyle(child);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const rect = child.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        const bordered =
          (parseFloat(cs.borderTopWidth) >= 1 && cs.borderTopStyle !== 'none') ||
          (parseFloat(cs.borderBottomWidth) >= 1 && cs.borderBottomStyle !== 'none');
        const ring =
          bordered &&
          (cs.position === 'absolute' || cs.position === 'fixed') &&
          cs.borderColor !== 'rgba(0, 0, 0, 0)';
        if (ring) {
          childIndicator = true;
          break;
        }
      }
      if (childIndicator) break;
    }
    return {
      testId:
        active.getAttribute('data-testid') ??
        active.closest('[data-testid]')?.getAttribute('data-testid') ??
        active.tagName.toLowerCase(),
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      indicator: outlineVisible || childIndicator,
    };
  });
}

/** Returns the testID (or tag) of the currently focused element. */
export async function activeElementId(page: Page): Promise<string> {
  return page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    if (!active || active === document.body) return '';
    return (
      active.getAttribute('data-testid') ??
      active.closest('[data-testid]')?.getAttribute('data-testid') ??
      active.tagName.toLowerCase()
    );
  });
}

/** Iterates keyboard Tab stops, returning the focused element's testID (or tag) for each. */
export async function collectTabStops(page: Page, maxStops = 120): Promise<string[]> {
  const stops: string[] = [];
  for (let index = 0; index < maxStops; index += 1) {
    await page.keyboard.press('Tab');
    const id = await activeElementId(page);
    stops.push(id || '(body)');
    if (id === '' && index > 0) break;
    if (stops.length > 2 && id === stops[0] && stops.slice(0, -1).includes(id)) break;
  }
  return stops;
}

/** Asserts all required song content (title, credits, labels, notes, exact lyric line breaks). */
export async function expectSongContentRendered(page: Page, song: Song): Promise<void> {
  // Scope to the visible song screen: when navigating home → song or song → song,
  // the previous stack screen stays mounted (its "Frohe Weihnachten" footer,
  // navigation cards and labels must not leak into these assertions).
  const scope = visibleSongScope(page);

  // Heading: title, exact text and role.
  const title = scope.getByTestId('song-title');
  await expect(title).toBeVisible();
  await expect(title).toHaveText(song.title);
  expect(await title.evaluate((element) => element.getAttribute('role'))).toBe('heading');

  // Position label, e.g. "LIED 06 / 20".
  const expectedPosition = `LIED ${String(song.number).padStart(2, '0')} / 20`;
  await expectPageContains(page, expectedPosition);

  // Credits: every original label and value in the hero.
  const heroText = (await scope.getByTestId('song-hero').innerText()).replace(/\s+/g, ' ');
  for (const credit of song.credits) {
    expect(heroText, `credit label "${credit.label}" for ${song.id}`).toContain(
      credit.label.toUpperCase(),
    );
    expect(heroText, `credit value "${credit.value}" for ${song.id}`).toContain(credit.value);
  }

  // Stanza count in the lyrics header.
  const count = song.stanzas.length;
  const lyricsText = await scope.getByTestId('song-lyrics').locator('..').innerText();
  expect(lyricsText, `stanza count for ${song.id}`).toContain(
    `${count} ${count === 1 ? 'Strophe' : 'Strophen'}`,
  );

  expect(await scope.locator('[data-testid^="stanza-"][data-testid$="-lines"]').count()).toBe(count);

  // Every stanza: original label, optional note, and every lyric line exactly
  // (innerText of the single selectable lyric block preserves line breaks).
  for (let index = 0; index < song.stanzas.length; index += 1) {
    const stanza = song.stanzas[index];
    const stanzaLocator = scope.getByTestId(`stanza-${index + 1}`);
    const labelText = (await stanzaLocator.innerText()).toUpperCase();
    expect(labelText, `stanza label for ${song.id} #${index + 1}`).toContain(
      stanza.label.toUpperCase(),
    );

    if (stanza.note) {
      await expect(scope.getByTestId(`stanza-${index + 1}-note`)).toHaveText(stanza.note);
    }

    const linesLocator = scope.getByTestId(`stanza-${index + 1}-lines`);
    const rendered = await linesLocator.innerText();
    const normalized = rendered.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();
    expect(normalized, `exact lyric lines + line breaks for ${song.id} stanza ${index + 1}`).toBe(
      stanza.lines.join('\n'),
    );
  }

  // Closing and onward navigation.
  await expect(scope.getByText('Frohe Weihnachten', { exact: true })).toBeVisible();
  await expect(scope.getByText('WEITER IM LIEDERBUCH', { exact: true })).toBeVisible();
  await expect(scope.getByTestId('back-to-library')).toBeVisible();
}

export { PREFS_STORAGE_KEY };
