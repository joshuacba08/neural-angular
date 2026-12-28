// Tests neural-verify: canary generation and search, and a fixture app with
// one planted bug per switch. Each switch must fail exactly its check, and a
// clean run must pass. Run after building @neural/angular-adapters and
// @neural/angular-ssr.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const verify = await import(
  pathToFileURL(resolve('packages/adapters/dist/verify/index.js')).href
);
const {
  createNeuralCanary,
  formatNeuralVerifyReport,
  neuralCanaryFromValue,
  NeuralCanarySearch,
  runNeuralVerify,
} = verify;

testCanaries();
testProbeHelpers();
await testFixture();
testCli();
console.log('neural-verify tests passed.');

function testCanaries() {
  // Canaries pass the app's own validation.
  const cases = [
    [{ pattern: { source: '^sk-[A-Za-z0-9]{20,}$', flags: '' } }, /^sk-nvc/],
    [{ pattern: { source: '^[a-f0-9]{64}$', flags: '' } }, /^[a-f0-9]{64}$/],
    [{ pattern: { source: '^[A-Z0-9]{40}$', flags: '' } }, /^NVC[A-Z0-9]{37}$/],
    [{ pattern: { source: '^whsec_[a-z0-9]+$', flags: 'i' } }, /^whsec_/],
    [{ minLength: 80 }, /^nvc[A-Za-z0-9]{77}$/],
  ];
  for (const [rules, expected] of cases) {
    const canary = createNeuralCanary('NAME', rules);
    assert.match(canary.value, expected);
    if (rules.pattern) {
      assert.match(
        canary.value,
        new RegExp(rules.pattern.source, rules.pattern.flags),
      );
    }
  }
  // Every run gets new values.
  assert.notEqual(createNeuralCanary('A').value, createNeuralCanary('A').value);
  // A live prefix in the real value becomes a test prefix.
  assert.match(
    createNeuralCanary('S', {}, 'sk_live_abc').value,
    /^sk_test_nvc/,
  );
  assert.throws(
    () =>
      createNeuralCanary('IMPOSSIBLE', {
        pattern: { source: '^x{3}$', flags: '' },
      }),
    /--canary IMPOSSIBLE=/,
  );
  assert.throws(() => neuralCanaryFromValue('SHORT', 'abc'), /16 characters/);

  // Search: raw, encoded at any alignment, and partial values.
  const canary = createNeuralCanary('KEY', {
    pattern: { source: '^sk-[A-Za-z0-9]{20,}$', flags: '' },
  });
  const search = new NeuralCanarySearch([canary]);
  const encodings = (text) => search.find(text).map((hit) => hit.encoding);
  assert.deepEqual(encodings(`x${canary.value}y`), ['']);
  assert.deepEqual(encodings(encodeURIComponent(`a b ${canary.value}`)), ['']);
  for (const prefix of ['', 'a', 'ab', 'abc', 'abcd']) {
    const base64 = Buffer.from(`${prefix}${canary.value}!`).toString('base64');
    assert.deepEqual(
      encodings(base64),
      [' (base64)'],
      `offset ${prefix.length}`,
    );
    const base64url = Buffer.from(`${prefix}${canary.value}?`).toString(
      'base64url',
    );
    assert.equal(search.find(base64url).length, 1);
  }
  assert.deepEqual(encodings(canary.value.slice(0, 15)), [' (partial)']);
  assert.deepEqual(encodings(canary.value.slice(0, 14)), []);
  assert.deepEqual(encodings('nothing here'), []);
  assert.equal(
    search.redact(`a ${canary.value} b ${canary.value.slice(3, 20)}`),
    'a [canary:KEY] b [canary:KEY]',
  );
}

async function testFixture() {
  const cwd = resolve('fixtures/neural-verify-app');
  // Each switch plants one bug: [checks that fail, checks that warn].
  const switches = {
    LEAK_BUNDLE: [['leak.static'], []],
    LEAK_INLINE: [['leak.static'], []],
    LEAK_TEMPLATE: [['leak.html'], []],
    LEAK_TRANSFER: [['leak.html'], []],
    LEAK_HEADER: [['leak.html'], []],
    LEAK_ERROR: [['leak.api'], []],
    LEAK_LOG: [['leak.logs'], []],
    LEAK_PARTIAL: [['leak.api'], []],
    LEAK_UNDECLARED: [['leak.api'], []],
    LEAK_STACK: [['leak.stack'], []],
    START_WITHOUT_KEY: [['config.startup'], []],
    ACCOUNT_PUBLIC: [['cache.private'], []],
    COOKIE_ON_PUBLIC: [['cache.cookie'], []],
    REFLECT_COOKIE: [['cache.reflection'], []],
    TRUST_HOST: [['host.poisoning'], []],
    TRUST_FORWARDED_HOST: [['host.poisoning'], []],
    NO_ORIGIN: [['api.origin'], ['api.rate-limit']],
    PUBLIC_API: [['api.cache'], []],
    NO_BODY_LIMIT: [['api.body-limit'], []],
    POWERED_BY: [[], ['headers.powered-by']],
    NO_NOSNIFF: [[], ['headers.nosniff']],
  };
  const baseEnv = { ...process.env, FIXTURE_AUTH_MODE: 'strict' };
  for (const name of Object.keys(switches)) delete baseEnv[name];
  // A real-looking secret in the environment must never reach the app.
  baseEnv.FIXTURE_API_KEY = 'sk-REALVALUEmustNotBeUsed000000000';
  const statuses = (result, status) =>
    result.checks
      .filter((check) => check.status === status)
      .map((check) => check.id);

  const clean = await runNeuralVerify({ cwd, env: baseEnv });
  assert.equal(clean.ok, true, formatNeuralVerifyReport(clean));
  assert.deepEqual(statuses(clean, 'failed'), []);
  assert.deepEqual(statuses(clean, 'warning'), []);
  assert.deepEqual(statuses(clean, 'skipped'), [
    'api.contract',
    'api.access',
    'api.coverage',
    'headers.hsts',
  ]);
  assert.equal(clean.checks.length, 20);
  assert.deepEqual(
    clean.secrets.map(({ name, source, declared, required }) => [
      name,
      source,
      declared,
      required,
    ]),
    [
      ['FIXTURE_API_KEY', 'schema', true, true],
      ['FIXTURE_WEBHOOK_SECRET', 'schema', true, false],
      ['LEGACY_TOKEN', 'env-file', false, false],
    ],
  );
  assert.deepEqual(clean.skippedRoutes, []);
  assert.equal(clean.builtWithCanaries, true);
  assert.ok(
    clean.warnings.some((warning) => warning.startsWith('LEGACY_TOKEN')),
  );
  // /account and /product/sample are found by following links too.
  assert.deepEqual(clean.pages.map((page) => page.path).sort(), [
    '/',
    '/__neural-verify/missing-page',
    '/account',
    '/product/sample',
  ]);

  for (const [name, [failures, warnings]] of Object.entries(switches)) {
    const result = await runNeuralVerify({
      cwd,
      env: { ...baseEnv, [name]: '1' },
    });
    const report = formatNeuralVerifyReport(result);
    assert.deepEqual(
      statuses(result, 'failed'),
      failures,
      `${name}\n${report}`,
    );
    assert.deepEqual(
      statuses(result, 'warning'),
      warnings,
      `${name}\n${report}`,
    );
    assert.equal(result.ok, failures.length === 0, name);
    // Reports name variables; they never hold canary or real values.
    assert.doesNotMatch(
      `${JSON.stringify(result)}\n${report}`,
      /nvc[A-Za-z0-9]{6}|NVC[A-Z0-9]{6}|REALVALUE/,
      name,
    );
  }

  // A server that dies during discovery is reported, not taken as an app
  // without a schema: here its canaries then miss the webhook's hex format.
  await assert.rejects(
    runNeuralVerify({ cwd, env: { ...baseEnv, DISCOVERY_CRASH: '1' } }),
    (error) =>
      /exited during discovery without reporting a schema: .*discovery-only/.test(
        error.message,
      ) && /FIXTURE_WEBHOOK_SECRET: does not match/.test(error.message),
  );

  // Strict mode fails on warnings; HSTS is checked when asked for.
  const strict = await runNeuralVerify({
    cwd,
    env: { ...baseEnv, POWERED_BY: '1' },
    strict: true,
  });
  assert.equal(strict.ok, false);
  const config = JSON.parse(
    readFileSync(resolve(cwd, 'neural.verify.json'), 'utf8'),
  );
  const hsts = await runNeuralVerify({
    cwd,
    env: baseEnv,
    config: { ...config, expectHsts: true },
  });
  assert.deepEqual(statuses(hsts, 'warning'), ['headers.hsts']);
  assert.equal(hsts.ok, true);

  // An ignored check is reported with its reason and does not fail the run.
  const ignored = await runNeuralVerify({
    cwd,
    env: { ...baseEnv, LEAK_STACK: '1' },
    config: { ...config, ignore: [{ check: 'leak.stack', reason: 'test' }] },
  });
  assert.equal(ignored.ok, true);
  const stack = ignored.checks.find((check) => check.id === 'leak.stack');
  assert.equal(stack.status, 'ignored');
  assert.equal(stack.reason, 'test');
  assert.ok(stack.findings.length > 0);
}

function testCli() {
  const bin = resolve('packages/adapters/dist/bin/neural-verify.js');
  const cwd = resolve('fixtures/neural-verify-app');
  const run = (args, env = {}) =>
    spawnSync(process.execPath, [bin, ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, FIXTURE_AUTH_MODE: 'strict', ...env },
    });
  const passed = run([]);
  assert.equal(passed.status, 0, passed.stderr + passed.stdout);
  assert.match(passed.stdout, /All checks passed/);
  const failed = run(['--json'], { LEAK_LOG: '1' });
  assert.equal(failed.status, 1);
  assert.equal(JSON.parse(failed.stdout).ok, false);
  const strict = run(['--strict'], { POWERED_BY: '1' });
  assert.equal(strict.status, 1);
  const broken = run(['missing-output']);
  assert.equal(broken.status, 2);
  assert.match(broken.stderr, /neural-verify: /);
}

function testProbeHelpers() {
  const { isNeuralPubliclyCacheable: cacheable, neuralPageLinks } = verify;
  assert.equal(cacheable({ 'cache-control': 'public, max-age=60' }), true);
  assert.equal(cacheable({ 'cache-control': 's-maxage=300' }), true);
  assert.equal(cacheable({ 'cache-control': 'max-age=0' }), false);
  assert.equal(cacheable({ 'cache-control': 'private, max-age=60' }), false);
  assert.equal(cacheable({ 'cache-control': 'public, no-store' }), false);
  assert.equal(cacheable({}), false);
  assert.equal(
    cacheable({
      'cache-control': 'private, no-store',
      'vercel-cdn-cache-control': 'public, s-maxage=60',
    }),
    true,
  );
  assert.deepEqual(
    neuralPageLinks(
      '<a href="/a">A</a><a class="x" href=\'/b?x=1#top\'>B</a>' +
        '<a href="//cdn.example/c">C</a><a href="https://x.example/d">D</a>' +
        '<a href="/logo.svg">E</a><link href="/f">',
    ),
    ['/a', '/b'],
  );
}
