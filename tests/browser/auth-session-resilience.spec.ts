import { expect, test } from '@playwright/test';
import { seedAuthenticatedSession } from './auth-fixtures';

const ownerProfile = {
  user_id: '00000000-0000-4000-8000-000000000001',
  employee_code: '20286233',
  display_name: 'Trương Dương',
  department_id: 'fmcg',
  role: 'owner',
  status: 'active',
  must_change_password: false,
  credential_updated_at: '2026-01-01T00:00:00.000Z',
};

test('session startup deduplicates concurrent online validation events', async ({ page }) => {
  await seedAuthenticatedSession(page);
  let validationCalls = 0;
  await page.route('**/auth/me', async (route) => {
    validationCalls += 1;
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ profile: ownerProfile }),
    });
  });

  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));
    window.dispatchEvent(new Event('online'));
    window.dispatchEvent(new Event('online'));
  });
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
  expect(validationCalls).toBe(1);
});

test('temporary Worker failure preserves the cached shell and stored Supabase session', async ({ page }) => {
  await seedAuthenticatedSession(page);
  await page.route('**/auth/me', (route) => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ error: 'Dịch vụ xác thực tạm thời không khả dụng.' }),
  }));
  await page.goto('./', { waitUntil: 'domcontentloaded' });

  await expect(page.getByText('Không thể kiểm tra phiên làm việc lúc này.', { exact: true })).toBeVisible();
  const stored = await page.evaluate(() => localStorage.getItem('retailos.supabase.auth.v1'));
  expect(stored).not.toBeNull();
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
});

test('invalid session is cleared only when Worker explicitly returns 401', async ({ page }) => {
  await seedAuthenticatedSession(page);
  await page.route('**/auth/me', (route) => route.fulfill({
    status: 401,
    contentType: 'application/json',
    body: JSON.stringify({ error: 'Phiên đăng nhập không hợp lệ.' }),
  }));
  await page.goto('./', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('main.login-experience')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('retailos.supabase.auth.v1'))).toBeNull();
});

test('reconnect validation is debounced and transient failure keeps the authenticated Home session', async ({ page }) => {
  await seedAuthenticatedSession(page);
  let validationCalls = 0;
  await page.route('**/auth/me', async (route) => {
    validationCalls += 1;
    if (validationCalls === 1) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ profile: ownerProfile }),
      });
      return;
    }
    await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'unavailable' }) });
  });

  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
  await page.evaluate(() => {
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));
    window.dispatchEvent(new Event('online'));
    window.dispatchEvent(new Event('online'));
  });
  await expect.poll(() => validationCalls).toBe(2);
  await page.waitForTimeout(450);
  expect(validationCalls).toBe(2);
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('retailos.supabase.auth.v1'))).not.toBeNull();
});

test('cached Home renders before the online Worker session verification completes', async ({ page }) => {
  await seedAuthenticatedSession(page);
  let releaseValidation!: () => void;
  const validationGate = new Promise<void>((resolve) => { releaseValidation = resolve; });
  let validationStarted = false;
  await page.route('**/auth/me', async (route) => {
    validationStarted = true;
    await validationGate;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ profile: ownerProfile }),
    });
  });

  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect.poll(() => validationStarted).toBe(true);
  // This assertion occurs while /auth/me is deliberately still pending.
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
  releaseValidation();
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
});

