import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';
import { SECRET_CANARY } from './e2e/canary';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: 'http://localhost:4100',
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
      PORT: '4100',
      NEURAL_API_SECRET: SECRET_CANARY,
    },
    url: 'http://localhost:4100',
    // A server started elsewhere would not hold the canary secret.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
