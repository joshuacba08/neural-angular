import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { blocks } from '../../../apps/site/src/data/blocks.ts';
import { createApp, createUiApp, neural } from './app.mjs';

const templates = new URL('../../../templates/blocks/', import.meta.url);
const read = (path) =>
  readFileSync(new URL(path, templates), 'utf8').replaceAll('\r\n', '\n');

test('--list shows every block of the templates', () => {
  const { stdout } = neural(['block', '--list']);
  const slugs = readdirSync(fileURLToPath(templates)).filter(
    (name) => name !== 'shared',
  );
  assert.deepEqual(blocks.map(({ slug }) => slug).toSorted(), slugs.toSorted());
  for (const slug of slugs) {
    assert.match(stdout, new RegExp(`^  ${slug} `, 'm'));
  }
});

test('copies a block with the shared files that it uses', (t) => {
  const app = createUiApp(t);
  const { status, output } = neural(
    ['block', 'api-keys', '--yes', '--skip-install'],
    app.folder,
  );
  assert.equal(status, 0, output);
  for (const path of [
    'api-keys/index.ts',
    'api-keys/api-keys.html',
    'api-keys/api-keys.store.ts',
    'shared/focus.ts',
    'shared/workspace.css',
  ]) {
    assert.equal(app.read(`src/app/blocks/${path}`), read(path), path);
  }
  assert.ok(!app.has('src/app/blocks/shared/auth.css'));
  assert.match(
    output,
    /import \{ ApiKeysManager \} from '\.\/blocks\/api-keys';/,
  );
  assert.match(output, /\/blocks\/application\/navigation\/api-keys/);
});

test('--path chooses the folder', (t) => {
  const app = createUiApp(t);
  const args = ['--yes', '--skip-install', '--path'];
  const inside = neural(
    ['block', 'sign-in', ...args, '.\\src\\ui\\'],
    app.folder,
  );
  assert.equal(inside.status, 0, inside.output);
  assert.ok(app.has('src/ui/sign-in/sign-in.ts'));
  assert.ok(app.has('src/ui/shared/auth.css'));
  assert.match(inside.output, /provideSignIn \} from '\.\.\/ui\/sign-in'/);
  for (const path of ['../other', '/tmp/x', 'C:\\x', '.']) {
    const outside = neural(['block', 'hero', ...args, path], app.folder);
    assert.equal(outside.status, 1, path);
    assert.match(outside.stderr, /inside the workspace/);
  }
});

test('keeps the changes of the person, unless --overwrite', (t) => {
  const app = createUiApp(t);
  const args = ['block', 'hero', '--yes', '--skip-install'];
  const path = 'src/app/blocks/hero/hero.html';
  neural(args, app.folder);
  writeFileSync(join(app.folder, path), '<h1>Mine</h1>');
  const second = neural(args, app.folder);
  assert.equal(second.status, 0, second.output);
  assert.match(second.output, /stay as they are.*--overwrite/);
  assert.equal(app.read(path), '<h1>Mine</h1>');
  neural([...args, '--overwrite'], app.folder);
  assert.equal(app.read(path), read('hero/hero.html'));
});

test('explains what is wrong', (t) => {
  const { folder } = createApp(t);
  for (const [args, message] of [
    [['block', 'nope'], /Unknown block "nope".*--list/],
    [['block'], /Choose the blocks.*--list/],
    [['block', 'hero'], /The blocks need Angular UI.*init/],
    [['add', 'pricing'], /pricing is a block.*block pricing/],
  ]) {
    const { status, stderr } = neural([...args, '--yes'], folder);
    assert.equal(status, 1, stderr);
    assert.match(stderr, message);
  }
});
