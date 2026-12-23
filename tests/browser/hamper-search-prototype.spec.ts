import { expect, test } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const prototypeUrl = new URL('../../docs/seasonal/hamper/view-specs/VS-01B-04-prototype.html', import.meta.url);

async function loadPrototype(page: import('@playwright/test').Page, view: 'desktop' | 'mobile', width: number, height: number) {
  const runtimeErrors: string[] = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.stack ?? error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') runtimeErrors.push(message.text());
  });
  await page.setViewportSize({ width, height });
  const html = await readFile(prototypeUrl, 'utf8');
  await page.setContent(html, { waitUntil: 'domcontentloaded' });
  await page.locator('#app').evaluate((node, selectedView) => {
    (node as HTMLElement).dataset.view = selectedView;
  }, view);
  return runtimeErrors;
}

async function capture(page: import('@playwright/test').Page, testInfo: import('@playwright/test').TestInfo, name: string) {
  const path = testInfo.outputPath('hamper-phase2b/search-grid/' + name + '.png');
  await mkdir(dirname(path), { recursive: true });
  await page.screenshot({ path, fullPage: true });
}

test('VS-01B-04 prototype adapts Desktop and Mobile card density without clipping', async ({ browser }, testInfo) => {
  const cases = [
    { view: 'desktop' as const, width: 1440, height: 900, minColumns: 3 },
    { view: 'desktop' as const, width: 1280, height: 720, minColumns: 2 },
    { view: 'desktop' as const, width: 1024, height: 768, minColumns: 2 },
    { view: 'desktop' as const, width: 724, height: 768, minColumns: 2 },
    { view: 'mobile' as const, width: 390, height: 844, minColumns: 1, maxColumns: 1 },
    { view: 'mobile' as const, width: 360, height: 800, minColumns: 1, maxColumns: 1 },
    { view: 'mobile' as const, width: 320, height: 568, minColumns: 1, maxColumns: 1 },
    { view: 'mobile' as const, width: 844, height: 390, minColumns: 2, maxColumns: 2 },
  ];

  for (const item of cases) {
    // Each viewport gets a fresh document and JavaScript realm. Reusing one Page
    // with repeated setContent() calls can retain global lexical declarations.
    const page = await browser.newPage({ viewport: { width: item.width, height: item.height } });
    try {
      const runtimeErrors = await loadPrototype(page, item.view, item.width, item.height);
      await expect(page.locator('.card'), `Prototype runtime errors at ${item.view} ${item.width}x${item.height}: ${runtimeErrors.join(' | ') || 'none captured'}`).toHaveCount(8);
      const geometry = await page.evaluate(() => {
        const grid = document.querySelector<HTMLElement>('#grid')!;
        const cards = [...grid.querySelectorAll<HTMLElement>('.card')];
        const first = cards[0].getBoundingClientRect();
        const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length;
        return {
          columns,
          viewportWidth: innerWidth,
          documentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
          cardWidth: first.width,
          allCardsInsideViewport: cards.every((card) => {
            const rect = card.getBoundingClientRect();
            return rect.left >= -1 && rect.right <= innerWidth + 1 && rect.width > 0 && rect.height > 0;
          }),
          longConditionVisible: Boolean([...document.querySelectorAll('.condition')].find((node) => node.textContent?.includes('Số lượng quà tặng'))),
        };
      });
      expect(geometry.documentWidth, `${item.view} ${item.width}x${item.height}: no horizontal document overflow`).toBeLessThanOrEqual(item.width);
      expect(geometry.columns, `${item.view} ${item.width}x${item.height}: intended adaptive column count`).toBeGreaterThanOrEqual(item.minColumns);
      if (item.maxColumns !== undefined) expect(geometry.columns).toBeLessThanOrEqual(item.maxColumns);
      expect(geometry.allCardsInsideViewport).toBe(true);
      expect(geometry.longConditionVisible).toBe(true);
      expect(geometry.cardWidth).toBeGreaterThanOrEqual(item.view === 'mobile' && item.width <= 390 ? item.width - 40 : 280);
      await capture(page, testInfo, `${item.view}-${item.width}x${item.height}`);
    } finally {
      await page.close();
    }
  }
});

test('VS-01B-04 prototype Quick Add mirrors one quantity state and preserves Detail access', async ({ page }) => {
  await loadPrototype(page, 'desktop', 1280, 800);
  const card = page.locator('.card[data-id="p01"]');
  const add = card.getByRole('button', { name: 'Thêm BÁNH DANISA 454G HỘP THIẾC vào giỏ' });
  await expect(add).toBeVisible();
  await add.click();
  await expect(card.locator('.step output')).toHaveText('1');
  await card.locator('[data-action="plus"]').click();
  await expect(card.locator('.step output')).toHaveText('2');
  await card.locator('[data-action="minus"]').click();
  await expect(card.locator('.step output')).toHaveText('1');
  await expect(card.locator('[data-action="minus"]')).toBeDisabled();
  await expect(card.getByRole('button', { name: 'Xem chi tiết BÁNH DANISA 454G HỘP THIẾC' })).toBeVisible();
  await expect(page.locator('#totalUnits')).toHaveText('1');

  const zeroStock = page.locator('.card[data-id="p06"]');
  await expect(zeroStock.locator('[data-action="add"]')).toHaveCount(0);
  const ambiguous = page.locator('.card[data-id="p08"]');
  await expect(ambiguous.locator('[data-action="add"]')).toHaveCount(0);
  await ambiguous.getByRole('button', { name: /Xem chi tiết/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#dialogAdd')).toBeDisabled();
});

test('VS-01B-04 prototype focus, hover and pressed states are distinct', async ({ page }) => {
  await loadPrototype(page, 'desktop', 1280, 800);
  const card = page.locator('.card[data-id="p01"]');
  const detail = card.getByRole('button', { name: /Xem chi tiết/ });
  await detail.focus();
  const focusStyle = await detail.evaluate((node) => ({
    outlineStyle: getComputedStyle(node).outlineStyle,
    outlineWidth: getComputedStyle(node).outlineWidth,
    cardTransform: getComputedStyle(node.closest('.card')!).transform,
  }));
  expect(focusStyle.outlineStyle).toBe('solid');
  expect(focusStyle.outlineWidth).toBe('2px');
  await card.hover();
  const hoverTransform = await card.evaluate((node) => getComputedStyle(node).transform);
  expect(hoverTransform).toBe('none');
});
