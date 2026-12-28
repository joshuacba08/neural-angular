import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import * as z from 'zod/mini';
import { NeuralApiError } from '@neuralangular/angular-ssr/server';
import { defineEndpoint } from '@neuralangular/angular-api';
import {
  defineHandler,
  defineProtectedHandler,
  mountApi,
} from '@neuralangular/angular-api/server';

const users = {
  ada: { id: 'ada', org: 'north', roles: ['orders'] },
  bob: { id: 'bob', org: 'south', roles: ['orders'] },
  eve: { id: 'eve', org: 'north', roles: [] },
};
const contract = {
  method: 'POST',
  path: '/api/orgs/:org/orders',
  params: z.strictObject({ org: z.string() }),
  body: z.strictObject({ item: z.string(), userId: z.optional(z.string()) }),
  response: z.strictObject({ owner: z.string(), item: z.string() }),
  protected: true,
};
const create = defineEndpoint({ ...contract, id: 'orders.create' });
const cookie = /(?:^|; )sid=(\w+)/;
const fromCookie = ({ request }) =>
  users[cookie.exec(request.headers.get('cookie') ?? '')?.[1]];
const sameOrg = ({ identity, params }) =>
  identity.roles.includes('orders') && identity.org === params.org;

/** An operation that records every step it reaches. */
function operation(options = {}, endpoint = create) {
  const steps = [];
  const step = (name, run) => (context) => {
    steps.push(name);
    return run(context);
  };
  const {
    authenticate = fromCookie,
    authorize = sameOrg,
    handler = ({ identity, body }) => ({
      owner: identity.id,
      item: body.item,
    }),
    ...rest
  } = options;
  const route = defineProtectedHandler(endpoint, {
    onError: (error) => steps.push(error),
    ...rest,
    authenticate: step('authenticate', authenticate),
    authorize: step('authorize', authorize),
    handler: step('handler', handler),
  });
  const send = async ({ user, org = 'north', body, headers, ...init } = {}) => {
    const response = await route.fetch(
      new Request(`https://example.test/api/orgs/${org}/orders`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(user && { cookie: `theme=dark; sid=${user}` }),
          ...headers,
        },
        body: body ?? '{"item":"pen"}',
        ...init,
      }),
    );
    const json = await response.json();
    return {
      status: response.status,
      code: json.error?.code,
      json,
      headers: response.headers,
      steps: steps.splice(0),
    };
  };
  return { route, send };
}

test('401, 403 and 200: a denied caller never reaches the handler', async () => {
  const { send } = operation();
  const anonymous = await send();
  assert.equal(anonymous.status, 401);
  assert.deepEqual(anonymous.json.error, {
    code: 'unauthenticated',
    message: 'Sign in to continue.',
  });
  assert.equal(anonymous.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(anonymous.steps, ['authenticate']);

  for (const [user, org] of [
    ['eve', 'north'],
    ['ada', 'south'],
  ]) {
    const denied = await send({ user, org });
    assert.equal(denied.status, 403, user);
    assert.deepEqual(denied.json.error, {
      code: 'forbidden',
      message: 'You do not have access.',
    });
    assert.deepEqual(denied.steps, ['authenticate', 'authorize']);
  }

  const allowed = await send({ user: 'ada' });
  assert.equal(allowed.status, 200);
  assert.deepEqual(allowed.json, { owner: 'ada', item: 'pen' });
  assert.deepEqual(allowed.steps, ['authenticate', 'authorize', 'handler']);
});

test('the order is origin, quota, body limits, identity, input, permission', async () => {
  const { send } = operation({ maxBodyBytes: 60 });
  const cases = [
    // Before the identity: cheap checks that reveal nothing about the data.
    [403, 'forbidden_origin', [], { headers: { origin: 'https://evil.test' } }],
    [413, 'body_too_large', [], { body: `{"item":"${'x'.repeat(60)}"}` }],
    [400, 'invalid_json', [], { body: '{' }],
    // An anonymous caller does not learn whether the input is valid.
    [401, 'unauthenticated', ['authenticate'], { body: '{}' }],
    [400, 'invalid_body', ['authenticate'], { user: 'eve', body: '{}' }],
    [403, 'forbidden', ['authenticate', 'authorize'], { user: 'eve' }],
  ];
  for (const [status, code, steps, init] of cases) {
    const result = await send(init);
    assert.deepEqual(
      [result.status, result.code, result.steps],
      [status, code, steps],
    );
  }

  const limited = operation({ rateLimit: { limit: 1, windowMs: 60_000 } });
  assert.equal((await limited.send()).status, 401);
  const refused = await limited.send({ user: 'ada' });
  assert.equal(refused.status, 429);
  assert.deepEqual(refused.steps, []);
});

test('a body cannot choose the identity', async () => {
  const seen = [];
  const { send } = operation({
    authenticate: (context) => {
      seen.push(Object.keys(context).sort());
      return fromCookie(context);
    },
  });
  const body = '{"item":"pen","userId":"bob"}';
  assert.equal((await send({ body })).status, 401);
  assert.equal((await send({ body, user: 'ada' })).json.owner, 'ada');
  assert.deepEqual(seen[0], [
    'clientIp',
    'request',
    'requestId',
    'session',
    'signal',
    'url',
  ]);
});

test('a missing policy throws, and any doubtful result is a denial', async () => {
  const handler = () => ({ owner: 'x', item: 'x' });
  const policy = { authenticate: fromCookie, authorize: () => true };
  for (const partial of [
    {},
    { authenticate: fromCookie },
    { authorize: () => true },
    { authenticate: fromCookie, authorize: true },
  ]) {
    assert.throws(
      () => defineProtectedHandler(create, { handler, ...partial }),
      /orders\.create needs authenticate and authorize/,
    );
  }
  assert.throws(
    () => defineHandler(create, { handler, ...policy }),
    /orders\.create is protected\. Use defineProtectedHandler/,
  );
  const { protected: _, ...open } = contract;
  assert.throws(
    () =>
      defineProtectedHandler(defineEndpoint({ ...open, id: 'open' }), {
        handler,
        ...policy,
      }),
    /open is not protected\. Add "protected: true"/,
  );
  for (const value of [false, null, 'yes', 1]) {
    assert.throws(
      () => defineEndpoint({ ...contract, id: 'bad', protected: value }),
      { code: 'invalid_endpoint' },
    );
  }

  for (const identity of [undefined, null, false, true, '', 'ada', 7]) {
    const { send } = operation({ authenticate: async () => identity });
    const result = await send({ user: 'ada' });
    assert.equal(result.status, 401, String(identity));
    assert.deepEqual(result.steps, ['authenticate']);
  }
  for (const answer of [undefined, null, false, 1, 'true', {}]) {
    const { send } = operation({ authorize: async () => answer });
    const result = await send({ user: 'ada' });
    assert.equal(result.status, 403, String(answer));
    assert.deepEqual(result.steps, ['authenticate', 'authorize']);
  }
});

test('a failing policy denies: hidden when unexpected, exact when chosen', async () => {
  const secret = 'identity-provider-secret';
  const fail = () => {
    throw new Error(secret);
  };
  for (const options of [{ authenticate: fail }, { authorize: fail }]) {
    const { send } = operation(options);
    const result = await send({ user: 'ada' });
    assert.equal(result.status, 500);
    assert.equal(result.code, 'internal_error');
    assert.doesNotMatch(JSON.stringify(result.json), new RegExp(secret));
    assert.equal(result.steps.at(-1).message, secret);
    assert.ok(!result.steps.includes('handler'));
  }

  const token = await operation({
    authenticate: () => {
      throw new NeuralApiError(401, 'token_expired', 'Expired.', {
        headers: { 'WWW-Authenticate': 'Bearer error="invalid_token"' },
      });
    },
  }).send();
  assert.equal(token.status, 401);
  assert.equal(token.code, 'token_expired');
  assert.match(token.headers.get('www-authenticate'), /^Bearer/);

  const hidden = defineEndpoint({
    ...contract,
    id: 'orders.hidden',
    errors: { org_not_found: 404 },
  });
  const missing = await operation(
    {
      authorize: ({ error }) => {
        throw error('org_not_found', 'Not found.');
      },
    },
    hidden,
  ).send({ user: 'ada' });
  assert.deepEqual([missing.status, missing.code], [404, 'org_not_found']);
});

test('nothing runs after a timeout or a disconnection', async () => {
  const release = Promise.withResolvers();
  const done = Promise.withResolvers();
  const calls = [];
  const route = defineProtectedHandler(create, {
    timeoutMs: 30,
    authenticate: () => users.ada,
    authorize: async () => {
      await release.promise;
      setImmediate(done.resolve);
      return true;
    },
    onError: () => undefined,
    handler: () => calls.push('write'),
  });
  const request = () =>
    new Request('https://example.test/api/orgs/north/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"item":"pen"}',
    });
  assert.equal((await route.fetch(request())).status, 504);
  release.resolve();
  await done.promise;
  assert.deepEqual(calls, []);

  // No rejection may be left without an owner: it would stop the process.
  const unhandled = [];
  const listen = (error) => unhandled.push(error);
  process.on('unhandledRejection', listen);
  const read = defineEndpoint({
    id: 'read',
    method: 'GET',
    path: '/read',
    response: z.string(),
    protected: true,
  });
  let asked = 0;
  const gone = await defineProtectedHandler(read, {
    authenticate: () => void (asked += 1),
    authorize: () => true,
    handler: () => 'x',
  }).fetch(new Request('https://example.test/read'), {
    signal: AbortSignal.abort(),
  });
  await new Promise((resolve) => setTimeout(resolve, 10));
  process.off('unhandledRejection', listen);
  assert.equal(gone.status, 499);
  assert.equal(asked, 0);
  assert.deepEqual(unhandled, []);
});

test('Express sessions: concurrent users and organizations stay apart', async (t) => {
  const app = express();
  // Stands for passport or express-session: it leaves the user on the request.
  app.use(async (req, _res, next) => {
    const id = cookie.exec(req.headers.cookie ?? '')?.[1];
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 5));
    req.user = users[id];
    next();
  });
  // Holds every request between the policy steps until all have arrived, so
  // any state shared between requests would be overwritten.
  const total = 40;
  const barrier = () => {
    let waiting = 0;
    const open = Promise.withResolvers();
    return () => {
      waiting += 1;
      if (waiting === total) open.resolve();
      return open.promise;
    };
  };
  const [identified, permitted] = [barrier(), barrier()];
  const written = [];
  mountApi(
    app,
    [
      defineProtectedHandler(create, {
        authenticate: async ({ session }) => {
          await identified();
          return session;
        },
        authorize: async (context) => {
          await permitted();
          return sameOrg(context);
        },
        handler: ({ identity, params, body }) => {
          written.push([identity.id, params.org, body.item]);
          return { owner: identity.id, item: body.item };
        },
      }),
    ],
    { session: (req) => req.user },
  );
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const results = await Promise.all(
    Array.from({ length: total }, async (_, i) => {
      const user = i % 2 ? 'ada' : 'bob';
      const org = i % 4 < 2 ? 'north' : 'south';
      const response = await fetch(`${base}/api/orgs/${org}/orders`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: `sid=${user}`,
        },
        body: JSON.stringify({ item: `item-${i}`, userId: 'eve' }),
      });
      const allowed = users[user].org === org;
      const json = await response.json();
      assert.equal(response.status, allowed ? 200 : 403);
      if (allowed) assert.deepEqual(json, { owner: user, item: `item-${i}` });
      return allowed;
    }),
  );
  assert.equal(results.filter(Boolean).length, total / 2);
  assert.equal(written.length, total / 2);
  assert.ok(written.every(([id, org]) => users[id].org === org));
});

test('without the session option Express gives no identity', async (t) => {
  const app = express();
  app.use((req, _res, next) => {
    req.user = users.ada;
    next();
  });
  const sessions = [];
  const read = defineEndpoint({
    id: 'read',
    method: 'GET',
    path: '/read',
    response: z.string(),
    protected: true,
  });
  mountApi(app, [
    defineProtectedHandler(read, {
      authenticate: ({ session }) => {
        sessions.push(session);
        return session;
      },
      authorize: () => true,
      handler: () => 'x',
    }),
  ]);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const url = `http://127.0.0.1:${server.address().port}/read`;
  assert.equal((await fetch(url)).status, 401);
  assert.deepEqual(sessions, [undefined]);
});
