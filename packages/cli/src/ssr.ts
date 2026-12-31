import type { Tree } from '@angular-devkit/schematics';
import type { UiStyle } from '../../schematics/src/index.ts';

export const SSR_PACKAGE = '@neuralangular/angular-ssr';
export const ADAPTERS_PACKAGE = '@neuralangular/angular-adapters';

/** Where the app with SSR goes. */
export const DEPLOY_TARGETS = {
  node: { label: 'Node.js server', hint: 'VPS, Docker, Railway, Render…' },
  vercel: { label: 'Vercel', hint: 'its CDN and Functions' },
};
export type DeployTarget = keyof typeof DEPLOY_TARGETS;

export function parseDeploy(name: string): DeployTarget {
  if (Object.hasOwn(DEPLOY_TARGETS, name)) return name as DeployTarget;
  throw new Error(
    `--deploy is ${Object.keys(DEPLOY_TARGETS).join(' or ')}, not "${name}".`,
  );
}

/** What the server needs, besides the packages of Angular. */
export function serverPackages(deploy: DeployTarget): Record<string, string> {
  return {
    [SSR_PACKAGE]: '',
    ...(deploy === 'vercel' ? { [ADAPTERS_PACKAGE]: '' } : {}),
    hono: '^5.0.0',
    '@hono/node-server': '^2.2.0',
  };
}

/** What the person must know before the app goes to production. */
export const SERVER_NOTES: Record<DeployTarget, string> = {
  node: `The server is in src/server.ts, and its API in src/server/api.ts.
In production, set NG_ALLOWED_HOSTS to your domain. Without it, the server only answers to localhost.`,
  vercel: `The server is in src/server.ts, and its API in src/server/api.ts.
To deploy it, import the repository in Vercel. vercel.json already has the settings.`,
};

/**
 * Replaces the Express server of Angular. It has the security headers, the
 * hosts and the cache rules that Angular leaves to the person, and a page that
 * shows data of the API.
 */
export function setupServer(
  tree: Tree,
  name: string,
  style: UiStyle,
  deploy: DeployTarget,
): void {
  replace(tree, '/package.json', (text) => {
    const manifest = JSON.parse(text);
    delete manifest.dependencies['express'];
    delete manifest.devDependencies['@types/express'];
    return `${JSON.stringify(manifest, null, 2)}\n`;
  });
  replace(tree, '/src/app/app.config.ts', (text) =>
    text
      .replace(
        /import \{ provideClientHydration[^}]*\} from '@angular\/platform-browser';/,
        `import { provideNeuralHydration } from '${SSR_PACKAGE}';`,
      )
      .replace(
        /[ \t]*provideClientHydration\((?:withEventReplay\(\))?\)/,
        `
    // The browser reuses the data that the server got, except private data.
    provideNeuralHydration({ eventReplay: true, transferCache: {} })`,
      ),
  );
  replace(tree, '/src/app/app.config.server.ts', (text) =>
    text
      .replace(
        'import { provideServerRendering',
        `import { provideNeuralLocalApi } from '${SSR_PACKAGE}';\nimport { provideServerRendering`,
      )
      .replace(
        /^( *)(provideServerRendering\(withRoutes\(serverRoutes\)\)),?$/m,
        `$1$2,
$1// The pages read /api inside the server, without the network.
$1provideNeuralLocalApi(),`,
      ),
  );
  replace(
    tree,
    '/README.md',
    (text) => `${text.trimEnd()}\n\n${readme(name, deploy)}`,
  );
  if (deploy === 'vercel') setupVercel(tree, name);
  for (const [path, content] of Object.entries(files(style, deploy))) {
    if (tree.exists(path)) tree.overwrite(path, content);
    else tree.create(path, content);
  }
}

function setupVercel(tree: Tree, name: string): void {
  let manager = 'npm';
  replace(tree, '/package.json', (text) => {
    const manifest = JSON.parse(text);
    manager = manifest.packageManager?.split('@')[0] ?? manager;
    manifest.scripts['build:vercel'] =
      `ng build && neural-vercel-build --input dist/${name} --runtime nodejs24.x`;
    return `${JSON.stringify(manifest, null, 2)}\n`;
  });
  replace(
    tree,
    '/.gitignore',
    (text) => `${text.trimEnd()}\n\n# Vercel\n/.vercel\n`,
  );
  const config = {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    // The build makes the output of Vercel, so Vercel must not guess it.
    framework: null,
    buildCommand: `${manager} run build:vercel`,
  };
  tree.create('/vercel.json', `${JSON.stringify(config, null, 2)}\n`);
}

/** Fails if Angular changes its files, so that no app has half of the setup. */
function replace(
  tree: Tree,
  path: string,
  change: (text: string) => string,
): void {
  // Some templates of Angular have the line endings of Windows.
  const before = tree.readText(path).replaceAll('\r\n', '\n');
  const after = change(before);
  if (after === before || after.includes('provideClientHydration')) {
    throw new Error(`The CLI could not set up the server in ${path}.`);
  }
  tree.overwrite(path, after);
}

const readme = (name: string, deploy: DeployTarget) => `## Server

\`src/server.ts\` renders the pages, and \`src/server/api.ts\` has the API. Build the app and start its server:

\`\`\`bash
ng build
node dist/${name}/server/server.mjs
\`\`\`

| Variable           | Use                                                                           |
| ------------------ | ----------------------------------------------------------------------------- |
| \`NG_ALLOWED_HOSTS\` | Domains of the app, with commas between them. Default: \`localhost,127.0.0.1\` |
| \`PORT\`             | Default: \`4000\`                                                               |

The server answers 400 to other domains. Set \`NG_ALLOWED_HOSTS\` in production, for example to \`example.com,www.example.com\`.

\`src/app/app.routes.server.ts\` says when each page is made, and who can keep a copy of it. \`GET /api/health\` tells your host that the server works.
${deploy === 'vercel' ? VERCEL_README : ''}`;

const VERCEL_README = `
## Vercel

Import the repository in Vercel. \`vercel.json\` already has the settings: the pages of the build go to the CDN, and the server is a Function.

- **Domains:** the server answers to the domains that Vercel gives to the app. If you add several domains, write them in \`NG_ALLOWED_HOSTS\` in the settings of the project. If every page answers 400, turn on the access to the system environment variables there.
- **Data:** there can be several copies of the server, and they stop at any moment. Keep sessions, counters and files in a database or a store, not in memory or on the disk.
- **Headers:** the pages of the build do not go through \`src/server.ts\`. To change their security headers, add for example \`--header "X-Frame-Options: DENY"\` to \`build:vercel\` in \`package.json\`.
`;

function files(style: UiStyle, deploy: DeployTarget): Record<string, string> {
  const vercel = deploy === 'vercel';
  return {
    '/src/server.ts': `import { AngularAppEngine, createRequestHandler } from '@angular/ssr';
import { isMainModule } from '@angular/ssr/node';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
${
  vercel
    ? `import {
  createNeuralVercelEngineOptions,
  createNeuralVercelHandler,
} from '${ADAPTERS_PACKAGE}/vercel';
`
    : ''
}import type { NeuralLocalApiContext } from '${SSR_PACKAGE}';
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { api } from './server/api';
import { env } from './server/env';

const browserFolder = join(import.meta.dirname, '../browser');
${
  vercel
    ? `// Also allows the domains that Vercel gives to the app.
const angular = new AngularAppEngine(
  createNeuralVercelEngineOptions(env.NG_ALLOWED_HOSTS.split(',')),
);`
    : `const angular = new AngularAppEngine({
  allowedHosts: env.NG_ALLOWED_HOSTS.split(',').map((host) => host.trim()),
});`
}
const app = new Hono();
/** Lets the pages read the API inside the server, without the network. */
const context: NeuralLocalApiContext = {
  neuralLocalApi: (request) => app.fetch(request),
};

app.use(
  secureHeaders({
    // Lets people sign in with a window of another site, such as Google.
    crossOriginOpenerPolicy: 'same-origin-allow-popups',
    referrerPolicy: 'strict-origin-when-cross-origin',
    // The default value also changes your other subdomains.
    strictTransportSecurity: 'max-age=15552000',
  }),
);

app.route('/api', api);

// The files of the build have an extension, and the pages do not. With
// ng serve, this folder does not exist, and Angular serves the files.
if (existsSync(browserFolder)) {
  app.get(
    '/:file{.+\\\\.\\\\w+}',
    serveStatic({
      root: browserFolder,
      onFound: (path, c) =>
        c.header(
          'Cache-Control',
          // The name of these files changes when their content changes.
          /(-[A-Z0-9]{8}|\\bchunk-[\\w-]{8})\\.\\w+$/.test(path)
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=3600',
        ),
    }),
  );
}

app.use(async (c, next) => (await angular.handle(c.req.raw, context)) ?? next());

// PM2 starts the server from a file of its own, and sets pm_id.
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  serve({ fetch: app.fetch, port: env.PORT }, ({ port }) =>
    console.log(\`Server ready at http://localhost:\${port}\`),
  );
}

/** Used by ng serve, by the build, and by hosts that take a request handler. */
export const reqHandler = createRequestHandler((request) => app.fetch(request));
${
  vercel
    ? `
/** Used by Vercel. */
export default createNeuralVercelHandler((request) => app.fetch(request));
`
    : ''
}`,
    '/src/server/env.ts': `import { defineNeuralServerEnv, neuralEnv } from '${SSR_PACKAGE}/server';

/**
 * The variables of the server. If one is missing or wrong, the server does not
 * start, and says which one. Do not import this file from src/app.
 */
export const env = defineNeuralServerEnv({
  PORT: neuralEnv.integer({ default: 4000, min: 0, max: 65535 }),
  /** Domains of the app, with commas between them. */
  NG_ALLOWED_HOSTS: neuralEnv.string({ default: 'localhost,127.0.0.1' }),
  // A secret never appears in the logs. To read it, use env.API_KEY.reveal().
  // API_KEY: neuralEnv.secret(),
});
`,
    '/src/server/api.ts': `import { defineNeuralApiRoute } from '${SSR_PACKAGE}/server';
import { Hono } from 'hono';
import type { ServerTime } from '../app/server-demo/server-demo';

const health = defineNeuralApiRoute({
  name: 'health',
  methods: ['GET', 'HEAD'],
  handler: () => ({ status: 'ok' }),
});

const time = defineNeuralApiRoute({
  name: 'time',
  methods: ['GET'],
  handler: () =>
    Response.json({ time: new Date().toISOString() } satisfies ServerTime, {
      // Without this, the answer is private, and the browser asks for it again
      // when it receives the page. Never use it with the data of a person.
      headers: { 'Cache-Control': 'public, max-age=0, must-revalidate' },
    }),
});

/** Everything under /api. */
export const api = new Hono()
  .all('/health', (c) => health.fetch(c.req.raw))
  .all('/time', (c) => time.fetch(c.req.raw))
  .all('*', (c) => c.json({ error: { code: 'not_found', message: 'Not found.' } }, 404));
`,
    '/src/app/app.routes.server.ts': `import { defineNeuralServerRoutes, neuralRoute } from '${SSR_PACKAGE}';

/** When each page is made, and who can keep a copy of it. */
export const serverRoutes = defineNeuralServerRoutes([
  // Once, in the build.
  neuralRoute.prerender(''),
  // On each request. A CDN can keep it, because it is the same for everyone.
  neuralRoute.server('server', { cache: 'public-swr' }),
  // The other pages. Nobody keeps a copy, so they can have private data.
  neuralRoute.server('**', { cache: 'private-no-store' }),
]);
`,
    '/src/app/server-demo/server-demo.ts': `import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component } from '@angular/core';
import { NAlert, NButton, NCard } from '@neuralangular/angular-ui';

export interface ServerTime {
  time: string;
}

/**
 * A page that the server renders with data of its API. To start your own, copy
 * it. If you do not need it, delete this folder, its routes and /api/time.
 */
@Component({
  imports: [DatePipe, NAlert, NButton, NCard],
  selector: 'app-server-demo',
  styleUrl: './server-demo.${style}',
  templateUrl: './server-demo.html',
})
export class ServerDemo {
  protected readonly server = httpResource<ServerTime>(() => '/api/time');
}
`,
    '/src/app/server-demo/server-demo.html': `<main>
  <a href="/">Back to the start</a>
  <h1>Rendered on the server</h1>
  <p>
    The server got this time from <code>/api/time</code> before it sent the page, so the browser did
    not ask for it. The button asks from the browser.
  </p>
  <n-card>
    @if (server.hasValue()) {
      <p class="time" role="status">{{ server.value().time | date: 'HH:mm:ss' : 'UTC' }} UTC</p>
    } @else if (server.error()) {
      <n-alert variant="danger" title="The server did not answer" />
    } @else {
      <p role="status">Loading…</p>
    }
    <n-button variant="outline" [loading]="server.isLoading()" (click)="server.reload()">
      Ask again
    </n-button>
  </n-card>
  <p>
    The API is in <code>src/server/api.ts</code>, and the rules of the pages in
    <code>src/app/app.routes.server.ts</code>.
  </p>
</main>
`,
    [`/src/app/server-demo/server-demo.${style}`]: `main {
  color: var(--n-text-1);
  display: grid;
  gap: 1.5rem;
  margin-inline: auto;
  max-width: 40rem;
  padding: clamp(2rem, 8vh, 5rem) 1.25rem;
}

a {
  color: var(--n-text-2);
  justify-self: start;
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

h1,
p {
  margin: 0;
}

h1 {
  font-size: clamp(2rem, 5vw, 3rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

p {
  color: var(--n-text-2);
  line-height: 1.65;
}

code {
  color: var(--n-text-1);
  font-family: var(--n-font-mono);
  font-size: 0.875em;
}

.time {
  color: var(--n-text-1);
  font-size: 2rem;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  margin-block-end: 1rem;
}
`,
    '/src/app/server-demo/server-demo.spec.ts': `import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ServerDemo } from './server-demo';

describe('ServerDemo', () => {
  it('should show the time of the server', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(ServerDemo);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/time')
      .flush({ time: '2026-01-01T10:20:30.000Z' });
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('10:20:30 UTC');
  });
});
`,
  };
}
