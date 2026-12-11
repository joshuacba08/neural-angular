// Runs the shared rate limit store against a real Upstash database, or any
// server that speaks the Upstash REST protocol (for example a local Redis
// behind hiett/serverless-redis-http).
//
//   NEURAL_TEST_UPSTASH_URL=https://...upstash.io \
//   NEURAL_TEST_UPSTASH_TOKEN=... \
//   pnpm nx run @neural/angular-ssr:test-redis
//
// Keys use a random prefix and are deleted at the end.

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const url = process.env.NEURAL_TEST_UPSTASH_URL;
const token = process.env.NEURAL_TEST_UPSTASH_TOKEN;
if (!url || !token) {
  console.error(
    'Set NEURAL_TEST_UPSTASH_URL and NEURAL_TEST_UPSTASH_TOKEN to run the Redis integration test.',
  );
  process.exit(1);
}

const server = await import(
  pathToFileURL(
    resolve('packages/ssr/dist/fesm2022/neuralangular-angular-ssr-server.mjs'),
  ).href
);
const prefix = `neural:it:${randomUUID()}:`;
const store = server.createNeuralUpstashRateLimitStore({
  url,
  token,
  prefix,
  timeoutMs: 5000,
});

async function command(...args) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  const payload = await response.json();
  if (!response.ok || payload.error) {
    throw new Error(`Redis command ${args[0]} failed: ${response.status}`);
  }
  return payload.result;
}

try {
  // Counts increase within a window and the expiry is set once.
  const first = await store.increment('client-a', 10_000);
  assert.equal(first.count, 1);
  const second = await store.increment('client-a', 10_000);
  assert.equal(second.count, 2);
  assert.ok(second.resetAt <= first.resetAt + 50, 'the window must not move');
  assert.ok(first.resetAt - Date.now() <= 10_000);

  // Concurrent increments are atomic: every count from 1 to N appears once.
  const parallel = await Promise.all(
    Array.from({ length: 40 }, () => store.increment('client-b', 10_000)),
  );
  assert.deepEqual(
    parallel.map((hit) => hit.count).sort((a, b) => a - b),
    Array.from({ length: 40 }, (_, index) => index + 1),
  );

  // The window expires.
  await store.increment('client-c', 1200);
  await new Promise((done) => setTimeout(done, 1500));
  assert.equal((await store.increment('client-c', 1200)).count, 1);

  // A key that lost its expiry gets it back.
  const plain = server.createNeuralUpstashRateLimitStore({
    url,
    token,
    prefix,
    hashKeys: false,
    timeoutMs: 5000,
  });
  await command('SET', `${prefix}orphan`, '5');
  const orphan = await plain.increment('orphan', 10_000);
  assert.equal(orphan.count, 6);
  const ttl = await command('PTTL', `${prefix}orphan`);
  assert.ok(ttl > 0 && ttl <= 10_000, `expected an expiry, got ${ttl}`);

  // Two route instances share the limit through Redis.
  const route = () =>
    server.defineNeuralApiRoute({
      name: 'it',
      methods: ['GET'],
      rateLimit: { limit: 2, windowMs: 10_000, store },
      trustProxyHeaders: true,
      handler: () => ({ ok: true }),
    });
  const [a, b] = [route(), route()];
  const call = (instance) =>
    instance.fetch(
      new Request('https://app.test/x', {
        headers: { 'x-real-ip': '192.0.2.10' },
      }),
    );
  assert.equal((await call(a)).status, 200);
  assert.equal((await call(b)).status, 200);
  assert.equal((await call(a)).status, 429);

  // Stored keys are hashed.
  const stored = await command('KEYS', `${prefix}*`);
  assert.ok(stored.length >= 4);
  assert.equal(
    stored.some((key) => key.includes('192.0.2.10') || key.includes('client-')),
    false,
  );

  console.log(
    `Redis rate limit integration test passed (${stored.length} keys).`,
  );
} finally {
  const leftovers = await command('KEYS', `${prefix}*`).catch(() => []);
  if (leftovers.length)
    await command('DEL', ...leftovers).catch(() => undefined);
}
