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

## Multiple domains and languages

Vercel sends the public domain in `Host` and the same value in
`X-Forwarded-Host`. In Vercel mode the Node handler checks that these headers
agree when both are sent, so the domain used for SSR matches the domain in
the CDN cache key. Configure Angular's Node engine and the Neural SSR runtime
with the same domains.

```ts
import { AngularNodeAppEngine } from '@angular/ssr/node';
import { defineNeuralRequestDomains } from '@neuralangular/angular-ssr';
import {
  createNeuralVercelNodeHandler,
  createNeuralVercelRuntimeOptions,
} from '@neuralangular/angular-adapters/vercel';

export const runtime = createNeuralVercelRuntimeOptions(process.env, {
  domains: defineNeuralRequestDomains([
    { hosts: ['tienda.example'], locales: ['es-AR', 'en'] },
    { hosts: ['shop.example'], locales: ['en-CA', 'fr-CA'] },
  ]),
});

// In the Node entry point. Pass runtime to provideNeuralServerRuntime in
// the Angular server configuration.
export default createNeuralVercelNodeHandler(
  new AngularNodeAppEngine({
    allowedHosts: runtime.allowedHosts,
    trustProxyHeaders: runtime.trustProxyHeaders
      ? runtime.trustProxyHeaders === true
        ? true
        : runtime.trustProxyHeaders.headers
      : false,
  }),
);
```

With a domain registry, the registered hosts are the default allowlist.
`NEURAL_ALLOWED_HOSTS` and the `allowedHosts` override provide an additional
restriction when supplied. Register any preview aliases you intend to serve.
The origin follows the requested domain unless you set a canonical origin
for that domain or explicitly configure a global canonical origin.

For a public SSR route that negotiates language, use `cache: 'public-swr'`
and `headers: { Vary: 'Accept-Language' }`. Vercel keys the CDN cache by
domain and uses the declared header to store language variants for the same
URL. [Vercel CDN cache](https://vercel.com/docs/caching/cdn-cache)

```mermaid
sequenceDiagram
    participant C as Client
    participant V as Vercel CDN
    participant N as Node adapter
    participant S as Neural SSR

    C->>V: GET with public Host and Accept-Language
    Note over V: Cache variants are scoped to the domain and URL<br/>and vary by Accept-Language on this route
    alt Fresh variant found
        V-->>C: Cached HTML for this domain and language
    else Cache miss
        V->>N: Forward Host, X-Forwarded-Host and Accept-Language
        alt Host headers disagree
            N-->>V: 400 with private, no-store
        else Host headers agree
            N->>S: Render with the effective host and request headers
            S-->>N: Localized HTML with Vary and public cache policy
            N-->>V: HTML with Vary and Vercel-CDN-Cache-Control
            Note over V: Store the eligible response for this variant
        end
        V-->>C: Function response
    end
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

The check also sends requests to the generated Node handler and models the
CDN lookup by URL and response `Vary`. It verifies two domains and two
languages on the same route, then checks that a second round reuses the
matching HTML. For a deployed instance, use `x-vercel-cache` to observe
actual CDN hits. See the [live cache test and cleanup runbook](../../docs/architecture/vercel-live-cache-check.md)
for the two-domain, two-language results and reproduction steps.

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
