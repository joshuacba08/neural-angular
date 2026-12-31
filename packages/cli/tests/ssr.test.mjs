import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp, fakeNpm, neural, spec } from './app.mjs';

function newApp(t, ...options) {
  const app = createApp(t, { 'angular.json': null, 'package.json': null });
  const { status, output } = neural(
    ['new', 'my-app', '--yes', '--package-manager', 'npm', ...options],
    app.folder,
    fakeNpm(app.folder, 0),
  );
  assert.equal(status, 0, output);
  return { ...app, output };
}

test('--ssr replaces Express with a server that is ready for production', (t) => {
  const app = newApp(t, '--ssr', '--style', 'css');

  const manifest = JSON.parse(app.read('my-app/package.json'));
  assert.ok(!('express' in manifest.dependencies));
  assert.ok(!('@types/express' in manifest.devDependencies));
  const packages = JSON.parse(app.read('npm.json'));
  assert.ok(packages.includes(spec('ssr')), packages.join(' '));
  assert.ok(packages.some((name) => name.startsWith('hono@')));
  assert.ok(packages.some((name) => name.startsWith('@hono/node-server@')));

  const server = app.read('my-app/src/server.ts');
  assert.doesNotMatch(server, /express/);
  assert.match(server, /secureHeaders\(/);
  assert.match(server, /allowedHosts: env\.NG_ALLOWED_HOSTS/);
  // A backslash that the template loses would let any page match.
  assert.ok(server.includes(String.raw`'/:file{.+\\.\\w+}'`), server);
  assert.ok(
    server.includes(String.raw`/(-[A-Z0-9]{8}|\bchunk-[\w-]{8})\.\w+$/`),
    server,
  );
  assert.match(
    app.read('my-app/src/server/env.ts'),
    /'localhost,127\.0\.0\.1'/,
  );
  assert.match(app.read('my-app/src/server/api.ts'), /defineNeuralApiRoute/);

  const config = app.read('my-app/src/app/app.config.ts');
  assert.match(config, /provideRouter\(routes\),\n {4}\/\/ The browser/);
  assert.match(config, /provideNeuralHydration\(\{/);
  assert.doesNotMatch(config, /provideClientHydration/);
  assert.match(
    app.read('my-app/src/app/app.routes.server.ts'),
    /neuralRoute\.server\('\*\*', \{ cache: 'private-no-store' \}\)/,
  );

  assert.match(app.read('my-app/src/app/app.routes.ts'), /path: 'server'/);
  assert.match(
    app.read('my-app/src/app/welcome/welcome.html'),
    /<a href="\/server">/,
  );
  assert.ok(app.has('my-app/src/app/server-demo/server-demo.css'));
  assert.match(app.read('my-app/README.md'), /dist\/my-app\/server/);
  assert.match(app.output, /set NG_ALLOWED_HOSTS to your domain/);

  assert.match(server, /angular\.handle\(c\.req\.raw, context\)/);
  assert.match(
    app.read('my-app/src/app/app.config.server.ts'),
    /provideServerRendering\(withRoutes\(serverRoutes\)\),\n {4}\/\/ The pages.*\n {4}provideNeuralLocalApi\(\),\n {2}\]/,
  );
  // Nothing of Vercel, which the person did not choose.
  assert.ok(!app.has('my-app/vercel.json'));
  assert.doesNotMatch(server, /vercel/i);
  assert.doesNotMatch(app.read('npm.json'), /angular-adapters/);
  assert.doesNotMatch(app.read('my-app/README.md'), /vercel/i);
});

test('--deploy vercel prepares the same server for Vercel', (t) => {
  const app = newApp(t, '--deploy', 'vercel');

  const packages = JSON.parse(app.read('npm.json'));
  assert.ok(packages.includes(spec('ssr')), packages.join(' '));
  assert.ok(packages.includes(spec('adapters')), packages.join(' '));
  const { buildCommand, framework } = JSON.parse(
    app.read('my-app/vercel.json'),
  );
  assert.equal(framework, null);
  assert.equal(buildCommand, 'npm run build:vercel');
  const { scripts } = JSON.parse(app.read('my-app/package.json'));
  assert.match(
    scripts['build:vercel'],
    /^ng build && neural-vercel-build --input dist\/my-app /,
  );
  assert.match(app.read('my-app/.gitignore'), /^\/\.vercel$/m);

  const server = app.read('my-app/src/server.ts');
  assert.match(server, /new AngularAppEngine\(\n {2}createNeuralVercelEngine/);
  assert.match(server, /\nexport default createNeuralVercelHandler\(/);
  assert.match(server, /\nexport const reqHandler =/);
  assert.match(app.read('my-app/README.md'), /## Vercel\n/);
  assert.match(app.output, /import the repository in Vercel/);
});

test('wrong deploy options fail before anything is written', (t) => {
  const app = createApp(t, { 'angular.json': null, 'package.json': null });
  const env = fakeNpm(app.folder, 0);
  for (const [options, message] of [
    [['--deploy', 'netlify'], /--deploy is node or vercel, not "netlify"/],
    [['--deploy', 'vercel', '--no-ssr'], /Remove --no-ssr/],
  ]) {
    const { status, output } = neural(
      ['new', 'my-app', '--yes', ...options],
      app.folder,
      env,
    );
    assert.equal(status, 1);
    assert.match(output, message);
    assert.ok(!app.has('my-app'));
  }
});

test('an app without --ssr has nothing of the server', (t) => {
  const app = newApp(t);
  assert.ok(!app.has('my-app/src/server.ts'));
  assert.ok(!app.has('my-app/src/server'));
  assert.ok(!app.has('my-app/src/app/server-demo'));
  assert.doesNotMatch(app.read('my-app/src/app/app.routes.ts'), /server/);
  assert.doesNotMatch(
    app.read('my-app/src/app/welcome/welcome.html'),
    /\/server/,
  );
  assert.doesNotMatch(app.read('npm.json'), /hono|angular-ssr/);
  assert.doesNotMatch(app.output, /NG_ALLOWED_HOSTS/);
});
