# Neural Angular

Neural Angular is an Angular-first ecosystem for building modern, production-ready applications. It is organized as a modular Nx and pnpm workspace, with each package designed to be useful on its own and composable when an application needs more of the stack.

The current focus is the UI system and the first SSR helper layer:

- `@neuralangular/angular-ui`: standalone Angular components, design tokens, themes, layout primitives, overlays, data display, media helpers, and AI-oriented UI primitives.
- `@neuralangular/angular-ssr`: typed helpers for Angular server rendering, hydration, route rules, cache headers, request context, and SSR testing.
- `@neuralangular/angular-adapters`: provider-specific production output; the first `/vercel` entry emits Build Output API v3 for Node.js 22 Functions.
- `@neuralangular/angular-mobile`: connects an app to the phone with Capacitor: back button, system bars, keyboard, and haptics.
- `@neuralangular/angular-scheduler`: calendar of events with month, week, day, agenda, year and timeline views, resources, events that repeat, bookings, categories, actions, import and export, time zones and keyboard support.
- `@neuralangular/mcp`: MCP server that gives AI agents the exact API of the packages installed in a project.
- `@neuralangular/cli`: sets up Neural Angular in an app from the terminal, with `neural init`, `add`, `block`, `theme` and `doctor`. `neural new`, or `npm create neural-angular`, creates an app.
- `apps/playground`: local Angular playground for validating UI components.
- `apps/site`: Astro marketing and documentation site.
- `examples/angular-ssr`: Angular SSR example app used to validate the SSR package.

## Philosophy

Neural Angular is not trying to replace Angular or hide it behind a heavy framework layer. The project keeps Angular's native mental model and adds focused conventions where they improve production work:

- Angular-first architecture using standalone components, dependency injection, signals where useful, and Angular's official SSR APIs.
- Modular packages with clear dependency boundaries.
- SSR-safe UI primitives that avoid unguarded browser globals.
- Design tokens and CSS variables instead of hardcoded visual decisions.
- Strong TypeScript types and small public APIs.
- Incremental adoption: install only the package you need.

## Workspace Structure

```txt
neural-angular/
├─ apps/
│  ├─ playground/        # Angular app for manual UI validation
│  └─ site/              # Astro site
├─ examples/
│  └─ angular-ssr/       # Canonical SSR validation example
├─ packages/
│  ├─ ui/                # @neuralangular/angular-ui
│  ├─ ssr/               # @neuralangular/angular-ssr
│  ├─ adapters/          # @neuralangular/angular-adapters
│  ├─ mobile/            # @neuralangular/angular-mobile
│  ├─ scheduler/         # @neuralangular/angular-scheduler
│  ├─ mcp/               # @neuralangular/mcp
│  ├─ cli/               # @neuralangular/cli
│  ├─ create/            # create-neural-angular, which runs neural new
│  └─ schematics/        # Rules that change an Angular workspace, private, part of the CLI build
├─ templates/
│  └─ mobile-starter/    # Angular and Capacitor app to start a mobile project
├─ docs/
│  ├─ architecture/      # RFCs, public API notes, compatibility docs
│  ├─ design_system/     # Imported design references and prototypes
│  └─ ui/                # Component and documentation workflow notes
├─ tools/
│  └─ scripts/           # Validation and audit scripts
├─ package.json
├─ pnpm-workspace.yaml
├─ nx.json
└─ tsconfig.base.json
```

The workspace project names use internal aliases such as `@neural/angular-ui` and `@neural/angular-ssr`. The published npm package names use the `@neuralangular/*` scope.

## Package Boundaries

The package graph is intentionally conservative:

- `packages/ui` must not depend on `packages/ssr` or future meta-framework packages.
- `packages/mobile` may depend on UI and Capacitor. UI must not depend on them.
- `packages/ssr` may depend on Angular SSR primitives, but not on UI or future meta-framework packages.
- The CLI, schematics, adapters, and future meta packages may orchestrate UI and SSR, but they should not be required by either package.

This keeps the UI package independently usable in client-rendered, server-rendered, and hybrid Angular apps.

## UI Package

`@neuralangular/angular-ui` is the visual foundation of the ecosystem. It provides:

- Core components such as `NButton`, `NCard`, `NIcon`, badges, chips, inputs, progress indicators, tabs, shell, toolbar, sidebar, tables, timelines, overlays, dialogs, drawers, toast, media helpers, and AI interaction primitives.
- A token system based on public `--n-*` CSS variables.
- Dark and light theme layers.
- Angular CDK-backed overlays.
- Curated Lucide icon registration through Angular providers.
- SSR-aware implementations that avoid direct unguarded access to browser-only APIs.

Basic usage:

```css
@import '@neuralangular/angular-ui/styles';
```

```ts
import { NButton, NCard, provideNeuralTheme } from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'dark',
      storage: true,
    }),
  ],
};
```

```html
<n-button variant="primary">Primary</n-button>

<n-card>
  <n-card-header>
    <n-card-title>Project status</n-card-title>
    <n-card-description>Current build health</n-card-description>
  </n-card-header>
  <n-card-content>Everything is running correctly.</n-card-content>
</n-card>
```

See [packages/ui/README.md](packages/ui/README.md) for the package guide.

## SSR Package

`@neuralangular/angular-ssr` adds a thin, typed layer around Angular's official SSR and hydration APIs. It currently includes:

- `provideNeuralHydration` for client hydration, event replay, incremental hydration controls, and Transfer Cache filtering.
- `provideNeuralServerRuntime` for Neural request context, host validation, proxy policy, canonical origin, and diagnostics next to Angular's visible `provideServerRendering(withRoutes(...))`.
- `defineNeuralServerRoutes` and `neuralRoute` for typed route declarations.
- Cache policy presets and header serialization via `@neuralangular/angular-ssr/cache`.
- Request context creation and DI providers.
- Small testing helpers via `@neuralangular/angular-ssr/testing`.

Basic route example:

```ts
import {
  defineNeuralServerRoutes,
  neuralRoute,
} from '@neuralangular/angular-ssr';

export const serverRoutes = defineNeuralServerRoutes([
  neuralRoute.prerender(''),
  neuralRoute.server('products/:id', {
    cache: 'public-swr',
  }),
  neuralRoute.client('dashboard/**'),
]);
```

See [packages/ssr/README.md](packages/ssr/README.md) for the package guide.

## Typed API Contracts (experimental)

`@neuralangular/angular-api` defines an HTTP operation once and uses it in Express and in Angular. It is not on npm yet. See [packages/api/README.md](packages/api/README.md), or [move an Express route](docs/api/migrate-from-express.md).

## Requirements

- Node compatible with the workspace packages. The SSR package declares `>=22.12.0`; the UI package declares `>=20`.
- pnpm `11.6.0` as declared by the root `packageManager`.
- Angular `22.3.3`, Angular CLI, build and SSR `22.2.8`, and Nx `22.7.5` in the current workspace. Keep the CLI, build and SSR packages on 22.2.x until Nx is 23.1 or later: Nx 22.7.5 cannot load the 22.3 builders.

## Development

Install dependencies:

```bash
pnpm install
```

Common workspace commands:

```bash
pnpm build
pnpm test
pnpm lint
pnpm storybook
pnpm site:dev
pnpm ssr:example
pnpm graph
```

Targeted Nx commands:

```bash
pnpm nx run @neural/angular-ui:build
pnpm nx run @neural/angular-ui:test
pnpm nx run @neural/angular-ui:storybook
pnpm nx run @neural/angular-ssr:build
pnpm nx run @neural/angular-ssr:test
pnpm nx run angular-ssr:e2e
```

### Checks

`pnpm install` sets up the Git hooks with Husky. They only check the projects that your changes affect, and Nx reuses earlier results.

| When | What runs |
| --- | --- |
| `git commit` | Lint |
| `git push` | Lint, typecheck and tests. Release tags are skipped. |
| CI, on `develop`, `main` and pull requests | The same as `git push`, on a clean machine |
| `full-checks.yml`, daily if `develop` changed | Accessibility of every story, npm consumers, mobile starter and the SSR example |

Use `pnpm verify` to run the push checks by hand, and `--no-verify` to skip a hook once. Start the slow checks at any time with `gh workflow run full-checks.yml --ref develop`.

## Branches and releases

`develop` holds the work in progress, and pull requests go there. `main` holds what is released: each push to it also publishes the documentation site and Storybook, and the mobile starter downloads from it.

To release a package:

1. On `develop`, change the version in its `package.json` and record the release notes in the [changelog](CHANGELOG.md). Push, and run `gh workflow run full-checks.yml --ref develop`.
2. When both CI and the full checks pass, move `main` to the same commit with `git push origin develop:main`.
3. When CI passes on `main`, tag that commit and push the tag:

   ```sh
   git tag -a v0.4.0 -m "v0.4.0" origin/main
   git push origin v0.4.0
   ```

The publish workflow stops if the tag does not match the package version, the commit is not on `main`, or CI did not pass there. If CI was still running, run the workflow again when it passes. If a publish fails because of the code, fix it and release a new version. Do not move the tag or publish that version by hand.

For an urgent fix while `develop` has unreleased work, branch from `main`, merge the fix there, and then merge `main` into `develop`.

### npm packages

The CLI and `create-neural-angular` share a version and release tag. The other packages have independent versions and tags. Push at most three tags at once, because GitHub starts no workflow for a larger push.

| Package | Tag | GitHub Actions workflow |
| --- | --- | --- |
| `@neuralangular/angular-ui` | `v<version>` | `publish.yml` |
| `@neuralangular/angular-ssr` | `ssr-v<version>` | `publish-ssr.yml` |
| `@neuralangular/angular-adapters` | `adapters-v<version>` | `publish-adapters.yml` |
| `@neuralangular/angular-mobile` | `mobile-v<version>` | `publish-mobile.yml` |
| `@neuralangular/angular-flow` | `flow-v<version>` | `publish-flow.yml` |
| `@neuralangular/angular-charts` | `charts-v<version>` | `publish-charts.yml` |
| `@neuralangular/angular-editor` | `editor-v<version>` | `publish-editor.yml` |
| `@neuralangular/angular-scheduler` | `scheduler-v<version>` | `publish-scheduler.yml` |
| `@neuralangular/mcp` | `mcp-v<version>` | `publish-mcp.yml` |
| `@neuralangular/cli` | `cli-v<version>` | `publish-cli.yml` |
| `create-neural-angular` | `cli-v<version>` | `publish-cli.yml` |

When an Adapters release requires a new SSR version, publish SSR and confirm that version is available on npm before pushing the Adapters tag. In the same way, publish UI before a Mobile release that needs a new UI version. UI can be published independently.

For CLI releases, set the same version in `packages/cli/package.json` and `packages/create/package.json` and register `publish-cli.yml` in both npm packages. The workflow publishes the CLI first, waits until that version is available on npm, then publishes `create-neural-angular`. If the second job fails after the CLI published successfully, use **Re-run failed jobs** in GitHub Actions.

Each workflow uses [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) with GitHub OIDC. A package maintainer registers `joshuacba08/neural-angular` and the corresponding workflow filename in that package's npm settings, with permission to run `npm publish`. Register each workflow when its first release is ready. npm expires a new connection if it does not complete a publish within two days.

Run the workflow manually to check the build and package contents before pushing a release tag. A manual run does not publish unless you start it from the release tag with `dry_run` set to `false`. The first tagged publish validates the npm connection. If the publish step fails with `E404`, the connection is missing or has expired.

npm only accepts a Trusted Publishing connection for a package that already exists, so the first version of a new package is published by hand:

1. Run its workflow manually with `dry_run` set to `true`, and download the tarball from the run.
2. Run `npm login`, and then `npm publish <tarball> --access public`.
3. Do not push the release tag of that version, because the workflow would try to publish it again. Register the workflow on npm when the next version is ready.

When you change the version of UI or Mobile, set the same version in `templates/mobile-starter/package.json`. The `test-starter` check fails if they differ. The starter downloads from `main`, so it cannot install the new version until npm has it. Push the tag as soon as CI passes.

## Documentation

Useful entry points:

- [docs/architecture/ssr-rfc.md](docs/architecture/ssr-rfc.md): SSR implementation plan and compatibility notes.
- [docs/architecture/ssr-public-api.md](docs/architecture/ssr-public-api.md): SSR public API reference.
- [docs/architecture/ssr-compatibility-matrix.md](docs/architecture/ssr-compatibility-matrix.md): SSR compatibility labels and audit strategy.
- [docs/ui/README.md](docs/ui/README.md): UI documentation workflow.
- [packages/ui/README.md](packages/ui/README.md): UI package usage.
- [packages/ssr/README.md](packages/ssr/README.md): SSR package usage.
- [packages/mobile/README.md](packages/mobile/README.md): Mobile package usage.
- [packages/cli/README.md](packages/cli/README.md): CLI usage.
- [templates/mobile-starter/README.md](templates/mobile-starter/README.md): Starter for a mobile app.

## Roadmap

The project grows in layers:

1. Keep hardening `@neuralangular/angular-ui` with production-ready components, documentation, accessibility, theming, and Storybook coverage.
2. Continue validating `@neuralangular/angular-ssr` through the Angular SSR example and package-level tests.
3. Maintain [`@neuralangular/cli`](https://www.npmjs.com/package/@neuralangular/cli) and [`create-neural-angular`](https://www.npmjs.com/package/create-neural-angular) for app setup and scaffolding.
4. Add optional meta-framework conventions and deployment adapters after the UI and SSR foundations are proven.

The guiding rule is simple: ship real Angular packages before adding framework-level ceremony.
