import { expect, test, type Page } from '@playwright/test';
import { seedAuthenticatedSession } from './auth-fixtures';

async function openAuthenticatedHome(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAuthenticatedSession(page);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.retailos-interface')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
}

test('DS-03A rendered text contrast audit on authenticated Home', async ({ page }, testInfo) => {
  await openAuthenticatedHome(page);
  await page.evaluate(() => document.fonts.ready);

  const audit = await page.evaluate(() => {
    type RGB = [number, number, number, number];
    const parse = (value: string): RGB | null => {
      const match = value.match(/rgba?\(([^)]+)\)/);
      if (!match) return null;
      const parts = match[1].split(',').map((part) => Number.parseFloat(part.trim()));
      if (parts.length < 3 || parts.slice(0, 3).some((part) => !Number.isFinite(part))) return null;
      return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
    };
    const composite = (foreground: RGB, background: RGB): RGB => {
      const alpha = foreground[3] + background[3] * (1 - foreground[3]);
      if (alpha <= 0) return [0, 0, 0, 0];
      return [
        (foreground[0] * foreground[3] + background[0] * background[3] * (1 - foreground[3])) / alpha,
        (foreground[1] * foreground[3] + background[1] * background[3] * (1 - foreground[3])) / alpha,
        (foreground[2] * foreground[3] + background[2] * background[3] * (1 - foreground[3])) / alpha,
        alpha,
      ];
    };
    const luminance = (rgb: RGB) => {
      const channels = rgb.slice(0, 3).map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const ratio = (a: RGB, b: RGB) => {
      const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (values[0] + 0.05) / (values[1] + 0.05);
    };
    const rows: Array<Record<string, unknown>> = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
      const element = node.parentElement;
      if (!text || !element) continue;
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const foreground = parse(style.color);
      if (!foreground || foreground[3] < 0.99) continue;
      let background: RGB = [255, 255, 255, 1];
      let current: HTMLElement | null = element;
      let unsupportedBackground = false;
      while (current) {
        const currentStyle = getComputedStyle(current);
        if (currentStyle.backgroundImage !== 'none') {
          unsupportedBackground = true;
          break;
        }
        const layer = parse(currentStyle.backgroundColor);
        if (layer && layer[3] > 0) {
          background = composite(layer, background);
          if (background[3] >= 0.99) break;
        }
        current = current.parentElement;
      }
      if (unsupportedBackground || background[3] < 0.99) continue;
      const fontSize = Number.parseFloat(style.fontSize);
      const fontWeight = Number.parseInt(style.fontWeight, 10) || 400;
      const largeText = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      const contrast = ratio(foreground, background);
      rows.push({
        text: text.slice(0, 100),
        selector: element.tagName.toLowerCase() + (element.id ? '#' + element.id : '') + (typeof element.className === 'string' && element.className ? '.' + element.className.trim().split(/\s+/).join('.') : ''),
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        foreground: style.color,
        background: `rgb(${Math.round(background[0])}, ${Math.round(background[1])}, ${Math.round(background[2])})`,
        contrast: Number(contrast.toFixed(2)),
        required: largeText ? 3 : 4.5,
      });
    }
    return {
      checkedAt: new Date().toISOString(),
      viewport: { width: innerWidth, height: innerHeight },
      checkedTextRuns: rows.length,
      failures: rows.filter((row) => Number(row.contrast) < Number(row.required)),
      skipped: 'Text rendered over gradients/images, transparent foregrounds, and non-opaque unresolved surfaces are excluded; those need dedicated visual review.',
    };
  });

  await testInfo.attach('ds-03a-rendered-contrast-audit.json', {
    body: JSON.stringify(audit, null, 2),
    contentType: 'application/json',
  });
  expect(audit.checkedTextRuns, 'The rendered audit must inspect real text content').toBeGreaterThan(0);
  expect(audit.failures, 'Rendered text must meet WCAG AA contrast thresholds on resolved solid surfaces').toEqual([]);
});

test('DS-03A self-hosted fonts survive failed font requests without breaking layout', async ({ browser }) => {
  // Block service workers for this isolated fault-injection test so a previously
  // cached PWA font cannot bypass Playwright's network interception.
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const failedFontRequests: string[] = [];
  await page.route(/\.woff2(?:\?.*)?$/i, async (route) => {
    failedFontRequests.push(route.request().url());
    await route.abort('failed');
  });
  await openAuthenticatedHome(page);
  await page.evaluate(() => document.fonts.ready);

  const fallback = await page.evaluate(() => {
    const root = document.querySelector('.retailos-interface');
    const logout = document.querySelector('.topbar-logout');
    const rootStyle = root ? getComputedStyle(root) : null;
    const logoutStyle = logout ? getComputedStyle(logout) : null;
    return {
      rootVisible: Boolean(root && (root as HTMLElement).getBoundingClientRect().width > 0),
      logoutVisible: Boolean(logout && (logout as HTMLElement).getBoundingClientRect().width > 0),
      fontFamily: rootStyle?.fontFamily ?? '',
      lineHeight: logoutStyle?.lineHeight ?? '',
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: innerWidth,
    };
  });

  expect(fallback.rootVisible).toBe(true);
  expect(fallback.logoutVisible).toBe(true);
  expect(fallback.fontFamily).toContain('Be Vietnam Pro');
  expect(Number.parseFloat(fallback.lineHeight)).toBeGreaterThan(0);
  expect(fallback.documentWidth).toBeLessThanOrEqual(fallback.viewportWidth);
  expect(failedFontRequests.length, 'The test must actually intercept and fail self-hosted WOFF2 requests').toBeGreaterThan(0);
  await context.close();
});
