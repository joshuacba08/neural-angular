# SSR Migration Guide

## From 0.0.1 To 0.1.0

`@neuralangular/angular-ssr@0.1.0` is compatible with the published `0.0.1` API, but it introduces the stable integration shape for Angular 22 hybrid builds.

## Server Rendering Provider

Deprecated:

```ts
provideNeuralServerRendering({
  routes: serverRoutes,
});
```

Recommended:

```ts
provideServerRendering(withRoutes(serverRoutes));
provideNeuralServerRuntime({
  allowedHosts: ['example.com'],
  trustProxyHeaders: false,
  canonicalOrigin: 'https://example.com',
});
```

`provideNeuralServerRendering()` remains available until the next major version.

## Route Paths

Prefer Angular-style route paths without a leading slash:

```ts
neuralRoute.server('products/:id');
neuralRoute.client('dashboard/**');
neuralRoute.prerender('');
```

Existing leading slash paths still work:

```ts
neuralRoute.server('/products/:id');
```

Invalid URLs, query strings, fragments, double slashes and misplaced wildcards now fail early.

## Request Context

`NEURAL_REQUEST_CONTEXT` is now nullable in universal code. Use:

```ts
const context = injectNeuralRequestContext();
```

For server-only code:

```ts
const context = injectRequiredNeuralRequestContext();
```

## Cache And Transfer Cache

Sensitive headers cannot be transferred through Transfer Cache. Public cache policies cannot vary on `Cookie` without explicit opt-in. Use `private-no-store` for personalized content.

`immutable-asset` should be used only for fingerprinted static assets, not HTML routes.
