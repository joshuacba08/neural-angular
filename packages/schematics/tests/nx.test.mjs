import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HostTree } from '@angular-devkit/schematics';
import { listApps, mountNx, setupUi } from '../src/index.ts';
import { apply, newApp } from './app.mjs';

/** The files of an Angular app, in an Nx workspace that has other projects. */
async function nxTree({ root = 'apps/shop', build = {}, project = {} } = {}) {
  const app = await newApp();
  const at = (path) => (root ? `/${root}/${path}` : `/${path}`);
  const files = {
    '/nx.json': JSON.stringify({
      generators: { '@nx/angular:component': { style: 'css' } },
    }),
    [at('project.json')]: JSON.stringify(
      {
        name: 'shop',
        projectType: 'application',
        targets: {
          build: {
            executor: '@angular/build:application',
            options: {
              outputPath: `dist/${root || 'shop'}`,
              browser: at('src/main.ts').slice(1),
              styles: [at('src/styles.css').slice(1)],
              ...build.options,
            },
            ...(build.executor && { executor: build.executor }),
          },
          lint: { executor: '@nx/eslint:lint' },
        },
        ...project,
      },
      null,
      2,
    ),
    '/apps/api/project.json': JSON.stringify({
      name: 'api',
      projectType: 'application',
      targets: { build: { executor: '@nx/esbuild:esbuild' } },
    }),
    '/node_modules/other/project.json': '{ "name": "other" }',
  };
  for (const path of app.files.filter((name) => name.startsWith('/src/'))) {
    files[at(path.slice(1))] = app.readContent(path);
  }
  const base = new HostTree();
  for (const [path, text] of Object.entries(files)) base.create(path, text);
  return base.branch();
}

async function setUp(tree, options = {}) {
  const unmount = mountNx(tree);
  const apps = await listApps(tree);
  const warnings = await apply(setupUi({ project: 'shop', ...options }), tree);
  unmount();
  return { apps, warnings };
}

const readProject = (tree, path = '/apps/shop/project.json') =>
  JSON.parse(tree.readText(path));

test('saves the changes in the project.json of the app', async () => {
  const tree = await nxTree();
  const { apps } = await setUp(tree, { style: 'scss' });
  assert.deepEqual(
    apps.map(({ name, sourceRoot, browserOutput }) => [
      name,
      sourceRoot,
      browserOutput,
    ]),
    [['shop', 'apps/shop/src', 'dist/apps/shop/browser']],
  );
  assert.ok(!tree.exists('/angular.json'));
  assert.ok(!tree.actions.some(({ path }) => path === '/angular.json'));

  const { targets, generators } = readProject(tree);
  assert.deepEqual(targets.build.options.styles, [
    'apps/shop/src/neural.css',
    'apps/shop/src/styles.scss',
  ]);
  assert.equal(targets.build.options.inlineStyleLanguage, 'scss');
  assert.equal(targets.build.executor, '@angular/build:application');
  assert.deepEqual(targets.lint, { executor: '@nx/eslint:lint' });
  assert.deepEqual(generators, { '@nx/angular:component': { style: 'scss' } });
  assert.match(
    tree.readText('/apps/shop/src/app/app.config.ts'),
    /provideNeuralTheme/,
  );
});

test('supports an app in the root of the workspace', async () => {
  const tree = await nxTree({ root: '', project: { sourceRoot: './src' } });
  const { apps } = await setUp(tree);
  assert.equal(apps[0].sourceRoot, 'src');
  assert.deepEqual(
    readProject(tree, '/project.json').targets.build.options.styles,
    ['src/neural.css', 'src/styles.css'],
  );
});

test('keeps the executor and the tokens of Nx', async () => {
  const tree = await nxTree({
    build: {
      executor: '@nx/angular:webpack-browser',
      options: {
        browser: undefined,
        main: '{projectRoot}/src/main.ts',
        styles: ['{projectRoot}/src/styles.css'],
      },
    },
  });
  await setUp(tree);
  const { build } = readProject(tree).targets;
  assert.equal(build.executor, '@nx/angular:webpack-browser');
  assert.equal(build.options.main, '{projectRoot}/src/main.ts');
  assert.deepEqual(build.options.styles, [
    'apps/shop/src/neural.css',
    '{projectRoot}/src/styles.css',
  ]);
});

test('a second run changes nothing', async () => {
  const tree = await nxTree();
  await setUp(tree, { style: 'scss' });
  const next = tree.branch();
  const before = tree.readText('/apps/shop/project.json');
  await setUp(next, { style: 'scss' });
  assert.equal(next.readText('/apps/shop/project.json'), before);
});

test('leaves a workspace with angular.json as it is', async () => {
  const tree = await newApp();
  tree.create('/nx.json', '{}');
  const before = tree.readText('/angular.json');
  mountNx(tree)();
  assert.equal(tree.readText('/angular.json'), before);
});
