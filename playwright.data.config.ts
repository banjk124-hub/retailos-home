import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  testMatch: ['data-platform.spec.ts', 'hamper-local-cache.spec.ts', 'hamper-presentation.spec.ts', 'hamper-account-switch.spec.ts', 'hamper-vs01.spec.ts', 'hamper-vs02-library.spec.ts', 'hamper-auth-shell.spec.ts', 'hamper-drafts.spec.ts', 'hamper-commit-coordinator.spec.ts', 'home-shared-data-status.spec.ts'],
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  reporter: 'list',
  outputDir: 'test-results/data-platform',
  use: {
    baseURL: 'http://127.0.0.1:4174/',
    browserName: 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
