import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, sep } from 'node:path';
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
  const added = ['charts', 'flow', 'editor', 'mobile'];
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
      for (const part of [/\.nf-handle/, /\.n-ed-root/, /\.katex/]) {
        assert.match(styles, part);
      }
      for (const [id, element] of [
        ['charts', '<n-chart'],
        ['flow', '<n-flow'],
        ['editor', '<n-editor'],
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
 * its release npm does not have it, so the check uses the one that npm has. The
 * CLI itself must not be released in that state.
 */
async function checkVersions() {
  const waiting = [];
  await Promise.all(
    Object.keys(PACKAGES).map(async (id) => {
      const { name, version } = JSON.parse(
        readFileSync(join(root, 'packages', id, 'package.json'), 'utf8'),
      );
      const url = `https://registry.npmjs.org/${name}/${version}`;
      const { ok, status } = await fetch(url);
      if (ok) return;
      if (status !== 404) throw new Error(`npm returned ${status}: ${url}`);
      waiting.push(`${name}@${version}`);
    }),
  );
  if (waiting.length === 0) return;
  const message = `Not on npm yet: ${waiting.join(', ')}.`;
  if (process.env.GITHUB_REF_NAME?.startsWith('cli-v')) {
    throw new Error(`${message} Publish them before the CLI.`);
  }
  console.warn(`${message} The check uses the versions that npm has.`);
  process.env.NEURAL_ANY_VERSION = '1';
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
      ...['fresh', '--yes', '--tailwind', '--ssr', '--add', 'charts'],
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
  await run(process.execPath, [ng, 'build'], fresh);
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
