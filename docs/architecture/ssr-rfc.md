# SSR RFC

## Decision

`@neuralangular/angular-ssr` is the published package for the Neural SSR layer. Inside the workspace it keeps the Nx/project alias `@neural/angular-ssr`, mirroring the existing UI split between `@neuralangular/angular-ui` on npm and `@neural/angular-ui` internally.

It must not replace Angular server routing, introduce a framework-specific HTTP server, own deployment adapters, or depend on `@neural/angular-meta`.

## Current Repository State

| Area                   | Current state                                                                            | Decision                                     |
| ---------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------- |
| Angular                | `22.0.1`                                                                                 | SSR v1 targets Angular 22.                   |
| Nx                     | `22.7.5`                                                                                 | Use Nx project targets for build/typecheck.  |
| pnpm                   | `11.6.0`                                                                                 | Workspace root owns shared dev dependencies. |
| TypeScript             | `~6.0.3`                                                                                 | Keep existing strict TS settings.            |
| Node                   | `>=22.12.0` for site, local runtime verified on `v26.3.0`                                | SSR package documents `>=22.12.0`.           |
| UI package             | Published name is `@neuralangular/angular-ui`; workspace alias is `@neural/angular-ui`   | Do not rename UI during SSR v1.              |
| SSR package            | Published name is `@neuralangular/angular-ssr`; workspace alias is `@neural/angular-ssr` | Publish under the existing npm organization. |
| `packages/ssr`         | Placeholder before this RFC                                                              | Implement as publishable Angular package.    |
| `examples/angular-ssr` | Placeholder before this RFC                                                              | Implement as canonical SSR validation app.   |

## Boundaries

- `packages/ui` remains independent from `packages/ssr`.
- `packages/ssr` may depend on Angular Core, Common HTTP, Platform Browser and `@angular/ssr`.
- Runtime-specific deployment behavior belongs in `@neuralangular/angular-adapters`; the initial `/vercel` entry consumes SSR without reversing this dependency.
- Meta-framework conventions belong in future `@neural/angular-meta`.

## Delivery Slice

The first slice proves a vertical path: route DSL, server rendering provider, hydration provider, cache headers, request context primitives, docs and a working SSR example.

## Phase 2 Robustness Slice

Phase 2 keeps `provideServerRendering(withRoutes(serverRoutes))` visible in `examples/angular-ssr` and focuses on verifiability:

- Static SSR audit for `packages/ui`, `packages/ssr` and `examples/angular-ssr`.
- Complete UI export compatibility matrix with `universal`, `progressive`, `client-only` and `unsupported` labels.
- Transfer Cache hardening for safe methods, auth-bearing requests and header allowlisting.
- Validation routes for hydration triggers, public/private data and concurrency isolation.
- Playwright E2E against the production build, including no-JS rendering, hydration interaction, Transfer Cache duplicate prevention, security string checks and parallel request isolation.

Known inherited warnings remain tracked separately from this phase: UI style budgets, package export-condition warnings from the current UI package manifest and Angular extended diagnostics in existing UI components.
