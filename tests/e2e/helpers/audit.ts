import type { Page } from '@playwright/test';

export type ContrastFailure = {
  text: string;
  testId: string;
  ratio: number;
  required: number;
  fontSize: number;
  color: string;
  background: string;
};

export type ContrastAudit = {
  checked: number;
  failures: ContrastFailure[];
};

/**
 * Audits every visible text element whose background can be resolved to a
 * solid colour (text over gradients/images is skipped and covered separately
 * by token-pair assertions). Disabled controls and aria-hidden decoration are
 * exempt, as in WCAG. Large text (>=24px) needs 3:1, everything else 4.5:1.
 */
export async function auditTextContrast(page: Page): Promise<ContrastAudit> {
  return page.evaluate(() => {
    type RGBA = [number, number, number, number];
    const parse = (value: string): RGBA | null => {
      const match = /rgba?\(([^)]+)\)/.exec(value);
      if (!match) return null;
      const parts = match[1].split(/[,\s/]+/).filter(Boolean);
      if (parts.length < 3) return null;
      const numbers = parts.map((part) => Number.parseFloat(part));
      return [numbers[0], numbers[1], numbers[2], parts.length > 3 ? numbers[3] : 1];
    };
    const blend = (top: RGBA, bottom: RGBA): RGBA => {
      const alpha = top[3];
      return [
        top[0] * alpha + bottom[0] * (1 - alpha),
        top[1] * alpha + bottom[1] * (1 - alpha),
        top[2] * alpha + bottom[2] * (1 - alpha),
        1,
      ];
    };
    const luminance = (color: RGBA): number => {
      const linear = color.slice(0, 3).map((channel) => {
        const value = channel / 255;
        return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };
    const contrast = (a: RGBA, b: RGBA): number => {
      const first = luminance(a);
      const second = luminance(b);
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    };
    const format = (color: RGBA): string =>
      `rgb(${Math.round(color[0])}, ${Math.round(color[1])}, ${Math.round(color[2])})`;

    const backgroundFor = (element: HTMLElement): RGBA | null => {
      let layers: RGBA[] = [];
      for (let node: HTMLElement | null = element; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.backgroundImage && style.backgroundImage !== 'none') return null;
        const background = parse(style.backgroundColor);
        if (background && background[3] > 0) {
          layers.push(background);
          if (background[3] >= 0.999) break;
        }
      }
      let result: RGBA = [7, 27, 23, 1];
      for (let index = layers.length - 1; index >= 0; index -= 1) {
        result = blend(layers[index], result);
      }
      return result;
    };

    const failures: {
      text: string;
      testId: string;
      ratio: number;
      required: number;
      fontSize: number;
      color: string;
      background: string;
    }[] = [];
    let checked = 0;

    for (const element of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
      const ownText = Array.from(element.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => (node.textContent ?? '').replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join(' ');
      if (!ownText) continue;
      if (element.closest('[aria-hidden="true"]')) continue;
      if (element.closest('[aria-disabled="true"], [disabled], fieldset[disabled]')) continue;

      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      // Cumulative opacity below 1 (disabled/faded text) is exempt from AA contrast.
      let opacity = 1;
      for (let node: HTMLElement | null = element; node; node = node.parentElement) {
        opacity *= Number.parseFloat(getComputedStyle(node).opacity || '1');
      }
      if (opacity < 0.99) continue;

      const background = backgroundFor(element);
      if (!background) continue;
      let foreground = parse(style.color);
      if (!foreground) continue;
      if (foreground[3] < 1) foreground = blend(foreground, background);

      const fontSize = Number.parseFloat(style.fontSize);
      const fontWeight = Number.parseInt(style.fontWeight, 10) || 400;
      const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      const required = isLarge ? 3 : 4.5;
      const ratio = contrast(foreground, background);
      checked += 1;
      if (ratio + 0.005 < required) {
        failures.push({
          text: ownText.slice(0, 70),
          testId: element.getAttribute('data-testid') ?? element.tagName.toLowerCase(),
          ratio: Math.round(ratio * 100) / 100,
          required,
          fontSize,
          color: format(foreground),
          background: format(background),
        });
      }
    }

    return { checked, failures };
  });
}

export type UnnamedControl = {
  tag: string;
  testId: string;
  role: string;
  outer: string;
};

/**
 * Finds visible, enabled interactive controls without an accessible name
 * (aria-label, aria-labelledby, text content or img/input semantics).
 */
export async function findUnnamedControls(page: Page): Promise<UnnamedControl[]> {
  return page.evaluate(() => {
    const selector =
      '[role="button"], [role="link"], [role="tab"], [role="checkbox"], a[href], button, input:not([type="hidden"]), select, textarea, [tabindex="0"]';
    const offenders: { tag: string; testId: string; role: string; outer: string }[] = [];
    const seen = new Set<Element>();

    for (const element of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
      if (seen.has(element)) continue;
      seen.add(element);
      if (element.closest('[aria-hidden="true"]')) continue;
      if (element.closest('[aria-disabled="true"], [disabled]')) continue;
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      const labelledBy = element.getAttribute('aria-labelledby');
      const labelledByText = labelledBy
        ? labelledBy
            .split(/\s+/)
            .map((id) => document.getElementById(id)?.textContent ?? '')
            .join(' ')
        : '';
      const ariaLabel = element.getAttribute('aria-label');
      const name = (
        ariaLabel ??
        (labelledByText || element.innerText || element.getAttribute('title') || '')
      ).trim();
      const isInput = element.tagName === 'INPUT' || element.tagName === 'TEXTAREA';
      if (isInput) {
        const id = element.getAttribute('id');
        const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
        if (name || label?.textContent?.trim()) continue;
      } else if (name) {
        continue;
      }

      offenders.push({
        tag: element.tagName.toLowerCase(),
        testId: element.getAttribute('data-testid') ?? '',
        role: element.getAttribute('role') ?? '',
        outer: element.outerHTML.slice(0, 140),
      });
    }
    return offenders;
  });
}
