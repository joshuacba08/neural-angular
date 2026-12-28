// Tests how neural-verify uses an API catalog: what it requests by itself,
// what it reports as not covered, and each planted bug. Run after building
// @neural/angular-adapters.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';

const { formatNeuralVerifyReport, runNeuralVerify } = await import(
  pathToFileURL(resolve('packages/adapters/dist/verify/index.js')).href
);
const cwd = resolve('fixtures/neural-verify-catalog');
const config = JSON.parse(
  readFileSync(join(cwd, 'neural.verify.json'), 'utf8'),
);
const temp = mkdtempSync(join(tmpdir(), 'neural-verify-catalog-'));
after(() => rmSync(temp, { recursive: true, force: true }));

const env = { ...process.env };
for (const name of Object.keys(env)) {
  if (name.startsWith('BUG_')) delete env[name];
}
const run = (options = {}) =>
  runNeuralVerify({
    cwd,
    config: { ...config, ...options.config },
    env: { ...env, ...options.env },
    strict: options.strict,
  });
const withStatus = (result, status) =>
  result.checks
    .filter((check) => check.status === status)
    .map((check) => check.id);
const statuses = (result) =>
  Object.fromEntries(result.operations.map(({ id, status }) => [id, status]));
const reasonOf = (result, id) =>
  result.operations.find((operation) => operation.id === id).reason;
const requestsOf = (result) => result.requests.map(({ request }) => request);

describe('neural-verify with a catalog', { concurrency: 4 }, () => {
  test('a complete configuration checks every operation', async () => {
    const result = await run({ strict: true });
    const report = formatNeuralVerifyReport(result);
    assert.equal(result.ok, true, report);
    assert.ok(result.operations.every(({ status }) => status === 'checked'));
    assert.match(
      report,
      /API operations: 6 in the catalog, 6 checked, 0 partial, 0 omitted, 0 failed/,
    );
    assert.match(report, /checked {2}items\.remove +DELETE \/api\/items\/:id/);
    // An endpoint outside the catalog keeps its usual checks.
    assert.ok(requestsOf(result).includes('GET /health'));
    // DELETE and POST belong to other operations, so they are not "wrong".
    assert.ok(requestsOf(result).includes('POST /health (wrong method)'));
    for (const other of [
      'POST /api/items',
      'GET /api/items',
      'GET /api/items/1',
    ])
      assert.ok(!requestsOf(result).includes(`${other} (wrong method)`));
  });

  test('without samples it never writes, and says what is missing', async () => {
    const log = join(temp, 'writes.log');
    const result = await run({
      config: {
        api: [],
        start: `node server.mjs > "${log}"`,
      },
    });
    assert.equal(result.ok, true);
    assert.deepEqual(withStatus(result, 'warning'), ['api.coverage']);
    assert.deepEqual(statuses(result), {
      'account.get': 'partial',
      'items.create': 'omitted',
      'items.get': 'omitted',
      'items.list': 'checked',
      'items.remove': 'omitted',
      'items.search': 'omitted',
    });
    assert.match(reasonOf(result, 'account.get'), /only the 401 was checked/);
    assert.match(reasonOf(result, 'items.create'), /never sent without/);
    assert.match(reasonOf(result, 'items.get'), /its path needs a sample/);
    assert.match(reasonOf(result, 'items.search'), /its query needs a sample/);
    assert.ok(requestsOf(result).every((name) => name.startsWith('GET ')));
    assert.equal(readFileSync(log, 'utf8'), '');
    assert.match(formatNeuralVerifyReport(result), /omitted {2}items\.create/);
  });

  test('an exception keeps its reason, and strict fails on the rest', async () => {
    const skip = [
      { id: 'items.create', reason: 'sends an email' },
      { id: 'items.list', reason: 'calls a paid service' },
    ];
    const catalog = { ...config.catalog, skip };
    const skipped = await run({ config: { catalog }, strict: true });
    assert.equal(skipped.ok, true);
    assert.equal(statuses(skipped)['items.create'], 'omitted');
    assert.equal(reasonOf(skipped, 'items.create'), 'sends an email');
    assert.ok(
      !requestsOf(skipped).some((name) =>
        /^\w+ \/api\/items( |\?|$)/.test(name),
      ),
    );

    const { contracts: _, ...onlyRoutes } = config.catalog;
    const routes = await run({ config: { catalog: onlyRoutes }, strict: true });
    assert.equal(routes.ok, false);
    // A 204 has no data to check. The routes alone prove nothing about it.
    assert.equal(statuses(routes)['items.list'], 'partial');
    assert.match(reasonOf(routes, 'items.list'), /its data was not checked/);
    assert.equal(statuses(routes)['items.remove'], 'checked');
  });

  for (const [name, check, operation, message] of [
    ['DATA', 'api.contract', 'items.list', /does not match .* at 0\.price$/],
    ['EXTRA', 'api.contract', 'account.get', /dropping fields/],
    ['STATUS', 'api.contract', 'items.create', /answered 200 instead of 201/],
    ['ERROR', 'api.contract', 'items.get', /answered 404 instead of 200/],
    [
      'ERROR_STATUS',
      'api.contract',
      'items.get',
      /answered 410 instead of 200/,
    ],
    ['ACCESS', 'api.access', 'account.get', /answered 200 instead of 401/],
  ]) {
    test(`finds ${name}`, async () => {
      const result = await run({ env: { [`BUG_${name}`]: '1' } });
      const report = formatNeuralVerifyReport(result);
      assert.equal(result.ok, false);
      assert.deepEqual(withStatus(result, 'failed'), [check], report);
      const { findings } = result.checks.find(({ id }) => id === check);
      assert.equal(findings.length, 1, report);
      assert.ok(findings[0].target.startsWith(`${operation} (`));
      assert.match(findings[0].message, message);
      assert.equal(statuses(result)[operation], 'failed');
      // Names of fields, never what they hold.
      assert.doesNotMatch(
        report + JSON.stringify(result),
        /private-value|secret-|test-user/,
      );
    });
  }

  test('a broken protection is found without a sample', async () => {
    const result = await run({ config: { api: [] }, env: { BUG_ACCESS: '1' } });
    assert.deepEqual(withStatus(result, 'failed'), ['api.access']);
  });

  test('a sample that the server refuses is a failure', async () => {
    const api = [{ path: '/api/search' }];
    const result = await run({ config: { api } });
    assert.deepEqual(withStatus(result, 'failed'), ['api.contract']);
    assert.equal(statuses(result)['items.search'], 'failed');
  });

  test('the catalog decides who may store an answer', async () => {
    const file = join(temp, 'private.json');
    const catalog = readFileSync(join(cwd, 'api.catalog.json'), 'utf8');
    writeFileSync(file, catalog.replace('"public": true', '"public": false'));
    const result = await run({
      config: {
        api: [{ path: '/api/items/1', cache: 'public' }],
        catalog: { ...config.catalog, path: file },
      },
    });
    assert.deepEqual(withStatus(result, 'failed'), ['api.cache']);
  });

  test('without a catalog nothing is discovered', async () => {
    const result = await run({
      config: {
        api: [{ path: '/api/items/1', cache: 'public' }, { path: '/health' }],
        catalog: undefined,
      },
    });
    assert.equal(result.ok, true);
    assert.equal(result.operations, undefined);
    assert.ok(!requestsOf(result).includes('GET /api/items'));
    for (const id of ['api.contract', 'api.access', 'api.coverage']) {
      const check = result.checks.find((item) => item.id === id);
      assert.equal(check.status, 'skipped');
      assert.match(check.reason, /no API catalog/);
    }
  });

  test('a catalog or contract that cannot be used stops the run', async () => {
    const source = readFileSync(join(cwd, 'api.catalog.json'), 'utf8');
    const write = (name, content) => {
      writeFileSync(join(temp, name), content);
      return join(temp, name);
    };
    const { path, contracts } = config.catalog;
    for (const [catalog, message] of [
      [{ path: 'missing.json' }, /API catalog not found/],
      [{ path: write('text.json', '{') }, /not valid JSON/],
      [
        {
          path: write(
            'v2.json',
            source.replace('"version": 1', '"version": 2'),
          ),
        },
        /not a version 1 API catalog/,
      ],
      [
        {
          path: write('old.json', source.replaceAll(/,\s*"public": \w+/g, '')),
        },
        /incomplete operation/,
      ],
      [
        {
          path: write('stale.json', source.replace('/api/search', '/api/find')),
          contracts,
        },
        /items\.search is not the same/,
      ],
      [
        { path, skip: [{ id: 'items.gte', reason: 'x' }] },
        /names items\.gte, which is not in/,
      ],
      [{ path, contracts: ['contracts/missing.ts'] }, /Could not import/],
      [{ path, contracts: ['contracts/schema.ts'] }, /exports no contract/],
    ]) {
      await assert.rejects(run({ config: { catalog } }), (error) => {
        assert.equal(error.name, 'NeuralVerifyError');
        assert.match(error.message, message);
        return true;
      });
    }
  });

  test('the command reports in text and JSON, with its exit codes', async () => {
    const bin = resolve('packages/adapters/dist/bin/neural-verify.js');
    const command = (args, extra = {}) =>
      new Promise((done) => {
        const child = spawn(process.execPath, [bin, ...args], {
          cwd,
          env: { ...env, ...extra },
        });
        let output = '';
        child.stdout.on('data', (chunk) => (output += chunk));
        let errors = '';
        child.stderr.on('data', (chunk) => (errors += chunk));
        child.on('close', (code) => done({ code, output, errors }));
      });
    const file = (name, value) => {
      const path = join(temp, name);
      writeFileSync(path, JSON.stringify(value));
      return path;
    };
    // Relative paths of a config start at its folder.
    const elsewhere = (value) => ({
      ...value,
      project: join(cwd, 'app'),
      start: `node "${join(cwd, 'server.mjs')}"`,
    });
    const absolute = {
      ...config.catalog,
      path: join(cwd, config.catalog.path),
    };
    absolute.contracts = config.catalog.contracts.map((name) =>
      join(cwd, name),
    );

    const [valid, wrong, partial, unusable, typo] = await Promise.all([
      command([]),
      command(['--json'], { BUG_DATA: '1' }),
      command([
        '--json',
        '--config',
        file('partial.json', elsewhere({ api: [], catalog: absolute })),
      ]),
      command([
        '--config',
        file('none.json', elsewhere({ catalog: { path: 'none.json.x' } })),
      ]),
      command([
        '--config',
        file(
          'typo.json',
          elsewhere({ catalog: { ...absolute, contract: [] } }),
        ),
      ]),
    ]);
    assert.equal(valid.code, 0, valid.errors);
    assert.match(valid.output, /6 checked/);
    assert.equal(wrong.code, 1);
    assert.deepEqual(
      JSON.parse(wrong.output).operations.find(({ id }) => id === 'items.list'),
      { id: 'items.list', method: 'GET', path: '/api/items', status: 'failed' },
    );
    assert.equal(partial.code, 0);
    const omitted = JSON.parse(partial.output).operations.find(
      ({ id }) => id === 'items.create',
    );
    assert.equal(omitted.status, 'omitted');
    assert.equal(omitted.method, 'POST');
    assert.match(omitted.reason, /never sent without a sample/);
    assert.equal(unusable.code, 2);
    assert.match(unusable.errors, /API catalog not found/);
    assert.equal(typo.code, 2);
    assert.match(typo.errors, /unknown field "contract" in "catalog"/);
  });
});
