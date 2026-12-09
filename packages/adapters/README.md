# @neuralangular/angular-adapters

Deployment adapters for Neural Angular. The Vercel adapter targets Node.js 22
by default and accepts Node.js 24 or 26 through the build options.

The package converts an Angular application build containing `browser/` and
`server/` into the Vercel Build Output API v3 layout:

```bash
pnpm nx build angular-ssr
neural-vercel-build --input dist/examples/angular-ssr
vercel deploy --prebuilt
```

In the Angular server entry, create a Vercel-compatible Node handler:

```ts
import { AngularNodeAppEngine } from '@angular/ssr/node';
import { createNeuralVercelNodeHandler } from '@neuralangular/angular-adapters/vercel';

const angularApp = new AngularNodeAppEngine();
export default createNeuralVercelNodeHandler(angularApp);
```

## Cache behavior

For eligible GET and HEAD requests, the handler mirrors a public policy with
one numeric `s-maxage` into `Vercel-CDN-Cache-Control`. Explicit CDN headers
take precedence. The adapter skips automatic promotion for requests with
`Authorization`, responses setting cookies, private or revalidation-only
policies, and responses varying on `Cookie`, `Authorization`, or `*`.
Use `private-no-store` for personalized pages. The original `Cache-Control`
still applies to browsers and other intermediaries.

The generated routing rules apply a one-year immutable lifetime to scripts,
styles and fonts with Angular-style hash suffixes. Stable names such as
`ngsw-worker.js` use the platform defaults.

## Build output

Use a dedicated output directory, either empty or containing a previous
Build Output API v3 build. The handler path is relative to `server/` and
defaults to `server.mjs`. The CLI prepares the new output in a sibling
directory, then swaps it into place. A failed copy leaves the previous build
available. Run `pnpm vercel:check` in this workspace to verify the example
application's generated output.

This command targets Node.js 24 and returns artifact paths to a CI job.

```bash
neural-vercel-build --input dist/my-app --runtime nodejs24.x --regions iad1,hnd1 --max-duration max --json
```

`--max-duration` accepts seconds or `max` for the plan's maximum duration.
`--json` prints one object with the absolute `inputPath`, `outputPath`,
`staticPath` and `functionPath`. Build errors go to stderr and exit with a
nonzero status. Use `--help` to list the options.

Node.js build scripts can import the filesystem generator directly.

```ts
import { buildNeuralVercelOutput } from '@neuralangular/angular-adapters/vercel/build';

const result = buildNeuralVercelOutput({
  inputPath: 'dist/my-app',
  runtime: 'nodejs24.x',
  regions: ['iad1', 'hnd1'],
});
console.log(result.functionPath);
```

This entry point uses only Node.js modules. The runtime setting goes into the
SSR function's `.vc-config.json`. Use the same Node major for the Angular
build and the deployed function when the application bundles native dependencies.

## Environment variables

Secrets are read at Function runtime through `process.env`. The adapter never
copies environment values into `.vercel/output`.

```bash
vercel env add API_SECRET production --sensitive
vercel env pull
vercel env run -e preview -- pnpm nx serve angular-ssr
```

Only access secret variables from server-only entry points, providers, API
handlers, or services. Do not import them into browser application code.
