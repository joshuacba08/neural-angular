# Design: `neural-verify`

Status: milestones 1 and 2 implemented: all 20 checks, the crawl,
`neural.verify.json`, the CLI, the library and the fixture. Milestone 3, a
"Verify your app" guide, is proposed.

## Problem

[security-model.md](./security-model.md) promises that server secrets never
reach the browser, that private responses are never cached publicly, and that
API routes reject cross-site requests. Today those promises are proven only for
our example app, by `security-canary.spec.ts`. An app built on Neural gets the
same building blocks, but nothing proves that the app's own code uses them
correctly: one `res.json(env)` or one public cache rule on a page that reads a
cookie undoes them.

`neural-verify` runs the built app with fake secrets and checks, from the
outside, everything a browser or a CDN could receive. It turns the security
model from documentation into a command any app can run in CI:

```bash
npx neural-verify
```

```text
neural-verify: dist/my-app (14 routes, 3 API endpoints, 2 secrets)

  ✔ leak.static        browser/ holds no secret or server-only code
  ✔ leak.html          14 pages, HTML and headers
  ✘ leak.api           POST /api/chat returned OPENAI_API_KEY in its body
                       (invalid JSON request, error path)
  ✔ leak.logs          server output is redacted
  ✔ cache.private      /account, /orders are private, no-store
  ✘ cache.reflection   /pricing is publicly cacheable but echoes the Cookie header
  ✔ api.origin         3 endpoints reject cross-site POST
  ⚠ headers.hsts       no Strict-Transport-Security (warning)

2 failed, 1 warning. Report: verify-report.json
```

## Goals

- Prove the invariants of the security model for any Neural app, not only ours.
- Need no real credentials: the app runs with canary values, so a run cannot
  spend money or leak a key, and provider calls fail, which also exercises
  error paths.
- Work with zero configuration for the common case, and fail with a precise
  message (check, route, variable name, never a value) otherwise.
- Verify the verifier: every check has a fixture app that breaks it, and the
  run must fail with that check's ID.

## Non-goals

- It is not a penetration test or a vulnerability scanner. It finds the leaks
  and misconfigurations the security model names, nothing else.
- It does not check authorization ("can user A read user B's order?"). Neural
  has no authentication layer to reason about.
- It cannot see routes it does not reach. The report lists every route it
  checked, so gaps are visible.

## How it works

```text
           ┌─────────────── neural-verify ───────────────┐
 build ──▶ │ 1 discover  ─▶ 2 canaries ─▶ 3 start server │
           │                                    │        │
           │ 6 report ◀─ 5 search ◀─ 4 probe ◀──┘        │
           └─────────────────────────────────────────────┘
```

### 1. Discover secrets

The source of truth is the app's own `defineNeuralServerEnv` schema. The
verifier starts the server once with `NEURAL_VERIFY_SCHEMA=<temp file>` and
with every secret-like variable removed. `defineNeuralServerEnv` writes its
schema to that file before validating: variable names, kind, `secret`,
`required`, `minLength` and the `pattern` source. It writes no values. The
server then fails to start on the missing secrets, which is expected.

Variables read with `process.env` directly are not in the schema. The verifier
adds names from `.env.example`, `.env*` files and `--secret-env` that match the
existing secret heuristics (`*_API_KEY`, `*_SECRET`, `*_TOKEN` and so on), and
warns for each one: "OPENAI_API_KEY looks secret but is not declared with
`defineNeuralServerEnv`; declaring it enables redaction and startup checks."

The only library change is this opt-in schema write. It never writes values,
so setting the variable in production by mistake exposes nothing.

### 2. Generate canaries

Each secret gets a unique canary that must pass the app's own validation:

- It keeps a known credential prefix when the real value or the pattern has
  one (`sk-`, `sk-ant-`, `whsec_`, `rk_live_` becomes `rk_test_`) and is
  padded to `minLength`.
- Its body is `nvc` plus 32 random base62 characters, so it is unique per run
  and never matches by chance.
- The verifier tests each candidate against the reported `pattern` before
  starting the server. If no candidate passes, it stops with
  `pass --canary STRIPE_KEY=<value that passes your pattern>`.

Real values are never passed to the server under test: the child process gets
`process.env` with every discovered secret replaced by its canary.

### 3. Start the server

- Default command: `node dist/<app>/server/server.mjs`, found from
  `angular.json` or `project.json`; `--start "<command>"` overrides it.
- A free port is passed as `PORT`, plus `NODE_ENV=production`.
- The verifier waits until the server answers any HTTP request, 30 s at most.
- Stdout and stderr are captured for the log check.
- The process is stopped at the end, also on failure or Ctrl+C.

### 4. Probe

Routes come from three sources, merged:

- **The Angular manifest** (`server/angular-app-manifest.mjs`): every route,
  its render mode and its `Cache-Control`, which is what `neuralRoute` set.
- **A crawl**: same-origin links in the rendered HTML, up to 200 pages.
- **Configuration**: sample paths for parameterized routes
  (`/product/:slug` → `/product/vision-kit`) and API endpoints, which Angular
  does not know about.

Each page is requested as a normal visitor, then again with hostile inputs:
a `Cookie` and `Authorization` header carrying their own canaries, a foreign
`Host`, and a foreign `X-Forwarded-Host`.

Each API endpoint gets its configured valid request, then requests built to
reach error paths: invalid JSON, an oversized body, a wrong content type, a
wrong method, a cross-site `Origin` and `Sec-Fetch-Site: cross-site`.

### 5. Search

Every response body and header, the static browser output and the captured
logs are searched for each canary as:

- the raw value, URL-encoded, JSON-escaped, base64 and base64url, including
  base64 at all three byte alignments so a canary inside a larger encoded
  blob is found;
- any 12-character window of its random body, so a truncated or partly
  masked value (`sk-nvc8Fq2…`) still counts as a leak.

### 6. Report

- A human summary, `--json`, and `--report <file>` for CI artifacts.
- Each finding has a check ID, a threat ID from the security model, the route
  or file, the request that triggered it, and the variable name. Reports never
  contain canary values; they are replaced by `[canary:OPENAI_API_KEY]`.
- Exit codes: `0` passed, `1` a check failed, `2` the verifier could not run
  (build missing, server did not start, no valid canary).

## Checks

Errors fail the run. Warnings are printed and fail only with `--strict`.

| ID                   | Threat     | Severity | Fails when                                                                                                                    |
| -------------------- | ---------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `leak.static`        | T1, T2, T7 | error    | `browser/` contains a canary, a credential pattern, the server-only marker or a secret file (reuses `scanNeuralPublicOutput`) |
| `leak.html`          | T3, T4     | error    | Any page body, including `ng-state`, or header contains a canary                                                              |
| `leak.api`           | T5         | error    | Any API response, on success or error paths, contains a canary                                                                |
| `leak.logs`          | T6         | error    | Server stdout or stderr contains a canary                                                                                     |
| `leak.stack`         | T6         | error    | A response body contains a stack trace or an absolute path of the build machine                                               |
| `config.startup`     | T8         | error    | The server starts without a required secret instead of failing                                                                |
| `cache.private`      | T12        | error    | A route declared `private-no-store` responds without `private` and `no-store`, or with a public `Vercel-CDN-Cache-Control`    |
| `cache.cookie`       | T12        | error    | A publicly cacheable response sets a cookie                                                                                   |
| `cache.reflection`   | T12        | error    | A publicly cacheable response contains the request's cookie or authorization canary                                           |
| `host.poisoning`     | T14        | error    | A foreign `Host` or `X-Forwarded-Host` is accepted and appears in the body or `Location`                                      |
| `api.origin`         | T9         | error    | A cross-site `POST`, `PUT`, `PATCH` or `DELETE` is not rejected with 403                                                      |
| `api.cache`          | T12        | error    | An API response is cacheable without an explicit opt-in                                                                       |
| `api.body-limit`     | T11        | error    | An oversized body is accepted                                                                                                 |
| `api.rate-limit`     | T10        | warning  | A mutating endpoint sends no `RateLimit-*` headers                                                                            |
| `api.contract`       | —          | error    | An operation of the API catalog answers with another status, an undeclared error or data that its schema refuses              |
| `api.access`         | —          | error    | A protected operation of the API catalog gets anything but 401 without credentials                                            |
| `api.coverage`       | —          | warning  | An operation of the API catalog was not checked, or only in part                                                              |
| `headers.nosniff`    | —          | warning  | `X-Content-Type-Options: nosniff` is missing                                                                                  |
| `headers.hsts`       | —          | warning  | `Strict-Transport-Security` is missing (only when the canonical origin is https)                                              |
| `headers.powered-by` | —          | warning  | `X-Powered-By` is sent                                                                                                        |

`config.startup` reuses the discovery run: if the server starts listening
while a required secret is missing, the check fails.

## Configuration

Optional. `neural.verify.json` at the project root:

```json
{
  "project": "dist/my-app",
  "routes": ["/product/vision-kit", "/blog/hello-world"],
  "maxPages": 200,
  "expectHsts": false,
  "api": [
    { "path": "/api/ai/status" },
    { "path": "/api/public-profile", "cache": "public" },
    { "path": "/api/ai/chat", "method": "POST", "body": { "prompt": "hola" } }
  ],
  "secrets": {
    "extra": ["LEGACY_TOKEN"],
    "canary": { "STRIPE_KEY": "sk_test_nvc_placeholder_0000000000" }
  },
  "ignore": [
    {
      "check": "headers.hsts",
      "reason": "TLS ends at our load balancer, which adds HSTS"
    }
  ]
}
```

Every `ignore` needs a `reason`, and the report prints both, so a skipped check
is a visible, reviewed decision. `"cache": "public"` marks an API endpoint
whose responses CDNs may share; `api.cache` fails for any other endpoint that
does not send `private`, `no-store` or `no-cache`. `expectHsts` turns on
`headers.hsts`, which is skipped by default because the server runs over http
during verification and hosts such as Vercel add the header.

With `catalog`, the verifier also reads the `api.catalog.json` of
`@neuralangular/angular-api`. It never sends a write that has no sample, and it
reports each operation as checked, partial, omitted or failed. The schemas come
from the contract modules that the configuration names, through Standard Schema,
so this package does not depend on the API package. Precedence and an example are
in the [package README](../../packages/adapters/README.md#check-a-typed-api).

## Interfaces

- **CLI**: `neural-verify [project] [--config] [--start] [--secret-env]
[--canary NAME=value] [--json] [--report file] [--strict]`.
- **Library**: `runNeuralVerify(options): Promise<NeuralVerifyResult>`, for
  use inside Playwright or Vitest suites.
- **Nx**: a `verify` target that depends on `build`, so
  `nx run my-app:verify` builds first.

It lives in `@neuralangular/angular-adapters`, next to `neural-secret-scan`,
whose scanner it reuses. It needs no new dependencies: `fetch`,
`child_process` and the existing scanner are enough. If it grows a browser
mode (below), it can move to its own package so the Playwright dependency
stays optional.

## Proving the verifier

A check that never fails proves nothing. The repository has a fixture app,
`fixtures/neural-verify-app`, with one switch per planted bug. It is a small
Node server laid out like an Angular SSR build (`browser/`, `server/server.mjs`
and the route manifest) and uses the real `@neuralangular/angular-ssr/server`
entry, so each run takes about a second. The Angular example covers the real
framework: `angular-ssr:verify` runs in CI.

| Switch                 | Planted bug                                                                       | Fails              | Warns                |
| ---------------------- | --------------------------------------------------------------------------------- | ------------------ | -------------------- |
| `LEAK_BUNDLE`          | browser code contains the server-only marker                                      | `leak.static`      |                      |
| `LEAK_INLINE`          | the build inlines the key                                                         | `leak.static`      |                      |
| `LEAK_TEMPLATE`        | a page renders the key                                                            | `leak.html`        |                      |
| `LEAK_TRANSFER`        | SSR state holds the key, base64-encoded at an unaligned offset                    | `leak.html`        |                      |
| `LEAK_HEADER`          | a debug header carries the key                                                    | `leak.html`        |                      |
| `LEAK_ERROR`           | an API error forwards the provider's message, which quotes the key                | `leak.api`         |                      |
| `LEAK_LOG`             | the server logs the key                                                           | `leak.logs`        |                      |
| `LEAK_PARTIAL`         | a response holds the first 16 characters of the key                               | `leak.api`         |                      |
| `LEAK_UNDECLARED`      | a response holds a variable read from `process.env`, found through `.env.example` | `leak.api`         |                      |
| `LEAK_STACK`           | a response holds a stack trace                                                    | `leak.stack`       |                      |
| `START_WITHOUT_KEY`    | the server catches the env error and starts anyway                                | `config.startup`   |                      |
| `ACCOUNT_PUBLIC`       | the page declared `private, no-store` is sent public                              | `cache.private`    |                      |
| `COOKIE_ON_PUBLIC`     | a public page sets a cookie                                                       | `cache.cookie`     |                      |
| `REFLECT_COOKIE`       | a public page prints the visitor's cookie                                         | `cache.reflection` |                      |
| `TRUST_HOST`           | no Host validation; the canonical link uses `Host`                                | `host.poisoning`   |                      |
| `TRUST_FORWARDED_HOST` | the canonical link uses `X-Forwarded-Host` from any client                        | `host.poisoning`   |                      |
| `NO_ORIGIN`            | a hand-written POST handler without an origin check                               | `api.origin`       | `api.rate-limit`     |
| `PUBLIC_API`           | an API response is sent `public`                                                  | `api.cache`        |                      |
| `NO_BODY_LIMIT`        | the body limit is 10 MB                                                           | `api.body-limit`   |                      |
| `POWERED_BY`           | `X-Powered-By` on every response                                                  |                    | `headers.powered-by` |
| `NO_NOSNIFF`           | no `X-Content-Type-Options`                                                       |                    | `headers.nosniff`    |

A second fixture, `fixtures/neural-verify-catalog`, has an API catalog, its
contracts and its own switches, for `api.contract`, `api.access` and
`api.coverage`. Its server prints every write that it runs, to prove that
discovery runs none.

The first fixture also declares `FIXTURE_AUTH_MODE`, a non-secret variable whose
name looks secret. It must reach the server, or the fixture fails to start:
the schema overrides the name heuristic.

The test runs the verifier once per switch and asserts that exactly the
expected checks fail and warn, and once with no switch and asserts that it passes. It
also asserts that reports hold neither canary nor real values. The example app
runs `neural-verify` in CI next to `security-canary.spec.ts`, which can now
shrink to what needs a real browser: hydration, DOM and storage.

## Milestones

1. **Core** (done). Schema write in `defineNeuralServerEnv`, canary generator,
   server runner, the `leak.*` and `config.startup` checks, CLI, report, the
   leaky fixture for those checks, and a CI job for the example.
2. **Cache, host and API** (done). The `cache.*`, `host.*`, `api.*` and `headers.*`
   checks, the crawl and `neural.verify.json`, with their fixture switches.
3. **Docs.** A "Verify your app" guide, and the security model's invariants
   table points at `neural-verify` checks.

Later, each with its own design:

- A browser mode with Playwright that also covers client-rendered routes and
  their API calls.
- Running the Vercel Build Output (`.vercel/output/functions`) instead of the
  Node server, to verify exactly what is deployed.
- A `--url` mode that checks a deployed preview with the canary values set in
  its environment.

## Limits to state in the docs

- A secret that the app hashes, encrypts or splits into pieces shorter than
  12 characters before leaking it is not detected.
- Only the routes and requests the verifier reaches are checked; the report
  lists them.
- Client-rendered routes are checked through their API endpoints, not their
  rendered output, until the browser mode exists.
- Passing means the named invariants held for the requests made, not that the
  app is secure.
