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

The workspace check script can override the Angular and TypeScript versions used
by the copied fixture:

```bash
SSR_EXTERNAL_ANGULAR_VERSION=21.0.0 \
SSR_EXTERNAL_TYPESCRIPT_VERSION=~5.9.2 \
pnpm nx run @neural/angular-ssr:external-check
```

Set `SSR_EXTERNAL_USE_NPM` to an exact published version, such as `0.2.1`, to
test the registry package instead of the local tarball. Values `1` and `true`
retain the convenience behavior of resolving npm's `latest` tag.
