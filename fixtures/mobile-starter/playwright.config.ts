import { defineConfig } from '@playwright/test';

export default defineConfig({
  testMatch: '*.spec.ts',
  outputDir: '../../tmp/mobile-starter-results',
  timeout: 30_000,
  workers: 1,
  use: {
    colorScheme: 'dark',
    userAgent: 'Mozilla/5.0 (Linux; Android 16) Chrome/140.0.0.0',
    viewport: { width: 375, height: 812 },
  },
});
