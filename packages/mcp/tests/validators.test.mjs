import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  auditUi,
  contrastRatio,
  describeDesignRules,
  designNeuralTheme,
  matchBlueprints,
  PAGE_BLUEPRINTS,
  THEME_PRESETS,
  validateFlow,
  validateUsage,
} from '../dist/index.js';
import { defineNeuralTheme } from '../../ui/src/theme/define-theme.ts';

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
const mobile = manifestOf('mobile');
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
        edge('3', 'refund', 'code', { markerEnd: 'none' }),
      ],
    },
    flow,
  );
  assert.deepEqual(errors, []);
  assert.equal(warnings.length, 5);
  // It can be a symbol of the application.
  assert.match(
    warnings.shift(),
    /the shape "star"\. Register it in \[shapes\], or use one of: rectangle, rounded/,
  );
  assert.match(warnings[0], /no source handle "sum"\. Use one of: total/);
  assert.match(warnings[1], /Set "sourceHandle" to one of: approve, reject/);
  assert.match(warnings[2], /no target handle "price"\. Use one of: amount/);
  assert.match(
    warnings[3],
    /"refund", of type "subflow", has no source handle/,
  );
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
    check(
      '<n-chart><n-chart-series name="2026" type="pie" /></n-chart>',
    ).join(),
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

test('every page blueprint only references real manifest symbols and recipes', () => {
  const allManifests = [ui, flow, charts, editor, mobile];
  const exported = new Set(
    allManifests.flatMap((manifest) => [
      ...manifest.declarations.map((d) => d.name),
      ...manifest.services.map((s) => s.name),
      ...manifest.types.map((t) => t.name),
      ...manifest.symbols.map((s) => s.name),
    ]),
  );
  const recipeIds = new Set(
    JSON.parse(
      readFileSync(new URL('../recipes/index.json', import.meta.url), 'utf8'),
    ).map((recipe) => recipe.id),
  );
  assert.ok(PAGE_BLUEPRINTS.length >= 12);
  for (const blueprint of PAGE_BLUEPRINTS) {
    for (const recipeId of blueprint.relatedRecipes ?? []) {
      assert.ok(
        recipeIds.has(recipeId),
        `Blueprint "${blueprint.id}" references unknown recipe "${recipeId}"`,
      );
    }
    for (const symbol of blueprint.components) {
      assert.ok(
        exported.has(symbol),
        `Blueprint "${blueprint.id}" references unknown symbol "${symbol}"`,
      );
    }
    for (const part of blueprint.layoutAnatomy) {
      for (const symbol of part.components) {
        assert.ok(
          exported.has(symbol),
          `Blueprint "${blueprint.id}" anatomy "${part.region}" references unknown symbol "${symbol}"`,
        );
      }
    }
  }
});

test('matches page blueprints by intent and respects enabled domains', () => {
  assert.equal(
    matchBlueprints('streaming ai chat assistant', ['ui'])[0]?.id,
    'ai-workspace',
  );
  assert.equal(
    matchBlueprints('saas kpi charts dashboard', ['ui', 'charts'])[0]?.id,
    'analytics-dashboard',
  );
  assert.equal(
    matchBlueprints('workflow node canvas', ['ui', 'flow'])[0]?.id,
    'workflow-studio',
  );
  assert.ok(
    !matchBlueprints('workflow node canvas', ['ui']).some(
      (bp) => bp.id === 'workflow-studio',
    ),
  );
});

test('designs themes with WCAG 2.1 contrast verification', () => {
  assert.equal(contrastRatio([255, 255, 255], [0, 0, 0]), 21);
  for (const preset of THEME_PRESETS) {
    const designed = designNeuralTheme({ preset: preset.name });
    assert.equal(designed.name, preset.name);
    assert.match(designed.typescript, /defineNeuralTheme/);
    assert.match(
      designed.css,
      new RegExp(`data-n-theme-preset="${preset.name}"`),
    );
    assert.ok(
      designed.checks.every((check) => check.passed),
      `Preset "${preset.name}" failed contrast: ${JSON.stringify(designed.checks.filter((c) => !c.passed))}`,
    );
  }
  const lowContrast = designNeuralTheme({
    name: 'low-contrast',
    colorScheme: 'dark',
    primary: '#1a1a2e',
    base: '#0a0a15',
  });
  const failed = lowContrast.checks.filter((check) => !check.passed);
  assert.ok(failed.length >= 1);
  assert.ok(failed.some((check) => Boolean(check.suggestion)));

  assert.throws(
    () => designNeuralTheme({ primary: 'not-a-hex' }),
    /Invalid hex color/,
  );
});

test('derives the same tokens as defineNeuralTheme()', () => {
  for (const input of [
    ...THEME_PRESETS.map(({ name }) => ({ preset: name })),
    { primary: '#f59e0b' },
    { primary: '#b45309', tertiary: '#84cc16', colorScheme: 'light' },
    { primary: '#fff', secondary: '#ff0', danger: '#e11d48', radiusMd: 0 },
  ]) {
    const { name, colorScheme, radiusMd, colors, tokens } =
      designNeuralTheme(input);
    assert.deepEqual(
      tokens,
      defineNeuralTheme({ name, colorScheme, radiusMd, colors }).tokens,
      JSON.stringify(input),
    );
  }
});

test('formats filtered design rules and token groups', () => {
  const ssrOnly = describeDesignRules({ topics: ['ssr'] });
  assert.match(ssrOnly, /SSR & Hydration Safety/);
  assert.doesNotMatch(ssrOnly, /Token Reference/);

  const surfaceTokens = describeDesignRules({
    topics: ['anti-slop'],
    tokenGroups: ['surface'],
  });
  assert.match(surfaceTokens, /Visual Restraint/);
  assert.match(surfaceTokens, /--n-surface-1/);
});

test('audits UI for API, tokens, accessibility, SSR, Angular and design', () => {
  const clean = `
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NButton, NIcon } from '@neuralangular/angular-ui';
@Component({
  selector: 'app-clean',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NButton, NIcon],
  styles: [\`
    .bar { background: var(--n-surface-1); color: var(--n-text-1); border: 1px solid var(--n-border-1); }
  \`],
  template: \`
    <div class="bar">
      <n-button variant="primary">Save</n-button>
      <n-button variant="ghost" aria-label="Close"><n-icon name="x" /></n-button>
    </div>
  \`,
})
export class CleanComponent {}`;
  assert.deepEqual(auditUi(clean, [ui]), {
    errors: [],
    warnings: [],
    templates: 1,
  });

  const flawed = `
import { Component } from '@angular/core';
import { NButton, NIcon, NGlowCard } from '@neuralangular/angular-ui';
@Component({
  selector: 'app-flawed',
  imports: [NButton, NIcon, NGlowCard],
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [\`.box { background: #112233; outline: none; }\`],
  template: \`
    <div *ngIf="ready" style="color: #ff00ff">
      <p>Lorem ipsum dolor sit amet</p>
      <img src="/hero.png" />
      <n-button variant="huge">Bad</n-button>
      <n-button><n-icon name="x" /></n-button>
      <n-glow-card>1</n-glow-card>
      <n-glow-card>2</n-glow-card>
      <n-glow-card>3</n-glow-card>
    </div>
  \`,
})
export class FlawedComponent {
  saved = localStorage.getItem('x');
}`;
  const report = auditUi(flawed, [ui], { strictSsr: true });
  const errorMessages = report.errors
    .map((e) => `${e.category}:${e.message}`)
    .join('\n');
  const warningMessages = report.warnings
    .map((w) => `${w.category}:${w.message}`)
    .join('\n');
  assert.match(errorMessages, /api:.*variant="huge"/);
  assert.match(errorMessages, /accessibility:.*Icon-only <n-button>/);
  assert.match(errorMessages, /accessibility:.*<img>/);
  assert.match(errorMessages, /ssr:.*localStorage/);
  assert.match(warningMessages, /tokens:.*#112233/);
  assert.match(warningMessages, /tokens:.*inline style/);
  assert.match(warningMessages, /accessibility:.*outline/);
  assert.match(warningMessages, /angular:.*\*ngIf/);
  assert.match(warningMessages, /angular:.*OnPush/);
  assert.match(warningMessages, /design:.*Lorem ipsum/);
  assert.match(warningMessages, /design:.*3 <n-glow-card>/);

  // OnPush is the default from Angular 22, so a component does not declare it.
  const plain = auditUi(
    `import { Component } from '@angular/core';
@Component({ selector: 'app-plain', template: '<p>Hi</p>' })
export class PlainComponent {}`,
    [ui],
  );
  assert.deepEqual(plain.warnings, []);

  // Guarded browser access does not trigger SSR error.
  const guarded = `
import { afterNextRender, ChangeDetectionStrategy, Component } from '@angular/core';
@Component({
  selector: 'app-ssr',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<p>Hi</p>',
})
export class SsrSafeComponent {
  constructor() {
    afterNextRender(() => {
      window.scrollTo(0, 0);
    });
  }
}`;
  assert.equal(auditUi(guarded, [ui], { strictSsr: true }).errors.length, 0);
});

test('a symbol of another entry point must come from it', () => {
  const importOf = (name, entry) =>
    `import { ${name} } from '@neuralangular/angular-flow${entry}';`;
  assert.deepEqual(problemsOf(importOf('treeLayout', '/layouts')), []);
  assert.deepEqual(problemsOf(importOf('layeredLayout', '/core')), []);
  assert.deepEqual(problemsOf(importOf('treeLayout', '')), [
    'treeLayout is exported by "@neuralangular/angular-flow/layouts", not by "@neuralangular/angular-flow".',
  ]);
  assert.deepEqual(problemsOf(importOf('N_FLOW_RECORD_TYPES', '/notations')), []);
  assert.deepEqual(problemsOf(importOf('N_FLOW_RECORD_TYPES', '')), [
    'N_FLOW_RECORD_TYPES is exported by "@neuralangular/angular-flow/notations", not by "@neuralangular/angular-flow".',
  ]);
  // The same for a component, when it is imported and when it is missing.
  assert.deepEqual(problemsOf(importOf('NFlowExportComponent', '/export')), []);
  assert.deepEqual(problemsOf(importOf('NFlowExportComponent', '')), [
    'NFlowExportComponent is exported by "@neuralangular/angular-flow/export", not by "@neuralangular/angular-flow".',
  ]);
  assert.ok(
    problemsOf(
      `${importOf('NFlowComponent', '')}\n<n-flow><n-flow-export /></n-flow>`,
    ).includes(
      'NFlowExportComponent is used but not imported. Add it to the import from "@neuralangular/angular-flow/export".',
    ),
  );
});
