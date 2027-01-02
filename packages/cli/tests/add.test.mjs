import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  APP,
  createApp,
  dependsOn,
  fakeNpm,
  installed,
  neural,
  spec,
} from './app.mjs';

const root = JSON.parse(
  readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
);

test('--dry-run shows what each package needs', (t) => {
  const app = createApp(t);
  const { status, output } = neural(
    ['add', 'charts', '@neuralangular/angular-editor', '--dry-run'],
    app.folder,
  );
  assert.equal(status, 0, output);
  assert.ok(output.includes(`+ ${spec('charts')}`), output);
  assert.match(output, /\+ @tiptap\/core@\^3\.0\.0/);
  // The Editor imports them, but does not list them as peer dependencies.
  for (const name of ['katex', 'mermaid']) {
    assert.ok(output.includes(`+ ${name}@${root.dependencies[name]}`), name);
  }
  assert.equal(output.match(/\+ echarts@/g).length, 1);
  assert.match(output, /\+@import '@neuralangular\/angular-editor\/styles';/);
  assert.ok(!app.has('src/neural.css'));
});

test('installs the packages, and then writes the files', (t) => {
  const app = createApp(t);
  const { status, output } = neural(
    ['add', 'flow', '--yes'],
    app.folder,
    fakeNpm(app.folder, 0),
  );
  assert.equal(status, 0, output);
  assert.deepEqual(JSON.parse(app.read('npm.json')), ['install', spec('flow')]);
  assert.match(app.read('src/neural.css'), /angular-flow\/styles/);
  assert.match(output, /NFlowComponent/);
});

test('adds the Scheduler with its styles and the CDK', (t) => {
  const app = createApp(t);
  const { status, output } = neural(
    ['add', 'scheduler', '--dry-run'],
    app.folder,
  );
  assert.equal(status, 0, output);
  assert.ok(output.includes(`+ ${spec('scheduler')}`), output);
  assert.match(output, /\+ @angular\/cdk@/);
  assert.match(output, /\+@import '@neuralangular\/angular-scheduler\/styles';/);
});

test('Mobile needs Angular UI first', (t) => {
  const app = createApp(t);
  const before = neural(['add', 'mobile', '--yes'], app.folder);
  assert.equal(before.status, 1);
  assert.match(before.stderr, /needs Angular UI.*init/);

  const ready = createApp(t, dependsOn('@neuralangular/angular-ui'));
  neural(['init', '--yes', '--skip-install'], ready.folder);
  const after = neural(
    ['add', 'mobile', '--yes', '--skip-install'],
    ready.folder,
  );
  assert.equal(after.status, 0, after.output);
  assert.match(after.output, /@capacitor\/core@\^9/);
  assert.match(after.output, /npx cap init --web-dir dist\/shop\/browser/);
  assert.match(ready.read('src/app/app.config.ts'), /provideNeuralMobile\(\)/);
});

test('the steps of Capacitor use the package manager of the project', (t) => {
  const files = dependsOn('@neuralangular/angular-ui');
  files['package.json'] = files['package.json'].replace('npm@', 'pnpm@');
  const app = createApp(t, files);
  neural(['init', '--yes', '--skip-install'], app.folder);
  const args = ['add', 'mobile', '--yes', '--skip-install'];
  assert.match(
    neural(args, app.folder).output,
    /pnpm add -D @capacitor\/cli[\s\S]*pnpm add @capacitor\/android/,
  );
});

test('works with Angular 21, except for the packages that need 22', (t) => {
  const app = createApp(t, installed('@angular/core', '21.2.0'));
  const flow = neural(['add', 'flow', '--dry-run'], app.folder);
  assert.equal(flow.status, 0, flow.output);
  const mobile = neural(['add', 'mobile', '--dry-run'], app.folder);
  assert.equal(mobile.status, 1);
  assert.match(mobile.stderr, /needs Angular \^22.*21\.2\.0/);
});

test('says when there is nothing to do', (t) => {
  const app = createApp(
    t,
    dependsOn('@neuralangular/angular-charts', 'echarts'),
  );
  const { status, output } = neural(['add', 'charts', '--yes'], app.folder);
  assert.equal(status, 0, output);
  assert.match(output, /Angular Charts is already set up/);
  assert.equal(app.read('angular.json'), APP['angular.json']);
});

test('explains wrong names', (t) => {
  const { folder } = createApp(t);
  for (const [args, message] of [
    [['nope'], /Unknown package "nope".*charts, flow, editor, scheduler, mobile/],
    [['ui'], /To set up Angular UI, run .* init/],
    [[], /Choose what to add/],
  ]) {
    const { status, stderr } = neural(['add', ...args, '--yes'], folder);
    assert.equal(status, 1, stderr);
    assert.match(stderr, message);
  }
});
