import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { validateFlow, validateUsage } from '../dist/index.js';

const manifestOf = (domain) =>
  JSON.parse(
    readFileSync(
      new URL(`../dist/knowledge/${domain}.json`, import.meta.url),
      'utf8',
    ),
  ).manifest;
const ui = manifestOf('ui');
const flow = manifestOf('flow');
const charts = manifestOf('charts');
const editor = manifestOf('editor');
const problemsOf = (code) => validateUsage(code, [ui, flow]).problems;
const node = (id, rest = {}) => ({
  id,
  position: { x: 0, y: 0 },
  data: {},
  ...rest,
});
const edge = (id, source, target, rest = {}) => ({
  id,
  source,
  target,
  ...rest,
});
const component = (imports, template, names = imports) => `
import { Component } from '@angular/core';
import { ${names} } from '@neuralangular/angular-ui';
@Component({ selector: 'app-x', imports: [${imports}], template: \`${template}\` })
export class X {}`;

test('accepts correct code', () => {
  const code = component(
    'NButton',
    '<n-button variant="primary" (click)="go()">Go</n-button>',
  );
  assert.deepEqual(validateUsage(code, [ui, flow]), {
    problems: [],
    templates: 1,
  });
});

test('finds inputs, values and tags that do not exist', () => {
  const problems = problemsOf(
    '<n-button colour="red" variant="huge">Go</n-button><n-buton />',
  ).join('\n');
  assert.match(problems, /colour/);
  assert.match(problems, /variant="huge"/);
  assert.match(problems, /n-buton/);
});

test('finds missing and wrong imports', () => {
  assert.match(
    problemsOf(component('NButton', '<n-badge>New</n-badge>')).join('\n'),
    /NBadge is used but not imported/,
  );
  assert.match(
    problemsOf(
      component('NButton', '<n-badge>New</n-badge>', 'NButton, NBadge'),
    ).join('\n'),
    /NBadge is used but is not in the "imports"/,
  );
  assert.match(
    problemsOf(component('NFlowComponent', '<n-flow />')).join('\n'),
    /NFlowComponent is exported by "@neuralangular\/angular-flow"/,
  );
  assert.match(
    problemsOf(
      `import { NButton } from '@neuralangular/angular-ui/button';`,
    ).join('\n'),
    /is not an entry point/,
  );
});

test('checks each component of a file on its own', () => {
  const code = `
import { NButton, NCard, NBadge } from '@neuralangular/angular-ui';
@Component({ selector: 'app-a', imports: [NButton], template: '<n-button>A</n-button>' })
export class A {}
@Component({ selector: 'app-b', imports: [NCard], template: '<n-card><n-badge>B</n-badge></n-card>' })
export class B {}`;
  assert.deepEqual(validateUsage(code, [ui]), {
    problems: ['NBadge is used but is not in the "imports" of the component.'],
    templates: 2,
  });
});

test('accepts components imported through an alias or an index file', () => {
  const code = component('NButton', '<n-button>Go</n-button>');
  assert.deepEqual(
    problemsOf(code.replace('@neuralangular/angular-ui', './ui')),
    [],
  );
});

test('accepts the components of the project', () => {
  const code = `
import { SignIn } from './sign-in';
@Component({ selector: 'n-side', template: '<ng-content />' })
export class Side {}
@Component({
  selector: 'app-x',
  imports: [SignIn, Side],
  template: '<n-sign-in [gateway]="x" /><n-side /><n-missing />',
})
export class X {}`;
  assert.deepEqual(
    problemsOf(code).map((problem) => /<([\w-]+)>/.exec(problem)?.[1]),
    ['n-missing'],
  );
});

test('does not read markup in the strings of other files', () => {
  const code = 'export const example = `\n<n-buton>${label}</n-buton>\n`;';
  assert.deepEqual(validateUsage(code, [ui]), { problems: [], templates: 0 });
});

test('says when there is no template to check', () => {
  assert.equal(validateUsage('export class X {}', [ui]).templates, 0);
});

test('accepts a correct graph, with groups and custom handles', () => {
  const report = validateFlow(
    {
      nodes: [
        node('group', { type: 'group' }),
        node('in', { type: 'input', parentId: 'group', extent: 'parent' }),
        node('agent', { type: 'agent' }),
      ],
      edges: [
        edge('1', 'in', 'agent', { type: 'smoothstep' }),
        edge('2', 'agent', 'agent', { sourceHandle: 'retry' }),
      ],
      nodeTypes: { agent: { sources: ['done', 'retry'], targets: [null] } },
      allowSelfConnections: true,
    },
    flow,
  );
  assert.deepEqual(report, { errors: [], warnings: [] });
});

test('knows the nodes that the installed version includes', () => {
  const graph = {
    nodes: [
      node('start', { type: 'trigger' }),
      node('call', { type: 'http' }),
      node('step', { type: 'shape' }),
    ],
    edges: [
      edge('1', 'start', 'call', { sourceHandle: 'out', targetHandle: 'in' }),
      edge('2', 'call', 'step', { sourceHandle: 'out', targetHandle: 'in' }),
    ],
  };
  assert.deepEqual(validateFlow(graph, flow), { errors: [], warnings: [] });
  assert.match(
    validateFlow(
      { ...graph, edges: [edge('1', 'call', 'start')] },
      flow,
    ).warnings.join(),
    /of type "trigger", has no target handle/,
  );
  const older = { ...flow, declarations: [] };
  assert.match(
    validateFlow(graph, older).warnings.join(),
    /type "trigger"\. Register it/,
  );
});

test('knows the ports that the nodes define', () => {
  const graph = {
    nodes: [
      node('code', {
        type: 'code',
        data: { inputs: [{ name: 'text' }], outputs: [{ name: 'total' }] },
      }),
      node('review', {
        type: 'shape',
        appearance: { shape: 'diamond' },
        shapePorts: [
          { id: 'order', type: 'target' },
          { id: 'approve', type: 'source' },
          { id: 'reject', type: 'source' },
        ],
      }),
      node('refund', {
        type: 'subflow',
        data: { inputs: [{ id: 'amount' }], outputs: [] },
      }),
    ],
    edges: [
      edge('1', 'code', 'review', {
        sourceHandle: 'total',
        targetHandle: 'order',
      }),
      edge('2', 'review', 'refund', {
        sourceHandle: 'reject',
        targetHandle: 'amount',
      }),
    ],
  };
  assert.deepEqual(validateFlow(graph, flow), { errors: [], warnings: [] });

  const { errors, warnings } = validateFlow(
    {
      nodes: [...graph.nodes, node('x', { appearance: { shape: 'star' } })],
      edges: [
        edge('1', 'code', 'review', { sourceHandle: 'sum' }),
        edge('2', 'review', 'refund', { targetHandle: 'price' }),
        edge('3', 'refund', 'code'),
      ],
    },
    flow,
  );
  assert.match(errors.join(), /appearance\.shape "star"\. Use one of: rectangle/);
  assert.equal(warnings.length, 4);
  assert.match(warnings[0], /no source handle "sum"\. Use one of: total/);
  assert.match(warnings[1], /Set "sourceHandle" to one of: approve, reject/);
  assert.match(warnings[2], /no target handle "price"\. Use one of: amount/);
  assert.match(warnings[3], /"refund", of type "subflow", has no source handle/);
});

test('checks charts', () => {
  const check = (template) =>
    validateUsage(template, [ui, flow, charts]).problems;
  assert.deepEqual(
    check(
      '<n-chart title="Sales"><n-chart-series name="2026" type="bar" [data]="sales" /></n-chart>',
    ),
    [],
  );
  assert.match(
    check('<n-chart><n-chart-series name="2026" type="pie" /></n-chart>').join(),
    /does not accept type="pie".*needs the required input "data"/,
  );
});

test('checks the editor', () => {
  const code = (imports, template) => `
import { Component } from '@angular/core';
import { ${imports} } from '@neuralangular/angular-editor';
@Component({ selector: 'app-x', imports: [${imports}], template: \`${template}\` })
export class X {}`;
  const check = (...args) =>
    validateUsage(code(...args), [ui, editor]).problems.join('\n');
  assert.equal(
    check(
      'NEditorRoot, NEditorContent',
      '<n-editor-root [(markdown)]="doc" mode="notion"><n-editor-content /></n-editor-root>',
    ),
    '',
  );
  assert.match(check('NEditor', '<n-editor mode="word" />'), /mode="word"/);
  assert.match(check('NEditor', '<n-editor [content]="doc" />'), /content/);
});

test('finds errors that stop a graph from working', () => {
  const errors = validateFlow(
    {
      nodes: [
        node('a', { parentId: 'b' }),
        node('b', { parentId: 'a' }),
        node('e'),
        node('e'),
        node('c', { parentId: 'nobody', status: 'sleeping' }),
        { id: 'd', data: {} },
        {},
      ],
      edges: [edge('1', 'a', 'ghost'), edge('1', 'a', 'b', { type: 'curly' })],
    },
    flow,
  ).errors.join('\n');
  for (const expected of [
    /"e" appears more than once/,
    /"a" is inside itself/,
    /parent "nobody"/,
    /status "sleeping"/,
    /"d" needs "position"/,
    /nodes\[6\] needs an "id"/,
    /target "ghost"/,
    /Edge "1" appears more than once/,
    /type "curly"/,
  ]) {
    assert.match(errors, expected);
  }
});

test('warns about graphs that draw something unexpected', () => {
  const warnings = validateFlow(
    {
      nodes: [
        node('a'),
        node('out', { type: 'output' }),
        node('x', { type: 'agent' }),
      ],
      edges: [
        edge('1', 'out', 'a'),
        edge('2', 'a', 'out', { sourceHandle: 'missing' }),
        edge('3', 'a', 'x'),
        edge('4', 'a', 'x'),
        edge('5', 'a', 'a'),
      ],
    },
    flow,
  ).warnings.join('\n');
  for (const expected of [
    /of type "output", has no source handle/,
    /no source handle "missing"/,
    /type "agent"\. Register it/,
    /repeats the connection of edge "3"/,
    /to itself/,
  ]) {
    assert.match(warnings, expected);
  }
});
