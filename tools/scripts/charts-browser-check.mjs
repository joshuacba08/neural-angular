/**
 * Runs the browser tests of the charts against the built package.
 * Usage: node tools/scripts/charts-browser-check.mjs [text of the test name]
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

import { CHARTS_TEST_APP, runChartsBrowserTests } from './charts-browser-tests.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('@angular/build/package.json'))('esbuild');

const bundle = await build({
  absWorkingDir: root,
  bundle: true,
  write: false,
  logLevel: 'error',
  alias: {
    '@neuralangular/angular-charts': join(
      root,
      'packages/charts/dist/fesm2022/neuralangular-angular-charts.mjs',
    ),
  },
  stdin: { contents: CHARTS_TEST_APP, resolveDir: root },
});

const css = ['light', 'dark']
  .map((theme) => readFileSync(join(root, `packages/ui/src/styles/neural-theme.${theme}.css`), 'utf8'))
  .join('\n');

// The 3D charts need WebGL2, also on a computer without a graphics card.
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  await runChartsBrowserTests({
    browser,
    css,
    script: bundle.outputFiles[0].text,
    only: process.argv[2],
  });
} finally {
  await browser.close();
}
