// "Builds" the fixture into dist/app with the layout of an Angular SSR build:
// browser/ for public files, server/server.mjs and the route manifest.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'dist', 'app');
const serverEntry = resolve(
  here,
  '../../packages/ssr/dist/fesm2022/neuralangular-angular-ssr-server.mjs',
);

const PUBLIC = 'public, max-age=60, s-maxage=300';

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'browser'), { recursive: true });
mkdirSync(join(out, 'server'), { recursive: true });

let main = 'console.log("fixture app");\n';
// Bug: browser code imports the server entry.
if (process.env.LEAK_BUNDLE === '1') {
  main += 'const marker = "neural:server-only-module";\n';
}
// Bug: a build-time define inlines the key.
if (process.env.LEAK_INLINE === '1') {
  main += `const apiKey = ${JSON.stringify(process.env.FIXTURE_API_KEY ?? '')};\n`;
}
writeFileSync(join(out, 'browser', 'main.js'), main);
writeFileSync(
  join(out, 'browser', 'index.html'),
  '<!doctype html><script src="main.js"></script>',
);

writeFileSync(
  join(out, 'server', 'server.mjs'),
  readFileSync(join(here, 'server.src.mjs'), 'utf8').replace(
    '__NEURAL_SERVER_ENTRY__',
    pathToFileURL(serverEntry).href,
  ),
);
writeFileSync(
  join(out, 'server', 'angular-app-manifest.mjs'),
  `export default ${JSON.stringify({
    routes: [
      { route: '/', renderMode: 0, headers: { 'Cache-Control': PUBLIC } },
      {
        route: '/account',
        renderMode: 0,
        headers: { 'Cache-Control': 'private, no-store' },
      },
      {
        route: '/product/:slug',
        renderMode: 0,
        headers: { 'Cache-Control': PUBLIC },
      },
      { route: '/**', renderMode: 0, headers: { 'Cache-Control': PUBLIC } },
    ],
  })};\n`,
);
