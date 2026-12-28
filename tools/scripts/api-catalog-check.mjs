// HU-API-007. Builds and serves temporary copies of examples/angular-ssr to
// check that adding, changing and removing a route only takes its own file, and
// that the browser output never includes the server registry.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const example = resolve('examples/angular-ssr');
const generator = resolve('packages/api/dist/cli/neural-api.js');
const cli = resolve('node_modules/@angular/cli/bin/ng.js');
const generated = ['api.generated.ts', 'api.catalog.json'];
const running = new Set();
const copies = [];

function start(cwd, args, env = {}) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, NG_CLI_ANALYTICS: 'false', ...env },
    windowsHide: true,
  });
  const task = { child, output: '' };
  child.stdout.on('data', (chunk) => (task.output += chunk));
  child.stderr.on('data', (chunk) => (task.output += chunk));
  task.closed = new Promise((done) => child.on('close', done));
  running.add(task);
  void task.closed.then(() => running.delete(task));
  return task;
}
async function run(cwd, args) {
  const task = start(cwd, args);
  assert.equal(await task.closed, 0, task.output);
}
function stop(task) {
  // `ng serve` has worker processes, which Windows does not end by itself.
  if (process.platform === 'win32' && task.child.exitCode === null) {
    execFileSync('taskkill', ['/pid', String(task.child.pid), '/t', '/f'], {
      stdio: 'ignore',
    });
  } else task.child.kill();
  return task.closed;
}

/** Same depth as the example, so its relative paths still work. */
function copy() {
  mkdirSync('tmp', { recursive: true });
  const root = mkdtempSync(resolve('tmp/api-catalog-'));
  copies.push(root);
  for (const name of readdirSync(example)) {
    if (/^(src|public|tsconfig.*\.json)$/.test(name)) {
      cpSync(join(example, name), join(root, name), { recursive: true });
    }
  }
  const { targets } = JSON.parse(
    readFileSync(join(example, 'project.json'), 'utf8').replaceAll(
      'examples/angular-ssr/',
      '',
    ),
  );
  const { build, serve } = targets;
  const architect = {
    build: {
      builder: build.executor,
      options: {
        ...build.options,
        outputPath: 'dist',
        statsJson: true,
        progress: false,
      },
      configurations: build.configurations,
      defaultConfiguration: build.defaultConfiguration,
    },
    serve: {
      builder: serve.executor,
      options: { buildTarget: 'app:build:development' },
    },
  };
  writeFileSync(
    join(root, 'angular.json'),
    JSON.stringify({
      version: 1,
      cli: { cache: { enabled: false } },
      projects: { app: { root: '', projectType: 'application', architect } },
    }),
  );
  const server = (name) => join(root, 'src/server', name);
  return {
    root,
    server,
    generated: () =>
      generated.map((name) => readFileSync(server(name), 'utf8')),
  };
}

/** What a clean checkout does: generate, then build. */
async function build(app) {
  for (const name of generated) rmSync(app.server(name), { force: true });
  await run(app.root, [generator]);
  await run(app.root, [cli, 'build']);
  return app.generated();
}

/** Files of the example and of the API package that the browser downloads. */
function browserInputs(app) {
  const { outputs } = JSON.parse(
    readFileSync(join(app.root, 'dist/browser-stats.json'), 'utf8'),
  );
  return Object.values(outputs).flatMap(({ inputs }) =>
    Object.keys(inputs).map((file) => file.replaceAll('\\', '/')),
  );
}

async function freePort() {
  const server = createServer();
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address();
  await new Promise((done) => server.close(done));
  return port;
}
async function request(port, path, init) {
  const response = await fetch(`http://localhost:${port}${path}`, init);
  const json = response.headers.get('content-type')?.includes('json');
  const body = await response.text();
  // The Angular fallback answers unknown URLs with a page.
  return json ? `${response.status} ${body}` : 'page';
}
async function until(task, port, path, expected) {
  let last;
  for (let i = 0; i < 900; i += 1) {
    last = await request(port, path).catch((error) => String(error));
    if (last === expected) return;
    await delay(100);
  }
  assert.fail(`${path}: expected ${expected}, got ${last}\n${task.output}`);
}

async function checkBuild(app) {
  const inputs = browserInputs(app);
  assert.ok(inputs.some((file) => file.endsWith('products.contract.ts')));
  const leaked = inputs.filter((file) =>
    /(^|\/)src\/server\/|packages\/api\/src\/(server|cli)\/|packages\/ssr\/server\//.test(
      file,
    ),
  );
  assert.deepEqual(leaked, [], 'server files in the browser');

  const port = await freePort();
  const task = start(app.root, ['dist/server/server.mjs'], {
    PORT: String(port),
  });
  try {
    await until(
      task,
      port,
      '/api/products/42',
      '200 {"id":"42","name":"Notebook","price":12.5}',
    );
    return await request(port, '/api/products');
  } finally {
    await stop(task);
  }
}

async function checkDevelopment(app) {
  const port = await freePort();
  const watch = start(app.root, [generator, '--watch']);
  const task = start(app.root, [cli, 'serve', '--port', String(port)], {
    PORT: String(port),
  });
  const route = (
    path,
  ) => `import { defineEndpoint } from '@neuralangular/angular-api';
import { defineHandler } from '@neuralangular/angular-api/server';
import * as z from 'zod/mini';
export const readHealth = defineHandler(
  defineEndpoint({ id: 'health', method: 'GET', path: '${path}', response: z.string() }),
  { handler: () => 'ok' },
);
`;
  try {
    await until(task, port, '/api/products', '200 []');
    assert.equal(await request(port, '/api/health'), 'page');
    writeFileSync(app.server('health.api.ts'), route('/api/health'));
    await until(task, port, '/api/health', '200 "ok"');
    writeFileSync(app.server('health.api.ts'), route('/api/status'));
    await until(task, port, '/api/status', '200 "ok"');
    assert.equal(await request(port, '/api/health'), 'page');
    rmSync(app.server('health.api.ts'));
    await until(task, port, '/api/status', 'page');
    await until(task, port, '/api/products', '200 []');
  } catch (error) {
    error.message += `\n${watch.output}`;
    throw error;
  } finally {
    await Promise.all([stop(watch), stop(task)]);
  }
}

const seconds = () => `${Math.round(process.uptime())} s`;
try {
  await run(process.cwd(), [
    generator,
    '--project',
    join(example, 'tsconfig.app.json'),
    '--openapi',
    'openapi.mjs',
    '--check',
  ]);
  const [a, b] = [copy(), copy()];
  const [first, second] = await Promise.all([build(a), build(b)]);
  assert.deepEqual(first, second);
  assert.deepEqual(
    first,
    generated.map((name) =>
      readFileSync(join(example, 'src/server', name), 'utf8').replaceAll(
        '\r\n',
        '\n',
      ),
    ),
  );
  assert.equal(await checkBuild(a), '200 []');
  console.log(`PASS two clean builds with the same catalog (${seconds()})`);

  rmSync(a.server('product-store.api.ts'));
  const [third] = await Promise.all([build(a), checkDevelopment(b)]);
  console.log(`PASS add, change and remove in ng serve (${seconds()})`);
  assert.notDeepEqual(third, first);
  assert.doesNotMatch(third.join(), /products\.(list|create)|product-store/);
  assert.equal(await checkBuild(a), 'page');
  console.log(`PASS third build without the removed routes (${seconds()})`);
} finally {
  await Promise.all([...running].map(stop));
  for (const root of copies) {
    rmSync(root, { recursive: true, force: true, maxRetries: 5 });
  }
}
