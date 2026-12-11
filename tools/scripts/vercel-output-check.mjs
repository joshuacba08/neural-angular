import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve('.vercel/output');
const secret = process.env.NEURAL_API_SECRET;
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));
const functionConfig = JSON.parse(
  readFileSync(join(root, 'functions/ssr.func/.vc-config.json'), 'utf8'),
);

assert.equal(config.version, 3);
assert.deepEqual(config.routes.at(-2), { handle: 'filesystem' });
assert.deepEqual(config.routes.at(-1), { src: '/.*', dest: '/ssr' });
assert.equal(functionConfig.runtime, 'nodejs22.x');
assert.equal(functionConfig.handler, 'server.mjs');
assert.ok(
  readFileSync(join(root, 'static/index.html'), 'utf8').includes('<app-root'),
);

// neural-vercel-build scans static/ before publishing; check the result too.
for (const file of listFiles(join(root, 'static'))) {
  assert.equal(
    readFileSync(file).includes(Buffer.from('neural:server-only-module')),
    false,
    `Server-only code reached public Vercel asset ${file}`,
  );
}

if (secret) {
  for (const file of listFiles(join(root, 'static'))) {
    assert.equal(
      readFileSync(file).includes(Buffer.from(secret)),
      false,
      `Secret leaked into public Vercel asset ${file}`,
    );
  }
  assert.equal(
    readFileSync(join(root, 'config.json'), 'utf8').includes(secret),
    false,
  );
  assert.equal(
    readFileSync(
      join(root, 'functions/ssr.func/.vc-config.json'),
      'utf8',
    ).includes(secret),
    false,
  );
}

await checkLocalizedCache();
console.log('Neural Angular Vercel output check passed.');

async function checkLocalizedCache() {
  const ar = 'argentina.example';
  const ca = 'canada.example';
  const pathname = '/product/vision-kit';
  Object.assign(process.env, {
    VERCEL: '1',
    VERCEL_URL: 'neural-preview.vercel.app',
    VERCEL_PROJECT_PRODUCTION_URL: ar,
    NEURAL_ALLOWED_HOSTS: [ar, ca].join(','),
  });
  delete process.env.NEURAL_CANONICAL_ORIGIN;

  const { default: handler } = await import(
    pathToFileURL(join(root, 'functions/ssr.func', functionConfig.handler)).href
  );
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');

  try {
    await once(server, 'listening');
    const { port } = server.address();
    console.log(
      `Vercel test function listening on 127.0.0.1:${port} (PID ${process.pid}).`,
    );
    const cached = new Map();
    let renders = 0;

    async function getPage(host, language) {
      const url = `https://${host}${pathname}`;
      const requestHeaders = { 'accept-language': language };
      const variants = cached.get(url) ?? [];
      // Model one fresh Vercel CDN entry per URL and declared Vary values.
      const hit = variants.find(({ vary, headers }) =>
        vary.every((field) => headers[field] === requestHeaders[field]),
      );
      if (hit) return { ...hit.page, cache: 'HIT' };

      renders += 1;
      const page = await readPage(port, pathname, {
        ...requestHeaders,
        Host: host,
        'X-Forwarded-Host': host,
        'X-Forwarded-Proto': 'https',
      });
      assert.equal(page.status, 200, page.body);
      assert.match(
        page.headers['vercel-cdn-cache-control'],
        /\bs-maxage=300\b/,
      );
      const vary =
        page.headers.vary
          ?.toLowerCase()
          .split(',')
          .map((field) => field.trim()) ?? [];
      variants.push({ page, vary, headers: requestHeaders });
      cached.set(url, variants);
      return { ...page, cache: 'MISS' };
    }

    const cases = [
      [ar, 'es-AR, en;q=0.5', 'es-AR', 'Catálogo de productos'],
      [ca, 'es-AR, en;q=0.5', 'es-AR', 'Catálogo de productos'],
      [ca, 'en-CA, es;q=0.5', 'en-US', 'Product catalog'],
      [ar, 'en-CA, es;q=0.5', 'en-US', 'Product catalog'],
    ];
    const originalIds = new Map();
    for (const cache of ['MISS', 'HIT']) {
      for (const [host, preference, locale, text] of cases) {
        const page = await getPage(host, preference);
        assert.equal(page.cache, cache, `${host} ${preference}`);
        assert.equal(page.headers['content-language'], locale);
        assert.match(page.headers.vary ?? '', /\baccept-language\b/i);
        assert.ok(
          page.body.includes(`https://${host}`),
          `Wrong origin for ${host}`,
        );
        assert.ok(page.body.includes(text), `Wrong HTML for ${host} ${locale}`);
        const id = page.headers['x-neural-request-id'];
        assert.ok(id);
        const key = `${host} ${locale}`;
        if (cache === 'MISS') originalIds.set(key, id);
        else assert.equal(id, originalIds.get(key));
        console.log(`${cache} ${host} ${locale} ${pathname}`);
      }
    }
    assert.equal(renders, 4);
    assert.equal(new Set(originalIds.values()).size, 4);

    const direct = await readPage(port, pathname, {
      Host: ca,
      'X-Forwarded-Proto': 'https',
      'Accept-Language': 'en-US',
    });
    assert.equal(direct.status, 200);
    assert.ok(direct.body.includes(`https://${ca}`));
    assert.equal(direct.headers['content-language'], 'en-US');

    const inconsistent = await readPage(port, pathname, {
      Host: ar,
      'X-Forwarded-Host': ca,
      'X-Forwarded-Proto': 'https',
    });
    assert.equal(inconsistent.status, 400);
    assert.equal(inconsistent.headers['cache-control'], 'private, no-store');
    assert.equal(inconsistent.headers['vercel-cdn-cache-control'], undefined);
  } finally {
    await new Promise((done) => {
      server.close(done);
      server.closeAllConnections();
    });
  }
}

function readPage(port, path, headers) {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        headers,
        signal: AbortSignal.timeout(15_000),
      },
      (response) => {
        response.setEncoding('utf8');
        let body = '';
        response.on('data', (chunk) => {
          body += chunk;
        });
        response.on('error', reject);
        response.on('end', () =>
          resolve({
            body,
            headers: response.headers,
            status: response.statusCode,
          }),
        );
      },
    );
    req.on('error', reject);
    req.end();
  });
}

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}
