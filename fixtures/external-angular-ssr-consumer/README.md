# External Angular SSR Consumer Fixture

This fixture validates that `@neuralangular/angular-ssr` works outside the Nx
workspace through the published package entrypoints:

- `@neuralangular/angular-ssr`
- `@neuralangular/angular-ssr/cache`
- `@neuralangular/angular-ssr/testing`

Use it in two modes:

```bash
pnpm install
pnpm typecheck
pnpm build
```

Before a release, replace the package dependency with a local tarball created by
`pnpm pack` from `packages/ssr`, then run the same typecheck. The fixture must
not import `@neural/angular-ssr` or any Nx path alias.
