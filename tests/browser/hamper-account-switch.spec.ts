import { expect, test } from '@playwright/test';

test('HAM-10 fails closed on account switch when IndexedDB write aborts, then restores the previous draft on retry', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('retailos-hamper-feature');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not reset Hamper feature database.'));
    request.onblocked = () => reject(new Error('Hamper feature database reset was blocked.'));
  }));

  await page.goto('/tests/fixtures/hamper-account-switch.html');
  const state = page.getByTestId('workspace-state');

  await expect.poll(async () => JSON.parse((await state.textContent()) || '{}')).toMatchObject({
    workspaceRestored: true,
    accountSwitchBlocked: false,
  });

  await page.getByRole('button', { name: 'Tạo bản nháp thử' }).click();
  await expect.poll(async () => JSON.parse((await state.textContent()) || '{}')).toMatchObject({
    dirty: true,
    localDraftSaved: true,
    hamperName: 'Bản nháp của nhân viên A',
    draftItems: [{ goldcode: '000123', quantity: 1 }],
  });

  await page.evaluate(() => (window as any).__hamperAccountSwitchFixture.failNextWorkingStateWrite());
  await page.evaluate(() => (window as any).__hamperAccountSwitchFixture.switchToEmployeeB());

  await expect.poll(async () => JSON.parse((await state.textContent()) || '{}')).toMatchObject({
    accountSwitchBlocked: true,
    workspaceRestored: false,
    hamperName: '',
    draftItems: [],
    sharedHampers: [],
  });
  await expect(state).not.toContainText('Bản nháp của nhân viên A');

  const injected = await page.evaluate(() => (window as any).__hamperAccountSwitchFixture.failureInjected);
  expect(injected).toBe(true);

  await page.getByRole('button', { name: 'Thử lưu bản nháp và tiếp tục' }).click();
  await expect.poll(async () => JSON.parse((await state.textContent()) || '{}')).toMatchObject({
    accountSwitchBlocked: false,
    workspaceRestored: true,
    dirty: false,
    hamperName: '',
    draftItems: [],
  });

  const previousEmployeeDraft = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const saved = await local.getHamperWorkingState('employee-a');
    return {
      hamperName: saved?.hamperName,
      goldcode: saved?.draftItems?.[0]?.goldcode,
      quantity: saved?.draftItems?.[0]?.quantity,
    };
  });
  expect(previousEmployeeDraft).toEqual({
    hamperName: 'Bản nháp của nhân viên A',
    goldcode: '000123',
    quantity: 1,
  });
});
