import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APP, createApp, dependsOn, installed, neural } from './app.mjs';

const UI = '@neuralangular/angular-ui';
const FLOW = '@neuralangular/angular-flow';
const EDITOR = '@neuralangular/angular-editor';
const ANGULAR = { '@angular/core': '^22.0.0' };

test('passes when everything is set up', (t) => {
  const app = createApp(t, {
    ...dependsOn(UI, FLOW),
    ...installed(UI, '0.4.0', { ...ANGULAR, echarts: '^6.1.0' }),
    ...installed(FLOW, '0.8.0', ANGULAR),
    ...installed('echarts', '6.1.0'),
  });
  neural(['init', '--yes', '--skip-install'], app.folder);
  neural(['add', 'flow', '--yes', '--skip-install'], app.folder);
  const { status, output } = neural(['doctor'], app.folder);
  assert.equal(status, 0, output);
  assert.match(output, /Angular UI 0\.4\.0/);
  assert.match(output, /Everything is set up/);
});

test('finds what is missing in the app, and how to fix it', (t) => {
  const app = createApp(t, {
    ...dependsOn(UI, FLOW),
    ...installed(UI, '0.4.0', ANGULAR),
    ...installed(FLOW, '0.8.0', ANGULAR),
  });
  const { status, output } = neural(['doctor'], app.folder);
  assert.equal(status, 1, output);
  assert.match(output, /does not call provideNeuralTheme\(\)/);
  assert.match(output, /does not load @neuralangular\/angular-flow\/styles/);
  assert.match(output, /npx @neuralangular\/cli init\r?\n/);
  assert.match(output, /npx @neuralangular\/cli add flow\r?\n/);
  assert.match(output, /5 problems found/);
  assert.equal(app.read('angular.json'), APP['angular.json']);
});

test('finds packages that are missing or have another version', (t) => {
  const app = createApp(t, {
    ...dependsOn(UI, FLOW, EDITOR),
    ...installed(UI, '0.4.0', { ...ANGULAR, echarts: '^6.1.0' }),
    ...installed(EDITOR, '0.5.0', {
      '@angular/core': '^23.0.0',
      '@tiptap/core': '^3.0.0',
    }),
    ...installed('echarts', '5.6.0'),
    ...installed('katex', '0.19.1'),
  });
  const { status, output } = neural(['doctor'], app.folder);
  assert.equal(status, 1, output);
  assert.match(output, /angular-flow is in package\.json, but it is not/);
  assert.match(output, /echarts is 5\.6\.0, and it needs \^6\.1\.0/);
  assert.match(output, /@angular\/core is 22\.3\.1, and it needs \^23\.0\.0/);
  assert.match(output, /mermaid is missing\. The app does not build/);
  assert.doesNotMatch(output, /katex is missing/);
  assert.match(output, /npm install\r?\n/);
  assert.match(
    output,
    /npm install "echarts@\^6\.1\.0" "@tiptap\/core@\^3\.0\.0" "mermaid@/,
  );
});

test('finds peers that pnpm keeps next to the package', (t) => {
  const app = createApp(t, {
    ...dependsOn(UI),
    [`node_modules/${UI}/package.json`]: JSON.stringify({
      version: '0.4.0',
      peerDependencies: { echarts: '^6.1.0' },
    }),
    [`node_modules/${UI}/node_modules/echarts/package.json`]: JSON.stringify({
      version: '6.1.0',
    }),
  });
  assert.doesNotMatch(neural(['doctor'], app.folder).output, /echarts/);
});

test('finds an import of the styles that Sass cannot read', (t) => {
  const app = createApp(t, {
    ...dependsOn(UI),
    ...installed(UI, '0.4.0', ANGULAR),
    'src/styles.scss': `@use '${UI}/styles';\n`,
  });
  assert.match(
    neural(['doctor'], app.folder).output,
    /src\/styles\.scss imports .* Sass cannot read/,
  );
});

test('with several apps, checks the packages that each one uses', (t) => {
  const workspace = JSON.parse(APP['angular.json']);
  workspace.projects.admin = {
    ...workspace.projects.shop,
    root: 'admin',
    sourceRoot: 'admin/src',
  };
  const app = createApp(t, {
    ...dependsOn(FLOW),
    ...installed(FLOW, '0.8.0', ANGULAR),
    'angular.json': JSON.stringify(workspace),
    'admin/src/graph.ts': `import { NFlowComponent } from '${FLOW}';`,
  });
  const { output } = neural(['doctor'], app.folder);
  assert.match(output, /1 problem found/);
  assert.match(output, /add flow --project admin/);
  assert.equal(neural(['doctor', '--project', 'shop'], app.folder).status, 0);
});

test('without Neural packages, says how to start', (t) => {
  const { status, output } = neural(['doctor'], createApp(t).folder);
  assert.equal(status, 0, output);
  assert.match(output, /Start with npx @neuralangular\/cli init/);
});
