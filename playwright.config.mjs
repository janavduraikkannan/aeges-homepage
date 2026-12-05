import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://127.0.0.1:4173' },
  projects: [
    { name: 'chrome', use: { channel: 'chrome' } },
    // Safari's engine restores scroll and moves focus differently.
    { name: 'webkit', use: { browserName: 'webkit' } }
  ],
  webServer: { command: 'pnpm start', url: 'http://127.0.0.1:4173', reuseExistingServer: true }
});
