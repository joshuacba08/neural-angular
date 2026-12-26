/**
 * Runs the browser tests of the editor against the built package.
 * Usage: node tools/scripts/editor-browser-check.mjs [text of the test name]
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

import { EDITOR_TEST_APP, runEditorBrowserTests } from './editor-browser-tests.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('@angular/build/package.json'))('esbuild');

const dist = join(root, 'packages/editor/dist/fesm2022/neuralangular-angular-editor');
const bundle = await build({
  absWorkingDir: root,
  bundle: true,
  write: false,
  logLevel: 'error',
  alias: {
    '@neuralangular/angular-editor': `${dist}.mjs`,
    '@neuralangular/angular-editor/forms': `${dist}-forms.mjs`,
  },
  stdin: { contents: EDITOR_TEST_APP, resolveDir: root },
});

const css = [
  // The test page has no fonts to load.
  readFileSync(require.resolve('katex/dist/katex.min.css'), 'utf8').replace(/@font-face\{[^}]*\}/g, ''),
  readFileSync(join(root, 'packages/editor/src/styles/neural-editor.css'), 'utf8'),
].join('\n');

const browser = await chromium.launch();
try {
  await runEditorBrowserTests({
    browser,
    css,
    script: bundle.outputFiles[0].text,
    only: process.argv[2],
  });
} finally {
  await browser.close();
}
