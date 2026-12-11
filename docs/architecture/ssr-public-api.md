# SSR Public API

## Main Entry Point

```ts
import {
  defineNeuralServerRoutes,
  neuralRoute,
  provideNeuralHydration,
  provideNeuralServerRuntime,
} from '@neuralangular/angular-ssr';
```

### Routes

`defineNeuralServerRoutes` accepts Angular `ServerRoute` objects and returns `ServerRoute[]`. `neuralRoute.client`, `neuralRoute.server` and `neuralRoute.prerender` produce official Angular-compatible routes.

Routes can attach:

- `cache`: Neural cache preset or policy object.
- `headers`: explicit response headers.
- `status`: server/client routes only.
- `getPrerenderParams`: Angular prerender params callback.

### Providers

The canonical integration uses Angular's official provider directly and feeds it Neural routes:

```ts
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { provideNeuralServerRuntime } from '@neuralangular/angular-ssr';
import { serverRoutes } from './app.routes.server';

export const serverConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    provideNeuralServerRuntime({
      allowedHosts: ['example.com'],
      trustProxyHeaders: false,
      canonicalOrigin: 'https://example.com',
    }),
  ],
};
```

This keeps the public route DSL on official `ServerRoute[]` while avoiding a build-time discovery edge case with wrapped `withRoutes()` providers. `provideNeuralServerRendering()` is deprecated and retained only for `0.0.1` compatibility.

`provideNeuralHydration` composes `provideClientHydration`, optional event replay, optional transfer cache configuration and optional incremental hydration disablement.

Phase 2 hardens Transfer Cache defaults:

- Auth-bearing requests are excluded unless `includeAuthenticatedRequests` is explicitly enabled.
- Unsafe methods are excluded unless POST caching is explicitly enabled.
- Header serialization is allowlisted to `Cache-Control`, `ETag` and `Last-Modified`.
- Sensitive headers are denylisted and cannot be transferred.
- Angular 22 incremental hydration remains enabled by default; `incremental: false` maps to `withNoIncrementalHydration()` for controlled tests.

The main entry point also exports:

```ts
export type NeuralSsrCompatibility =
  | 'universal'
  | 'progressive'
  | 'client-only'
  | 'unsupported';
```

## Cache Entry Point

```ts
import {
  neuralCache,
  serializeCacheControl,
} from '@neuralangular/angular-ssr/cache';
```

Presets:

- `public-static`
- `public-short`
- `public-swr`
- `private-revalidate`
- `private-no-store`
- `immutable-asset`

SWR is expressed through HTTP/CDN headers. The core package does not maintain a process-global cache.

`immutable-asset` remains in the compatible union, but page routes should not use it. `NeuralPageCachePreset` and `NeuralAssetCachePreset` are exported to document the intended split.

`createNeuralEtag(body, options?)` creates deterministic weak or strong ETags from the final body bytes. `Last-Modified` is never invented by the package.

## Testing Entry Point

```ts
import {
  createNeuralMockRequest,
  createNeuralMockRequestContext,
  expectSafePrivateCache,
} from '@neuralangular/angular-ssr/testing';
```

Testing helpers are intentionally small and framework-neutral so app-level SSR tests can run with Angular's official render pipeline.

## Server Entry Point

```ts
import {
  assertNeuralServerOnly,
  defineNeuralServerEnv,
  neuralEnv,
  NeuralSecret,
  NeuralServerEnvError,
} from '@neuralangular/angular-ssr/server';
```

Import it only from `server.ts` and API handlers. `defineNeuralServerEnv`
validates environment variables at startup; `neuralEnv` provides `string`,
`secret`, `url`, `integer` and `boolean` specs, each with `.optional()`.
Secrets are `NeuralSecret` values that print `[redacted]` and expose the value
only through `reveal()`. `describeNeuralServerEnv` describes a schema without
values (name, kind, `secret`, `required`, `minLength`, `pattern`); when
`NEURAL_VERIFY_SCHEMA` (`NEURAL_VERIFY_SCHEMA_ENV`) names a file,
`defineNeuralServerEnv` appends that description to it before validating, for
`neural-verify`.

`defineNeuralApiRoute` declares a JSON endpoint with method, origin, body,
rate limit, timeout, caching and error defaults; `toNeuralNodeHandler` mounts
it in Node.js or Express. `createNeuralMemoryRateLimitStore`,
`createNeuralUpstashRateLimitStore`, `createNeuralRedisRateLimitStore` and the
`NeuralRateLimitStore` interface back the rate limit. `redactNeuralSecrets`,
`registerNeuralSecretValue` and `describeNeuralError` mask credentials in text
that leaves the process. See the [security model](security-model.md).

## Validation Targets

Phase 2 adds executable validation instead of placeholder checks:

- `@neural/angular-ssr:test`: builds the package and runs route/cache/request/Transfer Cache contract tests in Node.
- `@neural/angular-ssr:api-check`: builds the package and validates generated public declarations.
- `@neural/angular-ssr:external-check`: packs the package, installs it in the external consumer fixture and typechecks public imports.
- `@neural/angular-ui:test`: builds UI and imports the public bundle in Node as an SSR smoke test.
- `angular-ssr:e2e`: builds the production SSR app and runs Playwright against the compiled server.
- `angular-ssr:verify`: runs `neural-verify` on the production build with canary secrets.
- `lint` targets currently run the SSR static audit while the repo has no ESLint setup.
