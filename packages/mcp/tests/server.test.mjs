// Talks to the server over stdio with a real MCP client. NEURAL_MCP_BIN can
// point to an installed copy of the server.
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const bin =
  process.env.NEURAL_MCP_BIN ??
  fileURLToPath(new URL('../dist/bin.js', import.meta.url));
const project = mkdtempSync(join(tmpdir(), 'neural-mcp-'));
const uiFolder = join(project, 'node_modules/@neuralangular/angular-ui');
let client;

before(async () => {
  writeFileSync(join(project, 'package.json'), '{}');
  client = await connect();
});

after(async () => {
  await client?.close();
  rmSync(project, { recursive: true, force: true });
});

test('offers read-only tools and blueprint prompts with descriptions', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(({ name }) => name).sort(), [
    'audit_ui',
    'design_theme',
    'get_api',
    'get_design_rules',
    'get_page_blueprint',
    'get_project_context',
    'get_recipe',
    'search',
    'validate_flow',
    'validate_usage',
  ]);
  for (const tool of tools) {
    assert.ok(tool.description);
    assert.equal(tool.annotations?.readOnlyHint, true);
  }
  assert.match(client.getInstructions() ?? '', /get_project_context/);
  assert.match(client.getInstructions() ?? '', /get_page_blueprint/);
  assert.match(client.getInstructions() ?? '', /audit_ui/);

  const { prompts } = await client.listPrompts();
  assert.deepEqual(prompts.map(({ name }) => name).sort(), [
    'blueprint-audit',
    'blueprint-page',
    'blueprint-theme',
  ]);
  const pagePrompt = await client.getPrompt({
    name: 'blueprint-page',
    arguments: { goal: 'Analytics dashboard', colorScheme: 'dark' },
  });
  assert.match(pagePrompt.messages[0].content.text, /get_page_blueprint/);
  assert.match(pagePrompt.messages[0].content.text, /audit_ui/);
});

test('serves design rules, page blueprints, theme designer and UI audit', async () => {
  const rules = await call('get_design_rules', {
    topics: ['tokens', 'anti-slop'],
    tokenGroups: ['surface'],
  });
  assert.match(rules, /Design Tokens/);
  assert.match(rules, /Visual Restraint/);
  assert.match(rules, /--n-surface-1/);

  const catalog = await call('get_page_blueprint', {});
  assert.match(catalog, /ai-workspace/);
  assert.match(catalog, /analytics-dashboard/);

  const blueprint = await call('get_page_blueprint', {
    query: 'saas analytics charts',
    colorScheme: 'light',
    density: 'compact',
  });
  assert.match(
    blueprint,
    /Page Blueprint: Executive & Product Analytics Dashboard/,
  );
  assert.match(blueprint, /NKpiChartCard/);
  assert.match(blueprint, /Light mode:/);
  assert.match(blueprint, /Compact density:/);

  const missingBp = await client.callTool({
    name: 'get_page_blueprint',
    arguments: { id: 'does-not-exist' },
  });
  assert.equal(missingBp.isError, true);

  const presets = await call('design_theme', {});
  assert.match(presets, /obsidian-emerald/);

  const theme = await call('design_theme', {
    preset: 'obsidian-emerald',
    radiusMd: 8,
  });
  assert.match(theme, /All contrast checks passed/);
  assert.match(theme, /defineNeuralTheme/);
  assert.match(theme, /--n-radius-md: 8px/);

  const badTheme = await client.callTool({
    name: 'design_theme',
    arguments: { primary: 'purple' },
  });
  assert.equal(badTheme.isError, true);

  const audit = await call('audit_ui', {
    code: '<n-button variant="primary"><n-icon name="plus" /></n-button>',
    styles: '.card { background: #123456; }',
  });
  assert.match(audit, /Icon-only <n-button>/);
  assert.match(audit, /#123456/);
});

test('finds components by what they do', async () => {
  const firstNames = async (query) =>
    [...(await call('search', { query })).matchAll(/^- (\S+)/gm)].map(
      ([, name]) => name,
    );
  assert.ok((await firstNames('file upload')).includes('NDropzone'));
  assert.ok((await firstNames('streaming chat')).includes('streaming-chat'));
  assert.ok(
    (await firstNames('flow minimap')).includes('NFlowMiniMapComponent'),
  );
  assert.equal((await firstNames('NTable'))[0], 'NTable');
  assert.equal((await firstNames('login form'))[0], 'sign-in-form');
  assert.equal((await firstNames('markdown editor'))[0], 'document-editor');
  assert.equal((await firstNames('dark mode'))[0], 'NeuralThemeService');
  assert.ok(
    (await firstNames('editor comments')).includes('NEditorCommentsPanel'),
  );
  assert.ok((await firstNames('kpi sparkline')).includes('NKpiChartCard'));
  assert.ok((await firstNames('vibration')).includes('NeuralMobileService'));
  for (const query of ['site navigation', 'topbar', 'hamburger menu']) {
    assert.ok((await firstNames(query)).includes('NNavbar'), query);
  }
  assert.match(await call('search', { query: 'zzzz' }), /Nothing matches/);
});

test('describes components, services, types and functions', async () => {
  const button = await call('get_api', { names: ['n-button'] });
  assert.match(
    button,
    /import \{ NButton \} from '@neuralangular\/angular-ui'/,
  );
  assert.match(button, /- variant: 'primary'/);
  const table = await call('get_api', { names: ['NTable'] });
  assert.match(table, /\[\(selection\)\]/);
  assert.match(table, /interface NTableColumn/);
  assert.match(
    await call('get_api', { names: ['NFlowNode'] }),
    /import \{ type NFlowNode \}/,
  );
  assert.match(
    await call('get_api', { names: ['provideNeuralTheme'] }),
    /provideNeuralTheme\(/,
  );
  const mobile = await call('get_api', { names: ['NeuralMobileService'] });
  assert.match(mobile, /- keyboardOpen: Signal<boolean>/);
  assert.match(mobile, /- haptic\(/);
  const unknown = await client.callTool({
    name: 'get_api',
    arguments: { names: ['NFilesCard'] },
  });
  assert.equal(unknown.isError, true);
  assert.match(unknown.content[0].text, /NFileCard/);
});

test('gives recipes that pass its own checks and UI audit', async () => {
  const ids = [...(await call('get_recipe', {})).matchAll(/^- ([\w-]+):/gm)];
  assert.equal(ids.length, 11);
  for (const [, id] of ids) {
    const recipe = await call('get_recipe', { id });
    const code = /```ts\n([\s\S]*?)\n```/.exec(recipe)?.[1];
    assert.ok(code, id);
    const report = await call('validate_usage', { code });
    assert.match(report, /No problems found/, `${id}: ${report}`);
    assert.match(report, /Templates checked: 1/);
    const audit = await call('audit_ui', { code, strictSsr: true });
    assert.doesNotMatch(audit, /## Errors/, `${id}: ${audit}`);
  }
});

test('checks graphs', async () => {
  const node = { id: 'a', position: { x: 0, y: 0 }, data: {} };
  assert.match(
    await call('validate_flow', { nodes: [node], edges: [] }),
    /No problems found/,
  );
  assert.match(
    await call('validate_flow', {
      nodes: [node],
      edges: [{ id: '1', source: 'a', target: 'b' }],
    }),
    /Error: Edge "1" has the target "b"/,
  );
});

test('uses the manifest of the installed package', async () => {
  assert.match(
    await call('get_project_context', {}),
    /angular-ui .* \(bundled with this server\)\. The package is not installed/,
  );
  mkdirSync(join(uiFolder, 'ai'), { recursive: true });
  writeFileSync(
    join(uiFolder, 'package.json'),
    JSON.stringify({ name: '@neuralangular/angular-ui', version: '9.9.9' }),
  );
  assert.match(
    await call('get_project_context', {}),
    /The project has 9\.9\.9, which has no readable manifest/,
  );
  for (const unreadable of ['{', 'null', '{"schemaVersion":1}']) {
    writeFileSync(join(uiFolder, 'ai/manifest.json'), unreadable);
    assert.match(
      await call('get_project_context', {}),
      /The project has 9\.9\.9, which has no readable manifest/,
    );
  }
  writeFileSync(
    join(uiFolder, 'ai/manifest.json'),
    JSON.stringify({
      schemaVersion: 1,
      package: '@neuralangular/angular-ui',
      declarations: [
        {
          name: 'NFuture',
          kind: 'component',
          selector: 'n-future',
          source: '',
          inputs: [],
          outputs: [],
        },
      ],
      services: [],
      types: [],
      symbols: [],
    }),
  );
  const api = await call('get_api', { names: ['n-future'] });
  assert.match(api, /# NFuture/);
  assert.match(api, /9\.9\.9 \(installed in this project\)/);
  rmSync(uiFolder, { recursive: true });
});

if (process.env.NEURAL_FLOW_CONSUMER) {
  test('reads the packaged Flow API from the external project', async () => {
    const consumer = process.env.NEURAL_FLOW_CONSUMER;
    const require = createRequire(join(consumer, 'package.json'));
    const manifest = require('@neuralangular/angular-flow/ai/manifest.json');
    assert.equal(manifest.package, '@neuralangular/angular-flow');
    const flowClient = await connect(consumer, '--domains', 'flow');
    try {
      for (const name of [
        'NFlowQuickAddComponent',
        'NFlowPresenceLayerComponent',
      ]) {
        const api = await flowClient.callTool({
          name: 'get_api',
          arguments: { names: [name] },
        });
        const text = api.content[0].text;
        assert.ok(!api.isError, text);
        assert.match(text, /angular-flow .* \(installed in this project\)/);
        const declaration = manifest.declarations.find(
          (item) => item.name === name,
        );
        assert.ok(
          declaration?.description && text.includes(declaration.description),
          text,
        );
      }
    } finally {
      await flowClient.close();
    }
  });
}

test('reads styles, theme, SSR, routes and providers of the project', async () => {
  mkdirSync(join(project, 'src'), { recursive: true });
  writeFileSync(
    join(project, 'src/styles.css'),
    `@import '@neuralangular/angular-ui/styles';\n:root { --n-radius-md: 10px; }`,
  );
  writeFileSync(
    join(project, 'src/app.config.ts'),
    `export const appConfig = { providers: [provideNeuralTheme({ defaultTheme: 'light', motionScheme: 'expressive', themes: [defineNeuralTheme({ name: 'brand', colorScheme: 'light' })] })] };`,
  );
  writeFileSync(
    join(project, 'src/app.routes.ts'),
    'export const routes = [];',
  );
  writeFileSync(
    join(project, 'src/app.routes.server.ts'),
    'export const serverRoutes = [];',
  );
  const context = await call('get_project_context', {});
  assert.match(context, /Styles: loaded in src\/styles\.css/);
  assert.match(context, /provideNeuralTheme\(\): in src\/app\.config\.ts/);
  assert.match(context, /provideNeuralIcons\(\): not found/);
  assert.match(context, /defaultTheme=light, motionScheme=expressive/);
  assert.match(context, /custom themes in src\/app\.config\.ts/);
  assert.match(context, /CSS token overrides: src\/styles\.css/);
  assert.match(context, /SSR: enabled \(src\/app\.routes\.server\.ts\)/);
  assert.match(context, /Routes: src\/app\.routes\.ts/);
  assert.match(context, /install @neuralangular\/angular-charts echarts with/);
  assert.match(
    context,
    /install @neuralangular\/angular-editor @tiptap\/core .* with/,
  );
});

test('limits the domains', async () => {
  const uiOnly = await connect(project, '--domains', 'ui');
  try {
    const { tools } = await uiOnly.listTools();
    assert.ok(!tools.some(({ name }) => name === 'validate_flow'));
    const recipes = await uiOnly.callTool({
      name: 'get_recipe',
      arguments: {},
    });
    assert.doesNotMatch(recipes.content[0].text, /workflow-editor/);
    const blueprints = await uiOnly.callTool({
      name: 'get_page_blueprint',
      arguments: {},
    });
    assert.match(blueprints.content[0].text, /ai-workspace/);
    assert.doesNotMatch(blueprints.content[0].text, /workflow-studio/);
  } finally {
    await uiOnly.close();
  }
});

test('explains wrong options', () => {
  for (const args of [
    ['--domains', 'nothing'],
    ['--project', join(project, 'missing')],
    ['--unknown'],
  ]) {
    const result = spawnSync(process.execPath, [bin, ...args], {
      encoding: 'utf8',
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Usage: neural-mcp/);
    assert.equal(result.stdout, '');
  }
});

async function connect(directory = project, ...args) {
  const connected = new Client({ name: 'neural-mcp-tests', version: '1.0.0' });
  await connected.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [bin, '--project', directory, ...args],
    }),
  );
  return connected;
}

async function call(name, args) {
  const result = await client.callTool({ name, arguments: args });
  assert.ok(!result.isError, result.content[0]?.text);
  return result.content[0].text;
}
