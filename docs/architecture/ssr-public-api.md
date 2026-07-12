# SSR Public API

## Main Entry Point

```ts
import {
  defineNeuralServerRoutes,
  neuralRoute,
  provideNeuralHydration,
  provideNeuralServerRendering,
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

`provideNeuralServerRendering` composes `provideServerRendering` and `withRoutes` for runtime SSR setup.

For Angular 22 route extraction during hybrid builds, the canonical example currently uses the official provider directly and feeds it Neural routes:

```ts
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { serverRoutes } from './app.routes.server';

export const serverConfig = {
  providers: [provideServerRendering(withRoutes(serverRoutes))],
};
```

This keeps the public route DSL on official `ServerRoute[]` while avoiding a build-time discovery edge case with wrapped `withRoutes()` providers.

`provideNeuralHydration` composes `provideClientHydration`, event replay, optional transfer cache configuration and optional incremental hydration disablement.

Phase 2 hardens Transfer Cache defaults:

- Auth-bearing requests are excluded unless `includeAuthenticatedRequests` is explicitly enabled.
- Unsafe methods are excluded unless POST caching is explicitly enabled.
- Header serialization is allowlisted to `Cache-Control`, `ETag` and `Last-Modified`.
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
import { neuralCache, serializeCacheControl } from '@neuralangular/angular-ssr/cache';
```

Presets:

- `public-static`
- `public-short`
- `public-swr`
- `private-revalidate`
- `private-no-store`
- `immutable-asset`

SWR is expressed through HTTP/CDN headers. The core package does not maintain a process-global cache.

## Testing Entry Point

```ts
import {
  createNeuralMockRequest,
  createNeuralMockRequestContext,
  expectSafePrivateCache,
} from '@neuralangular/angular-ssr/testing';
```

Testing helpers are intentionally small and framework-neutral so app-level SSR tests can run with Angular's official render pipeline.

## Validation Targets

Phase 2 adds executable validation instead of placeholder checks:

- `@neural/angular-ssr:test`: builds the package and runs route/cache/request/Transfer Cache contract tests in Node.
- `@neural/angular-ui:test`: builds UI and imports the public bundle in Node as an SSR smoke test.
- `angular-ssr:e2e`: builds the production SSR app and runs Playwright against the compiled server.
- `lint` targets currently run the SSR static audit while the repo has no ESLint setup.
