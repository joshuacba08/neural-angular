# @neuralangular/angular-adapters

Deployment adapters for Neural Angular. The Vercel adapter targets Node.js 22
by default and accepts Node.js 24 or 26 through the build options.

Use Angular `22.2.1` or later. The peer range also accepts older 22.x releases,
which have published vulnerabilities in server rendering.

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

For Hono, or another server that takes a `Request` and returns a `Response`, use
`createNeuralVercelHandler`:

```ts
import { AngularAppEngine } from '@angular/ssr';
import {
  createNeuralVercelEngineOptions,
  createNeuralVercelHandler,
} from '@neuralangular/angular-adapters/vercel';
import { Hono } from 'hono';

// Your domains. The ones that Vercel gives to the app are added.
const angular = new AngularAppEngine(
  createNeuralVercelEngineOptions(['www.example.com']),
);
const app = new Hono();
app.use(async (c, next) => (await angular.handle(c.req.raw)) ?? next());

export default createNeuralVercelHandler((request) => app.fetch(request));
```

`npm create neural-angular@latest my-app -- --deploy vercel` creates an app with
this server and its `vercel.json`.

## Security headers

Vercel sends the prerendered pages without your server. `neural-vercel-build`
adds `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` and
`Cross-Origin-Opener-Policy` to them. The answers of your server keep the headers
that it sets. To change a header, or to remove it with an empty value:

```bash
neural-vercel-build --input dist/my-app --header "X-Frame-Options: DENY" --header "Cross-Origin-Opener-Policy:"
```

In a script, use `pageHeaders`, which is an object, or `false` for none.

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
Build Output API v3 build. It can also be the one that `vercel build` prepares. The handler path is relative to `server/` and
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

## Secret scan

Before it copies `browser/` into `.vercel/output/static`, `neural-vercel-build`
scans it and stops without writing output if it finds:

- the value of a secret variable, as text, base64, base64url, URL-encoded or
  JSON-escaped. Secret variables are names such as `*_API_KEY`, `*_SECRET`,
  `*_TOKEN`, `*_PASSWORD` and `DATABASE_URL`, plus any name passed to
  `--secret-env`. Values come from `.env` files in the working directory and
  `process.env`; values under 8 characters and `NEURAL_PUBLIC_*` names are
  ignored;
- a known credential format: OpenAI or Anthropic `sk-…`, AWS access key IDs,
  GitHub tokens, Stripe live keys, Slack tokens and PEM private keys;
- code from `@neuralangular/angular-ssr/server`;
- `.env` files, keys and certificates, `.git` or `.vercel` directories, and
  symbolic links.

The error names the file and the variable, never the value.

```bash
neural-vercel-build --input dist/my-app --secret-env OPENAI_ORG
neural-secret-scan dist/my-app/browser          # for other hosts
```

`--skip-secret-scan` publishes without scanning and prints a warning.
Node.js scripts can call `scanNeuralPublicOutput` or
`assertNoNeuralSecretLeaks` from `@neuralangular/angular-adapters/security`.
Because the result depends on environment variables, do not cache the build
step on its inputs alone.

## Verify an app with canary secrets

`neural-verify` proves, for your built app, that its secrets reach no browser
output, page, API response or log. It starts the server with fake values
(canaries) and never gives it your real ones:

```bash
neural-verify dist/my-app
```

```text
  ✔ leak.static         browser/ holds no secret or server-only code
  ✔ leak.html           14 page(s), bodies and headers
  ✘ leak.api            1 finding(s)
      POST /api/chat: OPENAI_API_KEY in the body
  ✔ leak.logs           server output holds no canary
  ✔ cache.private       3 page(s) declared private
  ✘ cache.reflection    1 finding(s)
      GET /pricing (with Cookie and Authorization): echoes the request's Cookie in a response sent Cache-Control "public, s-maxage=300"
  ✔ host.poisoning      5 page(s) with a foreign Host and X-Forwarded-Host
  ✔ api.origin          2 endpoint(s), foreign Origin and Sec-Fetch-Site
  ⚠ api.rate-limit      1 finding(s) (warning)
      POST /api/feedback: no RateLimit headers
```

| Check                                                              | Fails when                                                                                                                                       |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `leak.static`                                                      | `browser/` holds a canary or real secret value, a credential format, server-only code or a secret file                                           |
| `leak.html`, `leak.api`                                            | a page or API response body or header holds a canary                                                                                             |
| `leak.logs`                                                        | the server's stdout or stderr holds a canary                                                                                                     |
| `leak.stack`                                                       | a response holds a stack trace or a server file path                                                                                             |
| `config.startup`                                                   | the server answers without its required secrets                                                                                                  |
| `cache.private`                                                    | a route that Angular's manifest declares `private` or `no-store` is sent without them                                                            |
| `cache.cookie`                                                     | a publicly cacheable response sets a cookie                                                                                                      |
| `cache.reflection`                                                 | a publicly cacheable response echoes the request's `Cookie` or `Authorization`                                                                   |
| `host.poisoning`                                                   | a foreign `Host` or `X-Forwarded-Host` is answered below 400 and appears in the body or `Location`                                               |
| `api.origin`                                                       | a cross-site `Origin` or `Sec-Fetch-Site` on POST, PUT, PATCH or DELETE gets anything but 403                                                    |
| `api.cache`                                                        | an API response is not `private`, `no-store` or `no-cache`, unless the endpoint has `"cache": "public"`                                          |
| `api.body-limit`                                                   | a 2 MB body gets anything but 413                                                                                                                |
| `api.rate-limit` (warning)                                         | an unsafe endpoint sends no `RateLimit` headers                                                                                                  |
| `api.contract`                                                     | an operation of the [API catalog](#check-a-typed-api) answers with another status, an undeclared error or data that its schema refuses           |
| `api.access`                                                       | a protected operation of the catalog gets anything but 401 without credentials                                                                   |
| `api.coverage` (warning)                                           | an operation of the catalog was not checked, or only in part                                                                                     |
| `headers.nosniff`, `headers.powered-by`, `headers.hsts` (warnings) | `X-Content-Type-Options: nosniff` is missing, `X-Powered-By` is sent, or `Strict-Transport-Security` is missing (only with `"expectHsts": true`) |

Warnings fail the run only with `--strict`.

1. It starts the server once without secrets. `defineNeuralServerEnv` writes
   its schema (names and formats, never values) when `NEURAL_VERIFY_SCHEMA`
   is set, so the verifier learns which variables are secrets and checks that
   the server refuses to start without the required ones.
2. It creates a canary per secret that passes the app's own `minLength` and
   `pattern`, keeping prefixes such as `sk-`. Secret-looking names in
   `.env.example` that the schema does not declare get one too, with a
   warning.
3. It starts the server with the canaries on a free `PORT`, requests every
   route in Angular's manifest, the same-origin links it finds (up to
   `maxPages`, default 200) and a missing page. It requests each page again
   with a `Cookie` and `Authorization` canary, and the first five with a
   foreign `Host` and `X-Forwarded-Host`. Each configured API endpoint gets a
   valid request, a cross-site `Origin`, `Sec-Fetch-Site: cross-site`, a 2 MB
   body, invalid JSON, a wrong content type and a wrong method.
4. It searches `browser/`, every response body and header, and the server's
   stdout and stderr for each canary: raw, URL-encoded, JSON-escaped, base64
   and base64url at every alignment, and any 12 characters of it.

Angular's manifest does not list API endpoints or sample values for
parameters, so list them in `neural.verify.json`:

```json
{
  "project": "dist/my-app",
  "routes": ["/product/sample"],
  "api": [
    { "path": "/api/status" },
    { "path": "/api/catalog", "cache": "public" },
    { "path": "/api/chat", "method": "POST", "body": { "prompt": "hola" } }
  ],
  "secrets": {
    "canary": { "STRIPE_KEY": "sk_test_a_value_your_validation_accepts" },
    "skip": [{ "name": "REDIS_TOKEN", "reason": "needs a reachable Redis" }]
  },
  "ignore": [{ "check": "leak.stack", "reason": "why this is acceptable" }]
}
```

### Check a typed API

If the server uses `@neuralangular/angular-api`, point to the catalog that
`neural-api` writes and to the files with the contracts:

```json
{
  "api": [
    { "path": "/api/products/42" },
    { "path": "/api/account", "headers": { "cookie": "session=test-user" } },
    { "path": "/api/products", "method": "POST", "body": { "name": "Lamp" } },
    { "path": "/health" }
  ],
  "catalog": {
    "path": "src/server/api.catalog.json",
    "contracts": ["src/contracts/products.contract.ts"],
    "skip": [{ "id": "invoices.create", "reason": "calls a paid service" }]
  }
}
```

```text
API operations: 4 in the catalog, 3 checked, 0 partial, 1 omitted, 0 failed
  checked  products.get     GET /api/products/:id
  checked  products.create  POST /api/products
  checked  account.get      GET /api/account
  omitted  invoices.create  POST /api/invoices
           calls a paid service
```

`--json` has the same list in `operations`, with `id`, `method`, `path`,
`status` and `reason`.

What is requested:

- **Reads without parameters**, from the catalog alone.
- **Protected reads**, without credentials, to expect a 401. This needs no
  sample even if the path has parameters.
- **Everything else needs a sample in `api`.** A write is never sent because the
  catalog has it. A sample of a write does run it, so use test data and local
  services.

`api` and the catalog together:

- An entry belongs to the operation with its method and the most specific path
  that matches. Its path, body and headers are used as they are. A success must
  have the status and data of the contract. A declared error is accepted, but
  the operation also needs a success to count as checked.
- For those entries, the catalog says whether a response is public. Their
  `"cache"` is ignored.
- An entry that matches no operation is an external route, with the usual checks.
- `skip` wins over both: the operation is not requested, and the report keeps the
  reason. It does not warn.

The catalog has no schemas. Without `contracts`, an operation with data is at most
`partial`. Node imports those files, so they must not need the server or Angular.
Node 22.18 or later reads TypeScript files. The report names the fields that do not
match, never their values.

A missing or invalid catalog, another catalog version, or a contract that differs
from it stops the run with exit code 2. Without `catalog`, only the entries in `api`
are requested and the three checks are skipped. Use `--strict` to fail when an
operation is not covered.

`--build "<command>"` builds twice: once without secrets, so discovery runs
the current code, then with the canaries, so values inlined at build time are
found too. If the server dies during discovery, the report says so, with the
first error line, instead of treating the app as one without a schema. `--start "<command>"` replaces
`node server/server.mjs`; the server must listen on `$PORT`. Reports name
variables, never values. Exit codes: 0 passed, 1 a check failed, 2 the
verifier could not run. `runNeuralVerify` from
`@neuralangular/angular-adapters/verify` does the same in a test suite.

A pass proves these invariants for the requests made. It does not find
authorization bugs, routes rendered only in the browser, secrets that the app hashes or splits into pieces shorter
than 12 characters, or routes it does not reach; the report lists the routes
it checked. See `docs/architecture/neural-verify-design.md`.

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
Read them with `defineNeuralServerEnv` from `@neuralangular/angular-ssr/server`
so they are validated at startup and redacted when serialized.
