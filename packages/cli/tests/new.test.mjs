import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp, fakeNpm, neural, spec } from './app.mjs';

/** A folder without a workspace. */
function emptyFolder(t) {
  return createApp(t, { 'angular.json': null, 'package.json': null });
}

test('creates an app with Angular UI and the chosen packages', (t) => {
  const app = emptyFolder(t);
  const { status, output } = neural(
    [
      ...['new', 'my-app', '--yes', '--ssr', '--style', 'css'],
      ...['--theme', 'warm-sand', '--add', 'flow,mobile'],
      ...['--package-manager', 'npm'],
    ],
    app.folder,
    fakeNpm(app.folder, 0),
  );
  assert.equal(status, 0, output);
  const { build } = JSON.parse(app.read('my-app/angular.json')).projects[
    'my-app'
  ].architect;
  assert.deepEqual(build.options.styles, ['src/neural.css', 'src/styles.css']);
  assert.ok(build.options.server);
  assert.deepEqual(
    build.configurations.production.budgets.find(
      ({ type }) => type === 'initial',
    ),
    { type: 'initial', maximumWarning: '750kB', maximumError: '1MB' },
  );
  assert.match(app.read('my-app/src/neural.css'), /angular-flow\/styles/);
  const config = app.read('my-app/src/app/app.config.ts');
  assert.match(config, /defaultTheme: warmSandTheme\.name/);
  assert.match(config, /provideNeuralMobile\(\)/);
  assert.match(app.read('my-app/src/app/app.routes.ts'), /welcome\/welcome/);
  assert.match(app.read('my-app/src/app/welcome/welcome.html'), /<n-button/);
  assert.match(
    app.read('my-app/src/app/welcome/welcome.ts'),
    /'CSS',\n {4}'Warm Sand',\n {4}'SSR',/,
  );
  // Tailwind and ECharts only come with the ones that need them.
  assert.ok(!app.has('my-app/src/tailwind.css'));
  // The icon is not text, so it must not change.
  assert.deepEqual(
    [...readFileSync(join(app.folder, 'my-app/public/favicon.ico'))].slice(
      0,
      4,
    ),
    [0, 0, 1, 0],
  );

  const [command, ...packages] = JSON.parse(app.read('npm.json'));
  assert.equal(command, 'install');
  assert.ok(packages.includes(spec('ui')));
  assert.ok(packages.includes(spec('flow')));
  assert.ok(!packages.some((name) => name.startsWith('@angular/core')));
  assert.ok(!packages.some((name) => name.startsWith('echarts')));
});

test('adds Tailwind CSS next to SCSS', (t) => {
  const app = emptyFolder(t);
  const { status, output } = neural(
    ['new', 'my-app', '--yes', '--tailwind', '--skip-install'],
    app.folder,
  );
  assert.equal(status, 0, output);
  assert.match(output, /SCSS · Tailwind CSS · Dark/);
  assert.match(
    app.read('my-app/src/tailwind.css'),
    /tailwindcss';\n@import '@neuralangular\/angular-ui\/styles\/tailwind'/,
  );
  assert.ok(app.has('my-app/src/app/welcome/welcome.scss'));
  assert.match(app.read('my-app/package.json'), /"@tailwindcss\/postcss"/);
});

test('has default values, and --dry-run writes nothing', (t) => {
  const app = emptyFolder(t);
  const before = readdirSync(app.folder);
  const { status, output } = neural(
    ['new', 'my-app', '--dry-run', '--package-manager', 'pnpm'],
    app.folder,
  );
  assert.equal(status, 0, output);
  assert.match(output, /my-app · Angular 22 · SCSS · Dark · Angular UI/);
  assert.match(output, /\+ src\/app\/app\.scss/);
  // Without a version, pnpm installs one that is older than a day.
  assert.ok(output.includes(`pnpm add -w "${spec('ui')}"`), output);
  assert.deepEqual(readdirSync(app.folder), before);
});

test('a failed install says how to finish', (t) => {
  const app = emptyFolder(t);
  const { status, stderr } = neural(
    ['new', 'my-app', '--yes', '--package-manager', 'npm'],
    app.folder,
    fakeNpm(app.folder, 1),
  );
  assert.equal(status, 1);
  assert.match(stderr, /registry says no[\s\S]*npm install "@neuralangular/);
  assert.ok(existsSync(join(app.folder, 'my-app/angular.json')));
});

test('explains what is wrong', (t) => {
  const empty = emptyFolder(t);
  for (const [folder, args, message] of [
    [empty, [], /Choose a name/],
    [empty, ['My App'], /Use lowercase letters.*"My App"/],
    [empty, ['src'], /folder src already has files/],
    [empty, ['my-app', '--add', 'nope'], /Unknown package "nope"/],
    [empty, ['my-app', '--package-manager', 'nope'], /one of npm, pnpm/],
    [empty, ['my-app', '--style', 'less'], /css or scss/],
    [createApp(t), ['my-app'], /has an Angular workspace.*init/],
    [
      createApp(t, { 'angular.json': null, 'nx.json': '{}' }),
      ['my-app'],
      /Nx workspace.*nx g @nx\/angular:app/,
    ],
  ]) {
    const { status, stderr } = neural(['new', ...args, '--yes'], folder.folder);
    assert.equal(status, 1, stderr);
    assert.match(stderr, message);
  }
});
