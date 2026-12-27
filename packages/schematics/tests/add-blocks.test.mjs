import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addBlocks } from '../src/index.ts';
import { apply, newApp } from './app.mjs';

const folder = 'src/app/blocks';
const files = new Map([
  ['hero/index.ts', 'export {};\n'],
  ['shared/focus.ts', 'export {};\n'],
]);

test('copies the files', async () => {
  const tree = await newApp();
  assert.deepEqual(await apply(addBlocks({ folder, files }), tree), []);
  assert.equal(
    tree.readText('/src/app/blocks/shared/focus.ts'),
    'export {};\n',
  );
});

test('keeps the files that changed, unless it can overwrite them', async () => {
  const tree = await newApp();
  tree.create('/src/app/blocks/hero/index.ts', '// mine\n');
  tree.create('/src/app/blocks/shared/focus.ts', 'export {};\r\n');

  const warnings = await apply(addBlocks({ folder, files }), tree);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /hero\/index\.ts/);
  assert.doesNotMatch(warnings[0], /focus/);
  assert.equal(tree.readText('/src/app/blocks/hero/index.ts'), '// mine\n');

  const all = addBlocks({ folder, files, overwrite: true });
  assert.deepEqual(await apply(all, tree), []);
  assert.equal(tree.readText('/src/app/blocks/hero/index.ts'), 'export {};\n');
});
