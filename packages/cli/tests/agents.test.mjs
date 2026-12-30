import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp, createUiApp, neural } from './app.mjs';

const SERVER = { command: 'npx', args: ['-y', '@neuralangular/mcp'] };
const ALL = 'claude,codex,cursor,antigravity';

function init(app, agents) {
  const { status, output } = neural(
    ['init', '--yes', '--skip-install', '--agents', agents],
    app.folder,
  );
  assert.equal(status, 0, output);
  return output;
}

const count = (text, part) => text.split(part).length - 1;

test('a new app has the rules and the MCP server of each agent', (t) => {
  const app = createApp(t, { 'angular.json': null, 'package.json': null });
  const { status, output } = neural(
    [
      ...['new', 'my-app', '--yes', '--skip-install', '--agents', ALL],
      ...['--package-manager', 'pnpm'],
    ],
    app.folder,
  );
  assert.equal(status, 0, output);
  assert.match(output, /Claude, GPT \(Codex\), Cursor, Antigravity: the rules/);

  const rules = app.read('my-app/AGENTS.md');
  assert.match(rules, /^You are an expert in TypeScript, Angular/);
  assert.match(rules, /## Neural Angular/);
  assert.match(rules, /run `pnpm run build` and `pnpm run test`/);
  assert.equal(app.read('my-app/CLAUDE.md'), '@AGENTS.md\n');
  for (const path of [
    '.mcp.json',
    '.cursor/mcp.json',
    '.agents/mcp_config.json',
  ]) {
    assert.deepEqual(
      JSON.parse(app.read(`my-app/${path}`)),
      { mcpServers: { 'neural-angular': SERVER } },
      path,
    );
  }
  assert.equal(
    app.read('my-app/.codex/config.toml'),
    '[mcp_servers.neural-angular]\ncommand = "npx"\nargs = ["-y", "@neuralangular/mcp"]\n',
  );
});

test('writes only the files of the chosen agents', (t) => {
  const app = createApp(t);
  init(app, 'cursor');
  assert.ok(app.has('AGENTS.md') && app.has('.cursor/mcp.json'));
  assert.ok(!app.has('CLAUDE.md') && !app.has('.mcp.json'));
  assert.ok(!app.has('.codex/config.toml') && !app.has('.agents'));

  const other = createApp(t);
  neural(['init', '--yes', '--skip-install'], other.folder);
  assert.ok(!other.has('AGENTS.md'));
});

test('keeps what the project has, and a second run changes nothing', (t) => {
  const app = createUiApp(t, {
    'AGENTS.md': '# Shop\r\n\r\nWrite in Spanish.\r\n',
    'CLAUDE.md': '# Claude\n',
    '.mcp.json': JSON.stringify({ mcpServers: { github: { command: 'gh' } } }),
    '.codex/config.toml': 'model = "gpt"\n',
    '.cursor/mcp.json': JSON.stringify({
      mcpServers: { 'neural-angular': { command: 'mine' } },
    }),
  });
  init(app, ALL);
  const rules = app.read('AGENTS.md');
  assert.ok(rules.startsWith('# Shop\r\n\r\nWrite in Spanish.\r\n'), rules);
  assert.equal(count(rules, '\n'), count(rules, '\r\n'));
  assert.doesNotMatch(rules, /You are an expert/);
  assert.equal(app.read('CLAUDE.md'), '# Claude\n\n@AGENTS.md\n');
  assert.deepEqual(JSON.parse(app.read('.mcp.json')).mcpServers, {
    github: { command: 'gh' },
    'neural-angular': SERVER,
  });
  assert.match(
    app.read('.codex/config.toml'),
    /^model = "gpt"\n\n\[mcp_servers\.neural-angular\]/,
  );
  assert.deepEqual(JSON.parse(app.read('.cursor/mcp.json')).mcpServers, {
    'neural-angular': { command: 'mine' },
  });

  const files = [
    'AGENTS.md',
    'CLAUDE.md',
    '.mcp.json',
    '.codex/config.toml',
    '.cursor/mcp.json',
    '.agents/mcp_config.json',
  ];
  const before = files.map((path) => app.read(path));
  assert.doesNotMatch(init(app, ALL), /Files to change/);
  assert.deepEqual(
    files.map((path) => app.read(path)),
    before,
  );

  // An old block gets the new rules, and the text around it stays.
  app.write(
    'AGENTS.md',
    `${rules.replace('## Neural Angular', '## Old')}\r\nMore rules.\r\n`,
  );
  init(app, 'codex');
  assert.equal(app.read('AGENTS.md'), `${rules}\r\nMore rules.\r\n`);
});

test('explains which agents there are', (t) => {
  for (const [command, app] of [
    [['new', 'my-app'], createApp(t, { 'angular.json': null })],
    [['init'], createApp(t)],
  ]) {
    const { status, stderr } = neural(
      [...command, '--yes', '--agents', 'claude,nope'],
      app.folder,
    );
    assert.equal(status, 1);
    assert.match(stderr, /"nope". Use one of: claude, codex, cursor, antigr/);
    assert.ok(!app.has('AGENTS.md'));
  }
});
