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
      edge('2', 'call', 'step', { sourceHandle: 'out', targetHandle: 'west' }),
    ],
  };
  assert.deepEqual(validateFlow(graph, flow), { errors: [], warnings: [] });
  assert.match(
    validateFlow(
      { ...graph, edges: [edge('1', 'call', 'start')] },
      flow,
    ).warnings.join(),
    /type "trigger", which has no target handle/,
  );
  const older = { ...flow, declarations: [] };
  assert.match(
    validateFlow(graph, older).warnings.join(),
    /type "trigger"\. Register it/,
  );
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
    /type "output", which has no source handle/,
    /no source handle "missing"/,
    /type "agent"\. Register it/,
    /repeats the connection of edge "3"/,
    /to itself/,
  ]) {
    assert.match(warnings, expected);
  }
});
