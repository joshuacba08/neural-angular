/**
 * Demonstration B of docs/scrum/EP-API.md. Installs the packed API package with
 * npm in new Angular CLI applications outside this workspace, and follows
 * docs/api/migrate-from-express.md step by step, including the way back.
 *
 *   --only latest,minimum,csr   Run some of the applications.
 *   --keep                      Leave the temporary folder for inspection.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { createServer as createSocket } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const root = resolve(import.meta.dirname, '../..');
const fixture = join(root, 'fixtures/external-angular-api-consumer');
const windows = process.platform === 'win32';
const read = (path) => readFileSync(path, 'utf8');
const args = process.argv.slice(2);
const only = args.includes('--only')
  ? args[args.indexOf('--only') + 1]?.split(',')
  : undefined;

/** The oldest and the newest versions admitted by the peer dependencies. */
const APPS = {
  latest: { ssr: 'packed' },
  minimum: {
    // The published SSR package, and the oldest Node that Angular 22 accepts.
    ssr: '0.3.0',
    versions: {
      '@angular/common': '22.0.0',
      '@angular/compiler': '22.0.0',
      '@angular/core': '22.0.0',
      '@angular/platform-browser': '22.0.0',
      '@angular/platform-server': '22.0.0',
      '@angular/router': '22.0.0',
      '@angular/ssr': '22.0.0',
      '@angular/build': '22.0.0',
      '@angular/cli': '22.0.0',
      '@angular/compiler-cli': '22.0.0',
      express: '4.22.2',
      '@types/express': '^4.17.21',
      jsdom: '^28.0.0',
      typescript: '6.0.2',
      vitest: '^4.0.8',
      node: '22.22.3',
    },
  },
  csr: {},
};
for (const name of only ?? []) assert.ok(name in APPS, `Unknown app: ${name}`);

// Nx points it at the packages of this workspace, and the applications would
// find them there instead of failing.
delete process.env.NODE_PATH;

const work = realpathSync(mkdtempSync(join(tmpdir(), 'neural-api-consumer-')));
const started = Date.now();
const seconds = () => Math.round((Date.now() - started) / 1000);
const children = new Set();
let browser;

/**
 * `ng build` sometimes dies inside native code on Windows, about once in a
 * hundred runs, also outside this script. Only that is tried again, and once.
 */
const CRASHES = [0xc0000005, 'SIGSEGV'];

/** Run a program, and show its output only when it fails. */
function run(command, params, cwd, retry = true) {
  return new Promise((done, reject) => {
    // npm is a script on Windows. Its arguments here have no special characters.
    const [file, list] =
      windows && command === 'npm'
        ? ['cmd.exe', ['/d', '/c', 'npm', ...params]]
        : [command, params];
    const child = spawn(file, list, {
      cwd,
      env: { ...process.env, NG_CLI_ANALYTICS: 'false', CI: 'true' },
      windowsHide: true,
      timeout: 240_000,
    });
    let output = '';
    child.stdout.on('data', (data) => (output += data));
    child.stderr.on('data', (data) => (output += data));
    child.on('error', reject);
    child.on('close', (code, signal) => {
      const result = signal ?? code;
      if (result === 0) done(output);
      else if (retry && CRASHES.includes(result)) {
        console.warn(`  WARNING native crash, trying again: ${cwd} ${params}`);
        run(command, params, cwd, false).then(done, reject);
      } else
        reject(
          new Error(`${command} ${params.join(' ')} → ${result}\n${output}`),
        );
    });
  });
}

function edit(file, from, to) {
  const source = read(file).replaceAll('\r\n', '\n');
  assert.equal(source.split(from).length, 2, `${file} must contain: ${from}`);
  writeFileSync(file, source.replace(from, to));
}

async function pack(name) {
  const directory = join(work, 'packed', name);
  mkdirSync(directory, { recursive: true });
  await run(
    'npm',
    ['pack', '--ignore-scripts', '--silent', '--pack-destination', directory],
    join(root, 'packages', name),
  );
  const [file] = readdirSync(directory);
  return `file:${join(directory, file).replaceAll('\\', '/')}`;
}

function freePort() {
  return new Promise((done) => {
    const socket = createSocket().listen(0, () => {
      const { port } = socket.address();
      socket.close(() => done(port));
    });
  });
}

/** Start the built server, run the checks and always stop it. */
async function serve(app, checks) {
  const port = await freePort();
  const child = spawn(app.node, ['dist/shop/server/server.mjs'], {
    cwd: app.directory,
    env: { ...process.env, PORT: String(port) },
    windowsHide: true,
  });
  children.add(child);
  let log = '';
  child.stdout.on('data', (data) => (log += data));
  child.stderr.on('data', (data) => (log += data));
  const base = `http://localhost:${port}`;
  try {
    for (let i = 0; !log.includes('Listening'); i++) {
      assert.ok(i < 150 && child.exitCode === null, 'No server.\n' + log);
      await new Promise((done) => setTimeout(done, 100));
    }
    await checks({
      base,
      get: (path) => fetch(base + path),
      send: (path, body) =>
        fetch(base + path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
    });
  } catch (error) {
    error.message += `\n--- server log\n${log}`;
    throw error;
  } finally {
    const closed = new Promise((done) => child.once('close', done));
    if (child.exitCode === null) {
      child.kill();
      await closed;
    }
    children.delete(child);
  }
}

/** The routes that nobody migrated, and the page rendered by the server. */
async function checkRest({ get, send }) {
  const health = await get('/api/health');
  assert.equal(typeof (await health.json()).products, 'number');
  const feedback = await send('/api/feedback', { text: 'hi' });
  assert.equal(feedback.status, 202);
  assert.deepEqual(await feedback.json(), { received: 'hi' });
  const page = await get('/');
  assert.equal(page.status, 200);
  assert.match(await page.text(), /id="product"[^>]*>\s*Notebook · 12\.5/);
}

/** The public URL does not change. Only who answers it does. */
async function checkRead({ get }, handledBy) {
  const found = await get('/api/products/42');
  assert.equal(found.status, 200);
  assert.deepEqual(await found.json(), {
    id: '42',
    name: 'Notebook',
    price: 12.5,
  });
  // Middleware mounted before both handlers still runs.
  assert.equal(found.headers.get('x-shop'), 'middleware');
  assert.equal(
    found.headers.get('x-handled-by'),
    handledBy === 'express' ? 'express' : null,
  );
  assert.equal((await get('/api/products/0')).status, 404);
  // Express sends the supplier's wrong price. The contract does not.
  const broken = await get('/api/products/broken');
  assert.equal(broken.status, handledBy === 'express' ? 200 : 500);
}

async function checkNoWrite({ send }) {
  const answer = await send('/api/products', { name: 'Pen', price: 1 });
  assert.notEqual(answer.status, 201);
}

async function create(name, spec, api, ssr) {
  const directory = join(work, name);
  cpSync(fixture, directory, { recursive: true });
  const manifest = JSON.parse(read(join(directory, 'package.json')));
  const { dependencies, devDependencies } = manifest;
  dependencies['@neuralangular/angular-api'] = api;
  if (spec.ssr) {
    dependencies['@neuralangular/angular-ssr'] =
      spec.ssr === 'packed' ? ssr : spec.ssr;
  } else {
    for (const key of [
      '@angular/platform-server',
      '@angular/router',
      '@angular/ssr',
      'express',
    ])
      delete dependencies[key];
    delete devDependencies['@types/express'];
    delete manifest.scripts.prebuild;
  }
  for (const [key, version] of Object.entries(spec.versions ?? {})) {
    (key in dependencies ? dependencies : devDependencies)[key] = version;
  }
  writeFileSync(
    join(directory, 'package.json'),
    JSON.stringify(manifest, null, 2),
  );
  // npm rejects incompatible peer versions unless it is told not to.
  await run(
    'npm',
    ['install', '--no-audit', '--no-fund', '--prefer-offline'],
    directory,
  );

  const modules = join(directory, 'node_modules');
  const version = (key) =>
    JSON.parse(read(join(modules, key, 'package.json'))).version;
  const node = spec.versions?.node
    ? join(modules, 'node/bin', windows ? 'node.exe' : 'node')
    : process.execPath;
  const label = [
    'Node ' + (await run(node, ['--version'], directory)).trim(),
    'Angular ' + version('@angular/core'),
    'CLI ' + version('@angular/cli'),
    'TypeScript ' + version('typescript'),
    ...(spec.ssr
      ? [
          'Express ' + version('express'),
          `SSR ${version('@neuralangular/angular-ssr')} (${spec.ssr === 'packed' ? 'packed' : 'npm'})`,
        ]
      : []),
  ].join(', ');
  const app = {
    name,
    directory,
    modules,
    node,
    label,
    path: (...parts) => join(directory, ...parts),
    exec: (script, ...params) =>
      run(node, [join(modules, script), ...params], directory),
    add: (step) =>
      cpSync(join(directory, 'migration', step), directory, {
        recursive: true,
      }),
  };
  app.build = () => {
    // A failed build must not leave the previous one to be checked.
    rmSync(app.path('dist'), { recursive: true, force: true });
    return app.exec('@angular/cli/bin/ng.js', 'build');
  };
  app.generate = (...params) =>
    app.exec('@neuralangular/angular-api/dist/cli/neural-api.js', ...params);
  await checkPackage(app, !!spec.ssr);
  return app;
}

/** The document of the contracts, from a module that the build also checks. */
async function checkOpenApi(app) {
  writeFileSync(
    app.path('src/openapi.ts'),
    `import { createOpenApi } from '@neuralangular/angular-api/openapi';
import * as z from 'zod/mini';
import { createProduct } from './contracts/create-product.contract';
import { getProduct } from './contracts/get-product.contract';

export default createOpenApi([getProduct, createProduct], {
  info: { title: 'Shop', version: '1.0.0' },
  toJsonSchema: (schema, io) => z.toJSONSchema(schema, { io }),
});
`,
  );
  await app.generate('--openapi', 'src/openapi.ts');
  await app.generate('--openapi', 'src/openapi.ts', '--check');
  const { paths } = JSON.parse(read(app.path('src/server/openapi.json')));
  assert.deepEqual(Object.keys(paths), ['/api/products', '/api/products/{id}']);
}

/** Exports and declarations, as the installed copy offers them. */
async function checkPackage(app, server) {
  const name = '@neuralangular/angular-api';
  const entries = [
    '',
    '/angular',
    '/openapi',
    '/testing',
    ...(server ? ['/server', '/ssr'] : []),
  ];
  if (!server) {
    for (const key of ['@neuralangular/angular-ssr', 'express'])
      assert.ok(!existsSync(join(app.modules, key)), key);
  }
  writeFileSync(
    app.path('exports.mjs'),
    `import '@angular/compiler';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const installed = join(import.meta.dirname, 'node_modules');
for (const entry of ${JSON.stringify(entries)}) {
  const url = import.meta.resolve('${name}' + entry);
  assert.ok(fileURLToPath(url).startsWith(installed), url);
  assert.ok(Object.keys(await import(url)).length > 0, entry);
}
await assert.rejects(import('${name}/dist/index.js'), {
  code: 'ERR_PACKAGE_PATH_NOT_EXPORTED',
});
`,
  );
  await run(app.node, ['exports.mjs'], app.directory);

  // Our declarations are checked too, under both module resolutions.
  writeFileSync(
    app.path('entries.mts'),
    entries
      .map((entry, i) => `export * as e${i} from '${name}${entry}';\n`)
      .join(''),
  );
  for (const module of ['NodeNext', 'preserve']) {
    await app.exec(
      'typescript/bin/tsc',
      '--ignoreConfig',
      '--noEmit',
      '--strict',
      '--target',
      'ES2022',
      '--module',
      module,
      '--types',
      'node',
      'entries.mts',
    );
  }
}

function browserFiles(app) {
  const directory = app.path('dist/shop/browser');
  return readdirSync(directory, { recursive: true })
    .filter((file) => file.endsWith('.js'))
    .map((file) => read(join(directory, file)))
    .join('\n');
}

function checkBrowserCode(app) {
  const code = browserFiles(app);
  assert.ok(code.includes('/api/products/:id'));
  assert.ok(!code.includes('neural:server-only-module'));
  assert.ok(!code.includes('does not match its contract'), 'testing entry');
}

async function open(url, prepare) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await prepare?.(page);
  const writes = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') writes.push(request.url());
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  return { page, writes, errors, close: () => context.close() };
}

/**
 * A visit in a real browser: HTTP requests for the product, from the server or
 * the browser, and times that the server looked it up.
 */
async function countVisit(http) {
  const health = async () => (await http.get('/api/health')).json();
  const before = await health();
  const view = await open(http.base);
  await text(view.page, '#product', 'Notebook · 12.5');
  assert.deepEqual(view.errors, []);
  await view.close();
  const after = await health();
  return [after.reads - before.reads, after.finds - before.finds];
}

/** HTTP requests for the product while the server renders the page. */
async function countPageReads(http) {
  const reads = async () =>
    (await (await http.get('/api/health')).json()).reads;
  const before = await reads();
  assert.match(await (await http.get('/')).text(), /Notebook · 12\.5/);
  return (await reads()) - before;
}

const text = (page, selector, expected) =>
  page
    .locator(selector, { hasText: expected })
    .waitFor({ state: 'visible', timeout: 10_000 });

async function migrate(app) {
  const server = app.path('src/server.ts');
  const step = (message) =>
    console.log(`  ${app.name}: ${message} · ${seconds()} s`);

  await app.build();
  await serve(app, async (http) => {
    await checkRead(http, 'express');
    await checkRest(http);
  });
  step('Express only');

  // 1. One read, mounted by hand above the body parser and the old handler.
  app.add('read');
  edit(
    server,
    "import express from 'express';\n",
    "import { mountApi } from '@neuralangular/angular-api/server';\nimport express from 'express';\n",
  );
  edit(
    server,
    "import { countFinds, countProducts, findProduct } from './server/products';\n",
    "import { readProduct } from './server/get-product.api';\nimport { countFinds, countProducts, findProduct } from './server/products';\n",
  );
  edit(
    server,
    'app.use(express.json());\n',
    'mountApi(app, [readProduct]);\n\napp.use(express.json());\n',
  );
  await app.build();
  checkBrowserCode(app);
  await serve(app, async (http) => {
    await checkRead(http, 'contract');
    await checkRest(http);
    assert.equal(await countPageReads(http), 1);
    // Private unless the contract says otherwise: the browser asks again.
    assert.deepEqual(await countVisit(http), [2, 2]);
    // Only the exact URL moved.
    const slash = await http.get('/API/products/42/');
    assert.equal(slash.headers.get('x-handled-by'), 'express');
    // The contract owns every method of its URL.
    const other = await http.send('/api/products/42', {});
    assert.equal(other.status, 405);
    assert.equal(other.headers.get('allow'), 'GET');
  });
  step('one read, mounted by hand');

  // 2. A write, and the generated registry.
  app.add('write');
  edit(
    server,
    "import { readProduct } from './server/get-product.api';\n",
    "import { apiRoutes } from './server/api.generated';\n",
  );
  edit(server, 'mountApi(app, [readProduct]);', 'mountApi(app, apiRoutes);');
  edit(
    app.path('src/contracts/get-product.contract.ts'),
    "  path: '/api/products/:id',\n",
    "  path: '/api/products/:id',\n  public: true,\n",
  );
  // The pages read inside the process from here on.
  edit(server, 'import { mountApi }', 'import { createLocalApi, mountApi }');
  edit(
    server,
    'const angularApp =',
    'const localApi = createLocalApi(apiRoutes);\nconst angularApp =',
  );
  edit(
    server,
    '.handle(req)',
    '.handle(req, localApi({ clientIp: req.socket.remoteAddress }))',
  );
  const config = app.path('src/app/app.config.server.ts');
  edit(
    config,
    'import { appConfig }',
    "import { provideLocalApi } from '@neuralangular/angular-api/ssr';\nimport { appConfig }",
  );
  edit(config, '  providers: [\n', '  providers: [\n    provideLocalApi(),\n');
  const generated = () =>
    ['api.generated.ts', 'api.catalog.json'].map((file) =>
      read(app.path('src/server', file)),
    );
  const operations = () =>
    JSON.parse(generated()[1]).operations.map(({ id }) => id);
  await app.generate();
  const first = generated();
  await app.generate();
  assert.deepEqual(generated(), first);
  await app.generate('--check');
  assert.deepEqual(operations(), ['products.create', 'products.get']);
  await checkOpenApi(app);
  // The build and the unit tests only share their inputs. Handlers refuse to
  // run in the simulated browser of ng test, so they have their own command.
  await Promise.all([
    app.build(),
    app.exec('@angular/cli/bin/ng.js', 'test', '--no-watch'),
    app.exec(
      'vitest/vitest.mjs',
      ...'run --dir src/server --environment node --globals'.split(' '),
    ),
  ]);
  checkBrowserCode(app);
  await serve(app, async (http) => {
    await checkRead(http, 'contract');
    await checkRest(http);
    assert.equal(await countPageReads(http), 0);
    assert.deepEqual(await countVisit(http), [0, 1]);
    const count = async () =>
      (await (await http.get('/api/health')).json()).products;
    const before = await count();
    const view = await open(http.base);
    await text(view.page, '#product', 'Notebook · 12.5');
    assert.equal(view.writes.length, 0);
    assert.equal(await count(), before);
    await view.page.click('button');
    await text(view.page, '#message', 'Pencil was saved.');
    assert.equal(view.writes.length, 1);
    assert.equal(await count(), before + 1);
    await view.page.click('button');
    await text(view.page, '#message', 'already in use');
    assert.equal(await count(), before + 1);
    assert.deepEqual(view.errors, []);
    await view.close();
    const invalid = await http.send('/api/products', { name: 'x', price: '1' });
    assert.equal(invalid.status, 400);
  });
  step('a write, the registry, local page reads and unit tests');

  // 3. Remove the write. `prebuild` updates the registry in a real project.
  rmSync(app.path('src/server/create-product.api.ts'));
  rmSync(app.path('src/server/create-product.spec.ts'));
  await app.generate();
  assert.deepEqual(operations(), ['products.get']);
  // One more build. The oldest versions check the removal at the end.
  if (app.name === 'latest') {
    await app.build();
    await serve(app, async (http) => {
      await checkRead(http, 'contract');
      await checkRest(http);
      await checkNoWrite(http);
    });
    step('the write removed');
  }

  // 4. Remove the read too. The old handler was still there.
  rmSync(app.path('src/server/get-product.api.ts'));
  await app.generate();
  assert.deepEqual(operations(), []);
  if (app.name === 'latest') {
    // The scripts of package.json, as in the guide.
    rmSync(app.path('src/server/api.generated.ts'));
    rmSync(app.path('dist'), { recursive: true });
    await run('npm', ['run', 'build'], app.directory);
  } else await app.build();
  await serve(app, async (http) => {
    await checkRead(http, 'express');
    await checkRest(http);
    // The operation is not registered any more, so the page uses HTTP again.
    assert.equal(await countPageReads(http), 1);
    await checkNoWrite(http);
  });
  step('back to Express on the same URL');
}

/** The root, Angular and testing entries without SSR, Express or a server. */
async function clientOnly(app) {
  app.add('read');
  app.add('write');
  for (const file of [
    'src/server',
    'src/server.ts',
    'src/main.server.ts',
    'src/app/app.config.server.ts',
  ])
    rmSync(app.path(file), { recursive: true });
  const workspace = JSON.parse(read(app.path('angular.json')));
  const { options } = workspace.projects.shop.architect.build;
  delete options.server;
  delete options.ssr;
  delete options.outputMode;
  writeFileSync(app.path('angular.json'), JSON.stringify(workspace, null, 2));
  await Promise.all([
    app.build(),
    app.exec('@angular/cli/bin/ng.js', 'test', '--no-watch'),
  ]);
  checkBrowserCode(app);

  const directory = app.path('dist/shop/browser');
  const files = createServer((req, res) => {
    const file = join(directory, req.url === '/' ? 'index.html' : req.url);
    if (!existsSync(file)) return res.writeHead(404).end();
    const type = file.endsWith('.js') ? 'text/javascript' : 'text/html';
    res.writeHead(200, { 'content-type': type }).end(readFileSync(file));
  });
  await new Promise((done) => files.listen(0, done));
  try {
    const url = `http://localhost:${files.address().port}/`;
    const answer = (json) => (page) =>
      page.route('**/api/products/42', (route) => route.fulfill({ json }));
    const good = await open(
      url,
      answer({ id: '42', name: 'Notebook', price: 12.5 }),
    );
    await text(good.page, '#product', 'Notebook · 12.5');
    assert.equal(good.writes.length, 0);
    await good.close();
    const bad = await open(
      url,
      answer({ id: '42', name: 'Notebook', price: '12.50' }),
    );
    await text(bad.page, '#failure', 'could not be loaded');
    assert.equal(await bad.page.locator('#product').count(), 0);
    await bad.close();
  } finally {
    files.close();
    files.closeAllConnections();
  }
  console.log('  csr: build, unit tests, valid and wrong answers');
}

try {
  const [api, ssr] = await Promise.all([pack('api'), pack('ssr')]);
  browser = await chromium.launch();
  const results = await Promise.allSettled(
    Object.entries(APPS)
      .filter(([name]) => !only || only.includes(name))
      .map(async ([name, spec]) => {
        const app = await create(name, spec, api, ssr);
        console.log(`  ${name}: installed · ${seconds()} s · ${app.label}`);
        await (spec.ssr ? migrate(app) : clientOnly(app));
        return `PASS ${name} · ${app.label}`;
      }),
  );
  for (const { value, reason } of results) console.log(value ?? reason);
  if (results.some(({ status }) => status === 'rejected')) {
    process.exitCode = 1;
  }
  console.log(`${seconds()} s`);
} finally {
  await browser?.close();
  for (const child of children) child.kill();
  if (args.includes('--keep')) console.log(work);
  else
    rmSync(work, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 300,
    });
}
