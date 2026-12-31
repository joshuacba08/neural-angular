import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import '@angular/compiler';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  createEnvironmentInjector,
  EnvironmentInjector,
  REQUEST,
  REQUEST_CONTEXT,
} from '@angular/core';
import { getTestBed, TestBed } from '@angular/core/testing';
import { BrowserTestingModule } from '@angular/platform-browser/testing';
import { platformServerTesting } from '@angular/platform-server/testing';

const { provideNeuralLocalApi } =
  await import('../../packages/ssr/dist/fesm2022/neuralangular-angular-ssr.mjs');

/** The network. Its answers say so. */
const network = createServer((_request, response) => {
  response.setHeader('content-type', 'application/json');
  response.end('{"from":"network"}');
});
let origin;

before(async () => {
  getTestBed().initTestEnvironment(
    BrowserTestingModule,
    platformServerTesting(),
  );
  network.listen(0, '127.0.0.1');
  await once(network, 'listening');
  origin = `http://127.0.0.1:${network.address().port}`;
});
after(() => {
  network.close();
  network.closeAllConnections();
});

/** The `HttpClient` of one page, and a function that waits for its answer. */
function page(neuralLocalApi, { options, request, interceptor } = {}) {
  const injector = createEnvironmentInjector(
    [
      provideHttpClient(withInterceptors(interceptor ? [interceptor] : [])),
      provideNeuralLocalApi(options),
      {
        provide: REQUEST,
        useValue:
          request === null
            ? null
            : new Request(`${origin}/page`, { headers: { cookie: 'sid=1' } }),
      },
      {
        provide: REQUEST_CONTEXT,
        useValue: neuralLocalApi ? { neuralLocalApi } : null,
      },
    ],
    TestBed.inject(EnvironmentInjector),
  );
  const http = injector.get(HttpClient);
  const send = (url, init, method = 'GET') =>
    new Promise((resolve) =>
      http
        .request(method, url.startsWith('/') ? origin + url : url, {
          observe: 'response',
          ...init,
        })
        .subscribe({ next: resolve, error: resolve }),
    );
  return { injector, send };
}

const local = () => Response.json({ from: 'process' });

test('reads the API inside the process', async () => {
  const seen = [];
  const { send } = page((request) => {
    seen.push(request);
    return Response.json({ from: 'process' }, { headers: { etag: '"1"' } });
  });
  const answer = await send('/api/time', {
    params: { zone: 'UTC' },
    headers: { 'x-page': 'yes' },
  });
  assert.equal(answer.status, 200);
  assert.deepEqual(answer.body, { from: 'process' });
  assert.equal(answer.headers.get('etag'), '"1"');
  assert.equal(answer.url, `${origin}/api/time?zone=UTC`);
  assert.equal(seen[0].url, answer.url);
  assert.equal(seen[0].headers.get('x-page'), 'yes');
  assert.match(seen[0].headers.get('accept'), /application\/json/);
  // A page with a public cache must not get data of a person by accident.
  assert.equal(seen[0].headers.get('cookie'), null);
});

test('uses the network for everything else', async () => {
  const { send } = page(local);
  const from = async (...args) => (await send(...args)).body.from;
  assert.equal(await from('/other'), 'network');
  assert.equal(await from('/apiary'), 'network');
  assert.equal(await from('/api/time', { body: {} }, 'POST'), 'network');
  const otherSite = origin.replace('127.0.0.1', 'localhost');
  const answer = await send(`${otherSite}/api/time`);
  assert.notDeepEqual(answer.body, { from: 'process' });

  const build = page(local, { request: null });
  assert.equal((await build.send('/api/time')).body.from, 'network');
  const noServer = page(undefined);
  assert.equal((await noServer.send('/api/time')).body.from, 'network');
});

test('the path of the API can change', async () => {
  const { send } = page(local, { options: { path: 'v1/data/' } });
  assert.equal((await send('/v1/data/time')).body.from, 'process');
  assert.equal((await send('/api/time')).body.from, 'network');
});

test('gives the same errors as HttpClient', async () => {
  const answers = {
    '/api/missing': () => Response.json({ code: 'missing' }, { status: 404 }),
    '/api/page': () => new Response('<h1>Oops</h1>', { status: 502 }),
    '/api/broken': () => new Response('{'),
    '/api/empty': () => new Response(null, { status: 204 }),
    '/api/text': () => new Response('hello'),
    '/api/crash': () => {
      throw new Error('crash');
    },
  };
  const { send } = page((request) => answers[new URL(request.url).pathname]());

  const missing = await send('/api/missing');
  assert.equal(missing.name, 'HttpErrorResponse');
  assert.equal(missing.status, 404);
  assert.deepEqual(missing.error, { code: 'missing' });
  const oops = await send('/api/page');
  assert.equal(oops.status, 502);
  assert.equal(oops.error, '<h1>Oops</h1>');
  const broken = await send('/api/broken');
  assert.equal(broken.name, 'HttpErrorResponse');
  assert.equal(broken.error.text, '{');
  assert.equal((await send('/api/empty')).body, null);
  const text = await send('/api/text', { responseType: 'text' });
  assert.equal(text.body, 'hello');
  const crash = await send('/api/crash');
  assert.equal(crash.status, 0);
  assert.equal(crash.error.message, 'crash');
});

test('runs the interceptors once', async () => {
  let runs = 0;
  const { send } = page(
    (request) => Response.json(request.headers.get('authorization')),
    {
      interceptor: (request, next) => {
        runs += 1;
        return next(request.clone({ setHeaders: { authorization: 'me' } }));
      },
    },
  );
  assert.equal((await send('/api/me')).body, 'me');
  assert.equal(runs, 1);
});

test('stops the API when the page ends or the time is over', async () => {
  const signals = [];
  const never = (request) => {
    signals.push(request.signal);
    return new Promise(() => undefined);
  };
  const slow = await page(never).send('/api/slow', { timeout: 20 });
  assert.equal(slow.status, 0);
  assert.equal(slow.error.name, 'TimeoutError');
  assert.ok(signals[0].aborted);

  const { injector, send } = page(never);
  void send('/api/slow');
  injector.destroy();
  assert.ok(signals[1].aborted);
});
