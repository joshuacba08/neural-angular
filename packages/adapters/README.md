# @neuralangular/angular-adapters

Provider-specific deployment adapters for Neural Angular. Version `0.1.0`
ships the Node.js 22 Vercel adapter at
`@neuralangular/angular-adapters/vercel`.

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
