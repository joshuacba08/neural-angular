import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs, promisify } from 'node:util';

const { values } = parseArgs({
  options: {
    scope: { type: 'string' },
    help: { type: 'boolean' },
  },
});
if (values.help) {
  console.log('Usage: pnpm vercel:check:live --scope <vercel-team-slug>');
  process.exit(0);
}
assert.match(
  values.scope ?? '',
  /^[a-z0-9][a-z0-9-]*$/i,
  '--scope must be a Vercel team slug',
);

const execute = promisify(execFile);
const project = `neural-ssr-cache-${randomBytes(8).toString('hex')}`;
const aliases = [`es-${project}.vercel.app`, `en-${project}.vercel.app`];
const path = '/product/vision-kit';
const environment = {
  ...process.env,
  CI: '1',
  NX_DAEMON: 'false',
  VERCEL_TELEMETRY_DISABLED: '1',
};
const requests = new AbortController();
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () =>
    requests.abort(new Error(`Interrupted by ${signal}`)),
  );
}

let projectId;
let deploymentId;
const attemptedAliases = [];
let testFailure;
let cleanupFailure;

try {
  await run('vercel', ['whoami'], 20_000);
  console.log('Building the Vercel output for the Angular SSR example.');
  await run(
    'pnpm',
    ['nx', 'run', 'angular-ssr:vercel-build', '--skipNxCache'],
    240_000,
  );
  const revision = (await run('git', ['rev-parse', '--short', 'HEAD'])).trim();
  requests.signal.throwIfAborted();
  assert.equal(
    await inspectProject(),
    null,
    `Project name is in use: ${project}`,
  );

  console.log(`Temporary project: ${values.scope}/${project}`);
  console.log(`Temporary aliases: ${aliases.join(', ')}`);
  try {
    await vercel(['project', 'create', project]);
    projectId = (await inspectProject())?.id;
    assert.ok(projectId, 'Could not identify the temporary project');
    requests.signal.throwIfAborted();

    const deployment = JSON.parse(
      await vercel(
        [
          'deploy',
          '--prebuilt',
          '--prod',
          '--project',
          projectId,
          '--env',
          `NEURAL_ALLOWED_HOSTS=${aliases.join(',')}`,
          '--meta',
          `neuralSourceCommit=${revision}`,
          '--archive=tgz',
          '--no-wait',
          '--yes',
          '--json',
        ],
        120_000,
      ),
    );
    deploymentId = deployment.deployment?.id;
    assert.ok(deploymentId, 'Vercel did not return a deployment ID');
    console.log(`Temporary deployment: ${deploymentId}`);
    await vercel(
      ['inspect', deploymentId, '--wait', '--timeout', '60s'],
      75_000,
    );
    await vercel(['project', 'protection', 'disable', project, '--sso']);
    for (const alias of aliases) {
      requests.signal.throwIfAborted();
      attemptedAliases.push(alias);
      await vercel(['alias', 'set', deploymentId, alias]);
      const target = await inspectAlias(alias);
      assert.equal(
        target?.id,
        deploymentId,
        `Unexpected deployment for ${alias}`,
      );
    }
    await checkCache();
  } finally {
    try {
      await cleanup();
    } catch (error) {
      cleanupFailure = error;
    }
  }
} catch (error) {
  testFailure = error;
}

for (const [label, error] of [
  ['Test', testFailure],
  ['Cleanup', cleanupFailure],
]) {
  if (error) console.error(`${label} failed: ${error.message}`);
}
process.exitCode = testFailure || cleanupFailure ? 1 : 0;
if (process.exitCode === 0)
  console.log('All four Vercel cache variants passed.');

async function checkCache() {
  const languages = [
    ['es-AR, en;q=0.5', 'es-AR', 'Catálogo de productos'],
    ['en-CA, es;q=0.5', 'en-US', 'Product catalog'],
  ];
  const cold = new Map();

  for (const expectedCache of ['MISS', 'HIT']) {
    for (const host of aliases) {
      for (const [preference, expectedLocale, copy] of languages) {
        const origin = `https://${host}`;
        const response = await fetch(origin + path, {
          headers: { 'Accept-Language': preference },
          redirect: 'manual',
          signal: AbortSignal.any([
            requests.signal,
            AbortSignal.timeout(15_000),
          ]),
        });
        const locale = response.headers.get('content-language');
        const cache = response.headers.get('x-vercel-cache');
        const renderId = response.headers.get('x-neural-request-id');
        const key = `${host} ${expectedLocale}`;
        console.log(
          JSON.stringify({
            host,
            preference,
            locale,
            cache,
            status: response.status,
            renderId,
          }),
        );

        const html = await response.text();
        assert.equal(response.status, 200, key);
        assert.equal(locale, expectedLocale, key);
        assert.equal(cache, expectedCache, key);
        assert.match(
          response.headers.get('vary') ?? '',
          /\bAccept-Language\b/i,
          key,
        );
        assert.ok(
          renderId && html.includes(copy) && html.includes(origin),
          key,
        );
        const variant = {
          renderId,
          hash: createHash('sha256').update(html).digest('hex'),
        };
        if (expectedCache === 'MISS') cold.set(key, variant);
        else assert.deepEqual(variant, cold.get(key), key);
      }
    }
  }
  assert.equal(
    new Set([...cold.values()].map((variant) => variant.renderId)).size,
    4,
  );
}

async function cleanup() {
  const current = await inspectProject();
  if (current) {
    if (projectId)
      assert.equal(current.id, projectId, 'Temporary project identity changed');
    for (const alias of attemptedAliases) {
      try {
        if ((await inspectAlias(alias))?.id === deploymentId) {
          await vercel(['alias', 'remove', alias, '--confirm-name', alias]);
        }
      } catch (error) {
        console.warn(`Could not remove ${alias} separately: ${error.message}`);
      }
    }
    await vercel(['project', 'delete', project, '--confirm-name', project]);
  }
  assert.equal(
    await inspectProject(),
    null,
    `Temporary project still exists: ${project}`,
  );
  for (const alias of attemptedAliases) {
    let status;
    for (let attempt = 0; attempt < 5; attempt++) {
      const response = await fetch(`https://${alias}${path}`, {
        redirect: 'manual',
        signal: AbortSignal.timeout(10_000),
      });
      status = response.status;
      await response.body?.cancel();
      if (status === 404) break;
      if (attempt < 4) await delay(2_000);
    }
    assert.equal(status, 404, `${alias} still responds after cleanup`);
    assert.equal(await inspectAlias(alias), null, `${alias} is still assigned`);
  }
  console.log(
    `Cleanup verified for ${project} and ${attemptedAliases.length} attempted aliases.`,
  );
}

async function inspectProject() {
  try {
    return JSON.parse(await vercel(['project', 'inspect', project, '--json']));
  } catch (error) {
    if (/"reason"\s*:\s*"project_not_found"/.test(error.message)) return null;
    throw error;
  }
}

async function inspectAlias(alias) {
  try {
    return JSON.parse(await vercel(['inspect', alias, '--json']));
  } catch (error) {
    if (error.message.includes(`Can't find the deployment "${alias}"`))
      return null;
    throw error;
  }
}

function vercel(args, timeout) {
  return run('vercel', [...args, '--scope', values.scope], timeout);
}

async function run(command, args, timeout = 30_000) {
  const options = {
    timeout,
    env: environment,
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  };
  try {
    if (process.platform === 'win32') {
      // Windows package-manager shims are .cmd files. All tokens must be literal.
      assert.ok(
        [command, ...args].every((token) => /^[a-z0-9_.:@=,/-]+$/i.test(token)),
      );
      return (
        await execute(
          'cmd.exe',
          ['/d', '/s', '/c', [command, ...args].join(' ')],
          options,
        )
      ).stdout;
    }
    return (await execute(command, args, options)).stdout;
  } catch (error) {
    const output = [error.stderr, error.stdout]
      .filter(Boolean)
      .join('\n')
      .trim();
    throw new Error(
      `${command} ${args.slice(0, 2).join(' ')} failed: ${output || error.message}`,
    );
  }
}
