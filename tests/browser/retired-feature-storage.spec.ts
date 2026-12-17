import { test, expect } from '@playwright/test';

test('platform startup removes obsolete origin-local feature storage', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const databaseName = 'retailos-hamper-feature';
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('legacy-records');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    database.close();
    const cleanup: any = await import('/src/shared/services/retiredFeatureDatabaseCleanup.ts');
    const stop = cleanup.retireObsoleteLocalDatabases();
    let removed = false;
    for (let index = 0; index < 50; index += 1) {
      const databases = await (indexedDB as IDBFactory & { databases: () => Promise<Array<{ name?: string }>> }).databases();
      removed = !databases.some((entry) => entry.name === databaseName);
      if (removed) break;
      await new Promise((resolve) => window.setTimeout(resolve, 10));
    }
    stop();
    return { removed };
  });
  expect(result.removed).toBe(true);
});
