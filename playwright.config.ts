import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:3457', channel: 'chrome' },
  webServer: { command: 'npx next start -p 3457', url: 'http://localhost:3457', reuseExistingServer: false },
});
