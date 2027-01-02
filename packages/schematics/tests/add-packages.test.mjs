import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addPackages, inspectApp, setupUi } from '../src/index.ts';
import { apply, buildOptions, newApp } from './app.mjs';

const add = (tree, ...ids) => apply(addPackages('shop', ids), tree);
const UI = setupUi({ project: 'shop', theme: { name: 'dark' } });

test('loads the styles of each package after the ones of Angular UI', async () => {
  const tree = await newApp({ style: 'scss' });
  await apply(UI, tree);
  await add(tree, 'flow', 'editor');
  assert.equal(
    tree.readText('/src/neural.css'),
    `@import '@neuralangular/angular-ui/styles';
@import '@neuralangular/angular-flow/styles';
@import 'katex/dist/katex.min.css';
@import '@neuralangular/angular-editor/styles';
`,
  );
  assert.deepEqual(buildOptions(tree).styles, [
    'src/neural.css',
    'src/styles.scss',
  ]);
});

test('works in an app without Angular UI', async () => {
  const tree = await newApp();
  await add(tree, 'flow');
  assert.equal(
    tree.readText('/src/neural.css'),
    "@import '@neuralangular/angular-flow/styles';\n",
  );
});

test('adds the import before the rules of the file', async () => {
  const tree = await newApp();
  await apply(UI, tree);
  tree.overwrite(
    '/src/neural.css',
    "@import url('@neuralangular/angular-ui/styles') layer(ui);\n:root { --n-radius-md: 4px; }\n",
  );
  await add(tree, 'flow');
  assert.equal(
    tree.readText('/src/neural.css'),
    "@import url('@neuralangular/angular-ui/styles') layer(ui);\n@import '@neuralangular/angular-flow/styles';\n:root { --n-radius-md: 4px; }\n",
  );
});

test('Charts needs no change in the app', async () => {
  const tree = await newApp();
  const before = tree.files.map((path) => [path, tree.readContent(path)]);
  await add(tree, 'charts');
  assert.deepEqual(
    tree.files.map((path) => [path, tree.readContent(path)]),
    before,
  );
});

test('registers Mobile once, also when another file has it', async () => {
  const tree = await newApp();
  await apply(UI, tree);
  await add(tree, 'mobile');
  await add(tree, 'mobile');
  const config = tree.readText('/src/app/app.config.ts');
  assert.equal(config.match(/provideNeuralMobile\(\)/g).length, 1);
  assert.match(config, /^ {4}provideNeuralMobile\(\)$/m);

  const other = await newApp();
  other.create('/src/app/native.ts', 'export const x = provideNeuralMobile();');
  await add(other, 'mobile');
  assert.doesNotMatch(
    other.readText('/src/app/app.config.ts'),
    /provideNeuralMobile/,
  );
});

test('a second run changes nothing', async () => {
  const tree = await newApp();
  await add(tree, 'flow', 'editor', 'scheduler', 'mobile');
  const before = tree.files.map((path) => [path, tree.readContent(path)]);
  await add(tree, 'flow', 'editor', 'scheduler', 'mobile');
  assert.deepEqual(
    tree.files.map((path) => [path, tree.readContent(path)]),
    before,
  );
});

test('inspectApp finds what is missing', async () => {
  const tree = await newApp({ style: 'scss' });
  const empty = await inspectApp(tree, 'shop');
  assert.deepEqual(empty.ui.missingProviders, [
    'provideNeuralTheme',
    'provideNeuralIcons',
    'provideNeuralOverlay',
  ]);
  assert.equal(empty.editor.missingStyles.length, 2);
  assert.equal(empty.flow.used, false);

  await apply(UI, tree);
  await add(tree, 'flow', 'editor', 'scheduler', 'mobile');
  tree.create(
    '/src/app/graph.ts',
    "import { runFlow } from '@neuralangular/angular-flow/core';",
  );
  const ready = await inspectApp(tree, 'shop');
  for (const status of Object.values(ready)) {
    assert.deepEqual(status.missingStyles, []);
    assert.deepEqual(status.missingProviders, []);
  }
  assert.equal(ready.flow.used, true);
  assert.equal(ready.charts.used, false);
});

test('reads an app with a file in another encoding', async () => {
  const tree = await newApp();
  tree.create('/src/app/old.ts', Buffer.from('// a\xf1o', 'latin1'));
  await add(tree, 'mobile');
  assert.match(
    tree.readText('/src/app/app.config.ts'),
    /provideNeuralMobile\(\)/,
  );
});

test('inspectApp follows local imports and ignores comments', async () => {
  const tree = await newApp();
  tree.create(
    '/src/theme/vendor.css',
    "@import '@neuralangular/angular-flow/styles';",
  );
  tree.overwrite(
    '/src/styles.css',
    "@import './theme/vendor.css';\n/* @import '@neuralangular/angular-editor/styles'; */",
  );
  const { flow, editor } = await inspectApp(tree, 'shop');
  assert.deepEqual(flow.missingStyles, []);
  assert.equal(editor.missingStyles.length, 2);
});
