import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/**
 * Packs the MCP server, installs the tarball in an empty project and runs the
 * server tests against that copy, so a wrong "files", "bin" or dependency in
 * package.json fails here.
 */
const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'neural-mcp-external-'));
const consumer = join(temp, 'consumer');

try {
  mkdirSync(consumer);
  for (const folder of ['mcp', 'flow']) {
    run('npm', ['pack', '--pack-destination', temp], join(root, 'packages', folder));
  }
  const tarballs = readdirSync(temp).filter((name) => name.endsWith('.tgz'));
  assert.equal(tarballs.length, 2, 'Expected both Flow and MCP tarballs.');
  writeFileSync(
    join(consumer, 'package.json'),
    JSON.stringify({ name: 'consumer', private: true, type: 'module' }),
  );
  run('npm', ['install', '--no-audit', '--no-fund', ...tarballs.map((file) => `../${file}`)], consumer);
  run('npm', ['exec', '--', 'neural-mcp', '--help'], consumer);

  writeFileSync(
    join(consumer, 'types.ts'),
    `import { createNeuralMcpServer, validateFlow, type Domain } from '@neuralangular/mcp';
const domains: Domain[] = ['ui'];
createNeuralMcpServer({ project: '.', domains });
// @ts-expect-error A graph has edges.
validateFlow({ nodes: [] });
`,
  );
  run(
    process.execPath,
    [
      resolve(root, 'node_modules/typescript/bin/tsc'),
      ...['--noEmit', '--strict', '--skipLibCheck'],
      ...['--module', 'nodenext', 'types.ts'],
    ],
    consumer,
  );

  run(
    process.execPath,
    ['--test', 'tests/server.test.mjs'],
    join(root, 'packages/mcp'),
    {
      NEURAL_FLOW_CONSUMER: consumer,
      NEURAL_MCP_BIN: join(
        consumer,
        'node_modules/@neuralangular/mcp/dist/bin.js',
      ),
    },
  );
  console.log('Neural MCP external consumer check passed.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}

function run(command, args, cwd, env = {}) {
  // npm is a .cmd file on Windows, which only runs through a shell.
  const shell = command === 'npm' && process.platform === 'win32';
  const result = spawnSync(command, args, {
    cwd,
    shell,
    stdio: 'inherit',
    timeout: 180_000,
    env: { ...process.env, ...env },
  });
  assert.equal(result.status, 0, `${command} ${args.join(' ')} failed.`);
}
