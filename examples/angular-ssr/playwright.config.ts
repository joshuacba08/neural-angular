import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: 'http://localhost:4000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'node dist/examples/angular-ssr/server/server.mjs',
    cwd: resolve(process.cwd()),
    env: {
      PORT: '4000',
    },
    url: 'http://localhost:4000',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
