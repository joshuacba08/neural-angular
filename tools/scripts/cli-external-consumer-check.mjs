import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BLOCKS } from '../../packages/cli/src/blocks.ts';
import { EXAMPLES } from '../../packages/cli/src/examples.ts';
import { PACKAGES } from '../../packages/schematics/src/index.ts';

/**
 * Packs the CLI, runs it in apps that `ng new` creates and in one that it
 * creates with `npm create neural-angular`, and builds them. It
 * covers what the tests cannot: the published files, a real install, and
 * whether Angular compiles the result with the published Angular UI.
 *
 * Set NEURAL_KEEP to a folder to keep the builds there.
 */
const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'neural-cli-external-'));
const tool = join(temp, 'tool');
const scss = join(temp, 'scss');
const css = join(temp, 'css');
const fresh = join(temp, 'fresh');

/**
 * Shows the block that needs a service of the app. Angular also compiles the
 * blocks that no page imports, because they are in src.
 */
const BLOCKS_PAGE = `import { Component, Injectable } from '@angular/core';
import { Routes } from '@angular/router';
import { type AccessGateway, provideSignIn, SignIn } from './blocks/sign-in';

@Injectable()
class Gateway implements AccessGateway {
  async signIn() {
    return 'authenticated' as const;
  }
  async requestReset() {}
}

@Component({
  imports: [SignIn],
  template: '<n-sign-in />',
})
class Page {}

export default [
  {
    path: '',
    component: Page,
    providers: [Gateway, provideSignIn(Gateway)],
  },
] satisfies Routes;
`;

try {
  await checkVersions();
  mkdirSync(tool);
  writeFileSync(join(tool, 'package.json'), '{"name":"tool","private":true}');
  await Promise.all([
    packTools().then((tarballs) =>
      run('npm', ['install', '--no-audit', '--no-fund', ...tarballs], tool),
    ),
    run(
      'npx',
      [
        '-y',
        '@angular/cli@22',
        'new',
        'scss',
        '--defaults',
        '--ssr',
        '--style=scss',
        '--skip-git',
        '--package-manager=npm',
      ],
      temp,
    ),
  ]);
  const neural = join(tool, 'node_modules/@neuralangular/cli/dist/bin.js');

  writePages(scss, []);
  const modules = join(scss, 'node_modules');
  cpSync(scss, css, {
    recursive: true,
    filter: (path) => !path.startsWith(modules + sep) && path !== modules,
  });
  symlinkSync(modules, join(css, 'node_modules'), 'junction');

  // It has its own packages, so it can run next to the other apps.
  const created = createApp();
  // Without this, a failure before the await below would hide its error.
  created.catch(() => undefined);

  await run(process.execPath, [neural, 'init', '--yes'], scss);
  const added = ['charts', 'flow', 'editor', 'scheduler', 'mobile'];
  await run(process.execPath, [neural, 'add', ...added, '--yes'], scss);
  await run(
    process.execPath,
    [neural, 'block', ...BLOCKS.map(({ slug }) => slug), '--yes'],
    scss,
  );
  await run(
    process.execPath,
    [neural, 'theme', '--primary', '22d3ee', '--name', 'Ocean', '--yes'],
    scss,
  );
  await run(process.execPath, [neural, 'doctor'], scss);
  writePages(scss, added);
  await run(
    process.execPath,
    [
      neural,
      'init',
      '--yes',
      '--skip-install',
      '--style',
      'css',
      '--theme',
      'paper-indigo',
    ],
    css,
  );
  await Promise.all(
    [scss, css].map((app) =>
      run(
        process.execPath,
        ['node_modules/@angular/cli/bin/ng.js', 'build'],
        app,
      ),
    ),
  );

  await created;

  if (process.env.NEURAL_KEEP) {
    for (const app of [scss, css, fresh]) {
      cpSync(join(app, 'dist'), join(process.env.NEURAL_KEEP, basename(app)), {
        recursive: true,
      });
    }
  }

  for (const [app, scheme] of [
    [scss, 'dark'],
    [css, 'light'],
    [fresh, 'light'],
  ]) {
    const output = join(
      app,
      'dist',
      app === fresh ? 'fresh' : 'scss',
      'browser',
    );
    const files = readdirSync(output);
    const read = (pattern) =>
      files
        .filter((name) => pattern.test(name))
        .map((name) => readFileSync(join(output, name), 'utf8'))
        .join('\n');
    const styles = read(/\.css$/);
    assert.match(styles, /--n-surface-1/, 'The styles of UI are missing.');
    const html = read(/^index\.html$/);
    assert.match(html, new RegExp(`<html[^>]*data-n-theme="${scheme}"`));
    assert.match(html, /<n-button/, 'The page was not rendered on the server.');
    if (app === fresh) {
      assert.match(
        styles,
        /\.bg-n-surface-2\s*\{/,
        'Tailwind CSS did not create the class of the theme.',
      );
    }
    if (app === scss) {
      assert.match(read(/\.js$/), /oceanTheme|["'`]ocean["'`]/);
      for (const part of [/\.nf-handle/, /\.n-ed-root/, /\.ns-scheduler/, /\.katex/]) {
        assert.match(styles, part);
      }
      for (const [id, element] of [
        ['charts', '<n-chart'],
        ['flow', '<n-flow'],
        ['editor', '<n-editor'],
        ['scheduler', '<n-scheduler'],
        ['blocks', 'Welcome back'],
      ]) {
        const route = readFileSync(join(output, id, 'index.html'), 'utf8');
        assert.ok(route.includes(element), `/${id} was not rendered.`);
      }
    }
  }
  assert.match(
    readFileSync(join(scss, 'package.json'), 'utf8'),
    /"@neuralangular\/angular-ui": "\^/,
  );

  console.log('Neural CLI external consumer check passed.');
} finally {
  // The link first, so that its target is only removed once.
  rmSync(join(css, 'node_modules'), { force: true, recursive: false });
  rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
}

/**
 * The CLI asks npm for the versions of the workspace. Between a new version and
 * its release npm does not have it. The check then uses the local build of the
 * packages of the server, because the CLI writes code that needs them, and of a
 * package without any release, and the version that npm has of the others. The CLI itself must not be released in
 * that state.
 */
async function checkVersions() {
  const waiting = [];
  const local = {};
  const server = ['ssr', 'adapters'];
  await Promise.all(
    [...Object.keys(PACKAGES), ...server].map(async (id) => {
      const { name, version } = JSON.parse(
        readFileSync(join(root, 'packages', id, 'package.json'), 'utf8'),
      );
      const url = `https://registry.npmjs.org/${name}/${version}`;
      const { ok, status } = await fetch(url);
      if (ok) return;
      if (status !== 404) throw new Error(`npm returned ${status}: ${url}`);
      waiting.push(`${name}@${version}`);
      const released = (await fetch(`https://registry.npmjs.org/${name}`)).ok;
      if (released && !server.includes(id)) return;
      const folder = join(temp, 'local', id);
      mkdirSync(folder, { recursive: true });
      await run(
        'npm',
        ['pack', '--pack-destination', folder],
        join(root, 'packages', id),
      );
      const [file] = readdirSync(folder);
      local[name] = `file:${join(folder, file).replaceAll(sep, '/')}`;
    }),
  );
  if (waiting.length === 0) return;
  const message = `Not on npm yet: ${waiting.join(', ')}.`;
  if (process.env.GITHUB_REF_NAME?.startsWith('cli-v')) {
    throw new Error(`${message} Publish them before the CLI.`);
  }
  console.warn(
    `${message} The check uses the local build of ${Object.keys(local).join(', ') || 'none'}, and the versions that npm has of the others.`,
  );
  process.env.NEURAL_ANY_VERSION = '1';
  process.env.NEURAL_LOCAL_PACKAGES = JSON.stringify(local);
}

/** Packs the CLI and create-neural-angular. Returns the tarballs. */
async function packTools() {
  const copy = join(temp, 'create');
  cpSync(join(root, 'packages/create'), copy, {
    recursive: true,
    filter: (path) => basename(path) !== 'node_modules',
  });
  // pnpm also writes the version here when it publishes the package.
  const manifest = join(copy, 'package.json');
  const { version } = JSON.parse(
    readFileSync(join(root, 'packages/cli/package.json'), 'utf8'),
  );
  writeFileSync(
    manifest,
    readFileSync(manifest, 'utf8').replace('workspace:^', `^${version}`),
  );
  for (const folder of [join(root, 'packages/cli'), copy]) {
    await run('npm', ['pack', '--pack-destination', temp], folder);
  }
  return readdirSync(temp)
    .filter((name) => name.endsWith('.tgz'))
    .map((name) => `../${name}`);
}

/** Creates an app as `npm create neural-angular` does, tests it and builds it. */
async function createApp() {
  await run(
    process.execPath,
    [
      join(tool, 'node_modules/create-neural-angular/index.js'),
      ...['fresh', '--yes', '--tailwind', '--deploy', 'vercel'],
      ...['--add', 'charts'],
      ...['--theme', 'warm-sand', '--package-manager', 'npm'],
      ...['--agents', 'claude,codex,cursor,antigravity'],
    ],
    temp,
  );
  assert.match(
    readFileSync(join(fresh, 'AGENTS.md'), 'utf8'),
    /^You are an expert in TypeScript, Angular[\s\S]*## Neural Angular/,
  );
  const page = join(fresh, 'src/app/welcome/welcome.html');
  writeFileSync(
    page,
    `${readFileSync(page, 'utf8')}<p class="bg-n-surface-2">Tailwind</p>\n`,
  );
  const ng = join(fresh, 'node_modules/@angular/cli/bin/ng.js');
  await run(process.execPath, [ng, 'test', '--watch=false'], fresh);
  // The command of vercel.json. It also makes the build of any other server.
  await run('npm', ['run', 'build:vercel'], fresh);
  await checkServer();
  await checkVercel();
}

/**
 * Runs the output for Vercel as Vercel does: first the files, with the headers
 * of the routes, and then the Function, alone in a folder.
 */
async function checkVercel() {
  const output = join(fresh, '.vercel/output');
  const { routes } = JSON.parse(
    readFileSync(join(output, 'config.json'), 'utf8'),
  );
  const alone = join(temp, 'function');
  cpSync(join(output, 'functions/ssr.func'), alone, { recursive: true });
  const host = 'fresh.vercel.app';
  const settings = {
    VERCEL: '1',
    VERCEL_URL: 'fresh-a1b2.vercel.app',
    VERCEL_PROJECT_PRODUCTION_URL: host,
  };
  Object.assign(process.env, settings);
  const { default: handler } = await import(
    pathToFileURL(join(alone, 'server.mjs')).href
  );
  // Like a protected preview, which does not let the server call itself.
  const network = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url.url ?? url));
    return new Response('Log in to Vercel', { status: 401 });
  };
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    for (const { src, headers, handle } of routes) {
      if (handle) break;
      if (!new RegExp(src).test(pathname)) continue;
      for (const [name, value] of Object.entries(headers)) {
        res.setHeader(name, value);
      }
    }
    for (const path of [pathname, join(pathname, 'index.html')]) {
      const file = join(output, 'static', path);
      if (statSync(file, { throwIfNoEntry: false })?.isFile()) {
        res.setHeader('x-from', 'file');
        return res.end(readFileSync(file));
      }
    }
    return handler(req, res);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const get = (path, from = host) =>
    new Promise((resolve, reject) => {
      const headers = {
        host: from,
        'x-forwarded-host': from,
        'x-forwarded-proto': 'https',
        'x-forwarded-for': '203.0.113.7',
      };
      const { port } = server.address();
      const signal = AbortSignal.timeout(20_000);
      request(
        { host: '127.0.0.1', port, path, headers, signal },
        async (response) => {
          let text = '';
          for await (const chunk of response) text += chunk;
          resolve({
            status: response.statusCode,
            headers: response.headers,
            text,
          });
        },
      )
        .on('error', reject)
        .end();
    });
  try {
    const start = await get('/');
    assert.equal(start.status, 200);
    assert.equal(start.headers['x-from'], 'file');
    assert.equal(start.headers['x-frame-options'], 'SAMEORIGIN');
    for (const domain of [host, settings.VERCEL_URL]) {
      const page = await get('/server', domain);
      assert.equal(page.status, 200, page.text);
      assert.match(page.text, /\d\d:\d\d:\d\d UTC/, 'The page has no data.');
      assert.match(page.headers['vercel-cdn-cache-control'], /s-maxage/);
      assert.equal(page.headers['x-frame-options'], 'SAMEORIGIN');
    }
    assert.deepEqual(calls, [], 'The page used the network for its own API.');
    const health = await get('/api/health');
    assert.deepEqual(JSON.parse(health.text), { status: 'ok' });
    assert.equal((await get('/nope')).status, 404);
    assert.equal((await get('/server', 'evil.example')).status, 400);
  } finally {
    globalThis.fetch = network;
    for (const name of Object.keys(settings)) delete process.env[name];
    server.close();
    server.closeAllConnections();
  }
}

/** Starts the server of the app as in production, and calls it. */
async function checkServer() {
  const child = spawn(process.execPath, ['dist/fresh/server/server.mjs'], {
    cwd: fresh,
    env: { ...process.env, PORT: '0', NG_ALLOWED_HOSTS: undefined },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  try {
    const url = await new Promise((resolve, reject) => {
      let output = '';
      child.stdout.on('data', (chunk) => {
        output += chunk;
        const ready = /http:\/\/localhost:\d+/.exec(output);
        if (ready) resolve(ready[0]);
      });
      child.on('error', reject);
      child.on('close', (code) =>
        reject(new Error(`The server stopped with ${code}. ${output}`)),
      );
    });
    const get = (path) =>
      fetch(url + path, { signal: AbortSignal.timeout(20_000) });

    const start = await get('/');
    assert.equal(start.status, 200, 'The server refuses its own pages.');
    assert.equal(start.headers.get('x-content-type-options'), 'nosniff');
    const page = await get('/server');
    assert.equal(page.status, 200);
    assert.match(page.headers.get('cache-control'), /s-maxage/);
    const html = await page.text();
    assert.match(html, /\d\d:\d\d:\d\d UTC/, 'The page has no server data.');
    const [script] = /main-[A-Z0-9]{8}\.js/.exec(html);
    const file = await get(`/${script}`);
    assert.equal(file.status, 200);
    assert.match(file.headers.get('cache-control'), /immutable/);
    assert.deepEqual(await (await get('/api/health')).json(), { status: 'ok' });
    assert.equal((await get('/api/nope')).status, 404);
    assert.equal((await get('/nope')).status, 404);
  } finally {
    child.kill();
  }
}

/**
 * Writes the examples that the CLI prints: Angular UI and Mobile in the root
 * component, and each of the others in a lazy route, as the CLI recommends.
 * They prove that the examples compile with the published packages.
 */
function writePages(app, ids) {
  const folder = join(app, 'src/app');
  const pages = ids.filter((id) => id !== 'mobile');
  const load = (id) =>
    `import { ${EXAMPLES[id].symbols} } from '${PACKAGES[id].name}';`;
  for (const id of pages) {
    writeFileSync(
      join(folder, `${id}.ts`),
      `import { Component } from '@angular/core';
${load(id)}

@Component({
  imports: [${EXAMPLES[id].symbols}],
  template: \`${EXAMPLES[id].code}\`,
})
export default class Page {
  nodes = [];
  events = [];
  edges = [];
  text = 'Hello';
}
`,
    );
  }
  if (ids.length > 0) writeFileSync(join(folder, 'blocks.ts'), BLOCKS_PAGE);
  writeFileSync(
    join(folder, 'app.routes.ts'),
    `import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', children: [] },
${pages.map((id) => `  { path: '${id}', loadComponent: () => import('./${id}') },`).join('\n')}
${ids.length > 0 ? "  { path: 'blocks', loadChildren: () => import('./blocks') }," : ''}
];
`,
  );
  const mobile = ids.includes('mobile');
  writeFileSync(
    join(folder, 'app.ts'),
    `import { Component${mobile ? ', inject' : ''} } from '@angular/core';
import { RouterOutlet } from '@angular/router';
${load('ui')}
${mobile ? load('mobile') : ''}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ${EXAMPLES.ui.symbols}],
  template: \`${EXAMPLES.ui.code}<router-outlet />\`,
})
export class App {
  constructor() {
    ${mobile ? EXAMPLES.mobile.code : ''}
  }
}
`,
  );
}

/** Prints the output of the command when it ends, because some run together. */
function run(command, args, cwd) {
  // npm and npx are .cmd files on Windows, which only run through a shell.
  const shell = command !== process.execPath && process.platform === 'win32';
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      shell,
      timeout: 240_000,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, NG_CLI_ANALYTICS: 'false' },
    });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      console.log(output);
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(' ')} failed.`));
    });
  });
}
