import { expect, test, type Page } from '@playwright/test';

const TEST_USER_ID = 'a9f4b3b0-5e7a-4a4e-a9f5-2e4d9c0a1001';
const TEST_PROFILE = {
  user_id: TEST_USER_ID,
  employee_code: '20286233',
  display_name: 'Trương Dương',
  department_id: 'fmcg',
  role: 'owner',
  status: 'active',
  must_change_password: false,
  credential_updated_at: '2026-12-03T14:00:00.000Z',
};

function createAccessToken(): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    sub: TEST_USER_ID,
    aud: 'authenticated',
    role: 'authenticated',
    session_id: 'a9f4b3b0-5e7a-4a4e-a9f5-2e4d9c0a1002',
    exp: Math.floor(Date.now() / 1000) + 3600,
  })).toString('base64url');
  return `${header}.${payload}.test-signature`;
}

async function mockEmployeeLogin(page: Page, options: {
  profile?: typeof TEST_PROFILE;
  status?: number;
  error?: string;
  delayMs?: number;
  mustChangePassword?: boolean;
} = {}) {
  const accessToken = createAccessToken();
  const profile = {
    ...TEST_PROFILE,
    ...(options.profile ?? {}),
    ...(options.mustChangePassword ? { must_change_password: true } : {}),
  };
  await page.route('**/auth/login', async (route) => {
    if (options.delayMs) await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    if (options.status && options.status >= 400) {
      await route.fulfill({
        status: options.status,
        contentType: 'application/json',
        body: JSON.stringify({ error: options.error ?? 'Mã nhân viên hoặc mật khẩu không chính xác.' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        session: { access_token: accessToken, refresh_token: 'test-refresh-token', expires_in: 3600, token_type: 'bearer' },
        profile,
      }),
    });
  });
  await page.route('**/auth/v1/user', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      id: TEST_USER_ID,
      aud: 'authenticated',
      role: 'authenticated',
      email: 'staff-test@auth.retailos.invalid',
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: {},
      created_at: '2026-12-03T14:00:00.000Z',
    }),
  }));
}

const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 900, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'compact-mobile', width: 360, height: 740 },
  { name: 'short-landscape', width: 844, height: 390 },
];

for (const viewport of viewports) {
  test(`Login renders and remains usable at ${viewport.name}`, async ({ page }, testInfo) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('./', { waitUntil: 'networkidle' });

    const login = page.locator('main.login-experience');
    const form = page.locator('form.login-form');
    const employeeCode = page.getByLabel('Mã nhân viên');
    const password = page.getByLabel('Mật khẩu', { exact: true });
    const passwordToggle = page.getByRole('button', { name: 'Hiện mật khẩu', exact: true });
    const submit = page.getByRole('button', { name: /Đăng nhập/ });

    await expect(login).toBeVisible();
    await expect(page.locator('.login-hero')).toBeVisible();
    await expect(form).toBeVisible();
    await expect(employeeCode).toBeVisible();
    await expect(password).toBeVisible();
    await expect(passwordToggle).toBeVisible();
    await expect(submit).toBeVisible();

    const retailArt = page.locator('.login-hero__visual img');
    await expect(retailArt).toBeVisible();
    const artMetrics = await retailArt.evaluate((image) => ({
      naturalWidth: (image as HTMLImageElement).naturalWidth,
      frameHeight: image.parentElement?.getBoundingClientRect().height ?? 0,
    }));
    expect(artMetrics.naturalWidth, 'cinematic RetailOS art must load from the committed local asset').toBe(320);
    expect(artMetrics.frameHeight, 'art must retain a useful responsive visual area').toBeGreaterThanOrEqual(72);

    expect(submit).toBeDisabled();
    const disabledAction = await submit.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        opacity: style.opacity,
        color: style.color,
        backgroundColor: style.backgroundColor,
        backgroundImage: style.backgroundImage,
      };
    });
    expect(disabledAction.opacity, 'disabled Login action must remain legible').toBe('1');
    expect(disabledAction.backgroundImage, 'disabled Login action must use a semantic neutral surface, not the active gradient').toBe('none');
    expect(disabledAction.color, 'disabled Login action must use a readable semantic foreground').not.toBe('rgb(255, 255, 255)');

    const layout = await page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      viewportHeight: document.documentElement.clientHeight,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      documentHeight: document.documentElement.scrollHeight,
      loginPanelBottom: document.querySelector('.login-experience__panel')?.getBoundingClientRect().bottom ?? 0,
      dockTop: document.querySelector('.login-dock')?.getBoundingClientRect().top ?? 0,
      dockPosition: getComputedStyle(document.querySelector('.login-dock')!).position,
      ambientLayerCount: document.querySelectorAll('.login-experience__ambient').length,
      rootFontSize: getComputedStyle(document.documentElement).fontSize,
      employeeInputFontSize: getComputedStyle(document.querySelector('.login-form__input-wrap input')!).fontSize,
      employeeLabelFontSize: getComputedStyle(document.querySelector('.login-form__field > label')!).fontSize,
    }));
    expect(layout.documentWidth, 'document must not overflow horizontally').toBeLessThanOrEqual(layout.viewportWidth + 1);
    expect(layout.bodyWidth, 'body must not overflow horizontally').toBeLessThanOrEqual(layout.viewportWidth + 1);
    expect(layout.dockPosition, 'Login help/security row must stay in document flow, not float over the form').not.toBe('fixed');
    expect(layout.ambientLayerCount, 'redundant ambient background layers must be removed').toBe(0);
    expect(layout.rootFontSize).toBe('16px');
    expect(layout.employeeInputFontSize).toBe('16px');
    expect(layout.employeeLabelFontSize).toBe('12px');
    if (viewport.name === 'short-landscape') {
      expect(layout.documentHeight, 'compact landscape Login must fit without vertical page overflow').toBeLessThanOrEqual(layout.viewportHeight + 1);
      expect(layout.loginPanelBottom + 8, 'Login panel must remain separated from the in-flow utility dock').toBeLessThanOrEqual(layout.dockTop);
    }
    expect(pageErrors, 'application must not throw uncaught page errors').toEqual([]);

    await page.screenshot({
      path: testInfo.outputPath(`login-${viewport.name}.png`),
      fullPage: true,
      animations: 'disabled',
    });

    await page.keyboard.press('Tab');
    await expect(employeeCode).toBeFocused();
    const inputFocus = await employeeCode.locator('xpath=..').evaluate((element) => ({
      boxShadow: getComputedStyle(element).boxShadow,
      borderColor: getComputedStyle(element).borderColor,
    }));
    expect(inputFocus.boxShadow).not.toBe('none');
    expect(inputFocus.borderColor).not.toBe('');

    await employeeCode.fill('0');
    await page.keyboard.press('Tab');
    await expect(password).toBeFocused();
    await password.fill('temporary-password');
    await page.keyboard.press('Tab');
    await expect(passwordToggle).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(password).toHaveAttribute('type', 'text');
    await page.keyboard.press('Enter');
    await expect(password).toHaveAttribute('type', 'password');
    await page.keyboard.press('Tab');
    await expect(submit).toBeFocused();
    const focusStyle = await submit.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        outlineWidth: style.outlineWidth,
        outlineStyle: style.outlineStyle,
        outlineOffset: style.outlineOffset,
        boxShadow: style.boxShadow,
      };
    });
    expect(focusStyle.outlineWidth).toBe('3px');
    expect(focusStyle.outlineStyle).toBe('solid');
    expect(focusStyle.outlineOffset).toBe('3px');
    expect(focusStyle.boxShadow).not.toBe('none');
  });
}

test('Login respects reduced-motion and power-conserve presentation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./', { waitUntil: 'networkidle' });

  const reducedMotion = await page.evaluate(() => {
    const panel = document.querySelector('.login-experience__panel')!;
    const glass = document.querySelector('.login-form__input-wrap')!;
    const durations = getComputedStyle(glass).transitionDuration.split(',').map((value) => {
      const duration = value.trim();
      return duration.endsWith('ms')
        ? Number.parseFloat(duration) / 1000
        : Number.parseFloat(duration);
    });
    return {
      preferenceActive: matchMedia('(prefers-reduced-motion: reduce)').matches,
      panelAnimation: getComputedStyle(panel).animationName,
      panelTransitionSeconds: Math.max(...durations),
    };
  });

  expect(reducedMotion.preferenceActive).toBe(true);
  expect(reducedMotion.panelAnimation).toBe('none');
  expect(reducedMotion.panelTransitionSeconds).toBeLessThanOrEqual(0.00001);

  const powerConserve = await page.evaluate(() => {
    document.documentElement.dataset.powerMode = 'conserve';
    const panel = document.querySelector('.login-experience__panel')!;
    const control = document.querySelector('.login-form__input-wrap')!;
    return {
      panelBackdrop: getComputedStyle(panel).backdropFilter,
      controlBackdrop: getComputedStyle(control).backdropFilter,
    };
  });

  expect(powerConserve.panelBackdrop).toBe('none');
  expect(powerConserve.controlBackdrop).toBe('none');
});


test('Login authenticates employee credentials and completes the existing session handoff', async ({ page }) => {
  await mockEmployeeLogin(page);
  await page.goto('./', { waitUntil: 'networkidle' });
  await page.getByLabel('Mã nhân viên').fill('20286233');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('temporary-password');
  await page.getByRole('button', { name: /Đăng nhập/ }).click();
  await page.waitForFunction(() => Boolean(localStorage.getItem('retailos.session.v2')));

  const storedSession = await page.evaluate(() => JSON.parse(localStorage.getItem('retailos.session.v2') || 'null'));
  expect(storedSession.name).toBe('Trương Dương');
  expect(storedSession.departmentId).toBe('fmcg');
  expect(storedSession.employeeCode).toBeUndefined();
  await expect(page.locator('.login-experience')).toHaveCount(0);
});

test('Login requires a first-use password change before opening Home', async ({ page }) => {
  await mockEmployeeLogin(page, { mustChangePassword: true });
  await page.route('**/auth/change-password', async (route) => {
    const body = route.request().postDataJSON() as { currentPassword: string; password: string };
    expect(body.currentPassword).toBe('temporary-password');
    expect(body.password).toBe('A-new-strong-password-2026!');
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, reauthenticate: true }) });
  });
  await page.route('**/auth/v1/logout?scope=local', (route) => route.fulfill({ status: 204, body: '' }));

  await page.goto('./', { waitUntil: 'networkidle' });
  await page.getByLabel('Mã nhân viên').fill('20286233');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('temporary-password');
  await page.getByRole('button', { name: /Đăng nhập/ }).click();

  await expect(page.getByRole('heading', { name: 'Tạo mật khẩu mới' })).toBeVisible();
  await expect(page.locator('.login-experience__panel')).toContainText('Trương Dương');
  await page.locator('#login-new-password').fill('A-new-strong-password-2026!');
  await page.locator('#login-confirm-password').fill('A-new-strong-password-2026!');
  await page.getByRole('button', { name: /Đổi mật khẩu/ }).click();

  await expect(page.getByRole('status')).toContainText('Mật khẩu đã được cập nhật');
  await expect(page.locator('.login-experience')).toBeVisible();
  await expect(page.locator('.login-experience__panel')).toContainText('Đăng nhập');
});


test('Login keeps loading and invalid-code feedback explicit', async ({ page }) => {
  await mockEmployeeLogin(page, { status: 401, error: 'Mã nhân viên hoặc mật khẩu không chính xác.' });
  await page.goto('./', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const nativeSetTimeout = window.setTimeout.bind(window);
    window.setTimeout = ((handler: TimerHandler, timeout?: number, ...args: unknown[]) =>
      nativeSetTimeout(handler, timeout === 120 ? 700 : timeout, ...args)) as typeof window.setTimeout;
  });

  const employeeCode = page.getByLabel('Mã nhân viên');
  const password = page.getByLabel('Mật khẩu', { exact: true });
  const submit = page.locator('.login-form__submit');
  await employeeCode.fill('00000000');
  await password.fill('wrong-password');
  await submit.click();
  await expect(submit).toContainText('Đang xác thực');
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAttribute('aria-busy', 'true');

  await expect(page.getByRole('alert')).toContainText('Mã nhân viên hoặc mật khẩu không chính xác', { timeout: 3000 });
  await expect(employeeCode).toHaveAttribute('aria-invalid', 'true');
  await expect(submit).toContainText('Đăng nhập');
});

test('Login help disclosure remains keyboard accessible and in flow', async ({ page }) => {
  await page.goto('./', { waitUntil: 'networkidle' });
  const help = page.locator('.login-dock__help');
  const trigger = help.locator('summary');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(help).toHaveAttribute('open', '');
  await expect(help.locator('.login-dock__help-content')).toBeVisible();
  await expect(help.locator('.login-dock__help-content')).toContainText('Quyền camera');
});

test('Login remains usable at a short mobile viewport with the software-keyboard focus path', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 520 });
  await page.goto('./', { waitUntil: 'networkidle' });
  const employeeCode = page.getByLabel('Mã nhân viên');
  await employeeCode.focus();
  await expect(employeeCode).toBeFocused();

  const geometry = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    documentWidth: document.documentElement.scrollWidth,
    inputBottom: document.querySelector('#login-password')?.getBoundingClientRect().bottom ?? 0,
    dockTop: document.querySelector('.login-dock')?.getBoundingClientRect().top ?? 0,
  }));
  expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth + 1);
  expect(geometry.inputBottom).toBeLessThan(geometry.dockTop);
});
