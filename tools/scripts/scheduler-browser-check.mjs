/**
 * Runs the browser tests of the scheduler against the built package.
 * Usage: node tools/scripts/scheduler-browser-check.mjs [text of the test name] [--browser=firefox|webkit]
 *   [--executable=path of a browser, when it is not the one that Playwright installs]
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import '@angular/compiler';
import { Component } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import * as playwright from '@playwright/test';

import {
  HYDRATION_APP,
  HYDRATION_EVENTS,
  HYDRATION_TEMPLATE,
  runSchedulerBrowserTests,
  SCHEDULER_TEST_APP,
} from './scheduler-browser-tests.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('@angular/build/package.json'))('esbuild');

const dist = join(root, 'packages/scheduler/dist/fesm2022/neuralangular-angular-scheduler');
const bundle = async (contents) => {
  const result = await build({
    absWorkingDir: root,
    bundle: true,
    write: false,
    logLevel: 'error',
    alias: {
      '@neuralangular/angular-scheduler': `${dist}.mjs`,
      '@neuralangular/angular-scheduler/core': `${dist}-core.mjs`,
    },
    stdin: { contents, resolveDir: root },
  });
  return result.outputFiles[0].text;
};

/** The page that a server sends. */
async function renderOnServer() {
  const { NScheduler } = await import(pathToFileURL(`${dist}.mjs`).href);
  class App {
    events = HYDRATION_EVENTS;
  }
  Component({ selector: 'app-root', imports: [NScheduler], template: HYDRATION_TEMPLATE })(App);
  return renderApplication(
    (context) =>
      bootstrapApplication(App, { providers: [provideServerRendering(), provideClientHydration()] }, context),
    { document: '<!doctype html><html><body><app-root></app-root></body></html>' },
  );
}

const only = process.argv.slice(2).find((value) => !value.startsWith('--'));
const option = (name) => process.argv.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const engine = option('browser') ?? 'chromium';

const css = [
  ...['tokens', 'theme.dark', 'theme.light'].map((name) => `ui/src/styles/neural-${name}.css`),
  'scheduler/src/styles/neural-scheduler.css',
]
  .map((file) => readFileSync(join(root, 'packages', file), 'utf8'))
  .join('\n');

const [script, hydrationScript, html, browser] = await Promise.all([
  bundle(SCHEDULER_TEST_APP),
  bundle(HYDRATION_APP),
  renderOnServer(),
  playwright[engine].launch({ executablePath: option('executable') }),
]);
try {
  await runSchedulerBrowserTests({
    browser,
    css,
    script,
    hydration: { html, script: hydrationScript },
    only,
  });
} finally {
  await browser.close();
}
