import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.pw.ts',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  use: { baseURL: 'http://localhost:3219', trace: 'retain-on-failure' },
  webServer: {
    command: 'bun --bun run start --port 3219',
    url: 'http://localhost:3219/ocr',
    reuseExistingServer: !process.env.CI,
  },
});
