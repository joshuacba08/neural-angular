import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APP, createApp, neural, spec } from './app.mjs';

const { architect } = JSON.parse(APP['angular.json']).projects.shop;
const { builder, options } = architect.build;

/** The app of the other tests, in the apps folder of an Nx workspace. */
const NX = {
  'angular.json': null,
  'nx.json': '{}',
  'apps/shop/project.json': JSON.stringify({
    name: 'shop',
    projectType: 'application',
    sourceRoot: 'apps/shop/src',
    targets: {
      build: {
        executor: builder,
        options: {
          ...options,
          outputPath: 'dist/apps/shop',
          browser: 'apps/shop/src/main.ts',
          styles: ['apps/shop/src/styles.scss'],
        },
      },
    },
  }),
  ...Object.fromEntries(
    Object.entries(APP)
      .filter(([path]) => path.startsWith('src/'))
      .flatMap(([path, text]) => [
        [path, null],
        [`apps/shop/${path}`, text],
      ]),
  ),
};

test('every command works in an Nx workspace', (t) => {
  const app = createApp(t, NX);
  const run = (...args) => {
    const { status, output } = neural(
      [...args, '--yes', '--skip-install'],
      app.folder,
    );
    assert.equal(status, 0, output);
    return output;
  };
  const init = run('init', '--agents', 'claude');
  assert.match(app.read('AGENTS.md'), /`npx nx build shop`/);
  assert.ok(app.has('.mcp.json'));
  assert.match(init, /shop · Angular 22\.3\.1 · npm · Nx/);
  assert.match(init, /npx nx format:write/);

  // The other commands need Angular UI in package.json.
  const manifest = JSON.parse(app.read('package.json'));
  manifest.dependencies['@neuralangular/angular-ui'] = '*';
  app.write('package.json', JSON.stringify(manifest));
  assert.match(run('add', 'mobile'), /--web-dir dist\/apps\/shop\/browser/);
  run('block', 'pricing');
  assert.ok(app.has('apps/shop/src/app/blocks/pricing/index.ts'));

  const theme = neural(
    ['theme', '--primary', '22d3ee', '--name', 'Ocean', '--yes'],
    app.folder,
  );
  assert.equal(theme.status, 0, theme.output);
  assert.ok(app.has('apps/shop/src/app/ocean.theme.ts'));

  assert.ok(!app.has('angular.json'));
  assert.deepEqual(
    JSON.parse(app.read('apps/shop/project.json')).targets.build.options.styles,
    ['apps/shop/src/neural.css', 'apps/shop/src/styles.scss'],
  );
});

test('installs in the root of a pnpm monorepo', (t) => {
  const app = createApp(t, {
    ...NX,
    'package.json': APP['package.json'].replace('npm@11.0.0', 'pnpm@11.6.0'),
    'pnpm-workspace.yaml': 'packages:\n  - apps/*\n',
  });
  const { output } = neural(['init', '--yes', '--skip-install'], app.folder);
  assert.ok(output.includes(`pnpm add -w "${spec('ui')}"`), output);
});

test('explains that no project is an Angular app', (t) => {
  const app = createApp(t, { ...NX, 'apps/shop/project.json': null });
  const { status, stderr } = neural(['init', '--yes'], app.folder);
  assert.equal(status, 1);
  assert.match(stderr, /No project\.json .* Angular application/);
});
