# Neural Angular Site

Astro documentation and landing site for every Neural Angular package. It reads the versions, Angular ranges and component APIs from `packages/*` when it builds.

## Pages

- `/` — Material Design 3 inspired ecosystem landing with persistent left Navigation Rail, quick search (`Ctrl+K`), animated hero capture stage, "What's new" media strip, animated architecture beam, kinetic screenshot showcase with lightbox, and `neural-verify` spotlight.
- `/get-started` — Onboarding hub with adoption tracks, version matrix of every package, and strict package boundaries.
- `/ssr` — `@neuralangular/angular-ssr` guide (hydration, Transfer Cache safety, typed server routes, cache presets, multi-domain `Accept-Language` negotiation, request context DI, testing).
- `/security` — Server-only secrets (`defineNeuralServerEnv`, `NeuralSecret`), hardened API routes (`defineNeuralApiRoute`), Upstash/Redis rate limiting, `neural-secret-scan`, `neural-verify` canary testing, and the T1–T14 threat matrix.
- `/vercel` — `@neuralangular/angular-adapters` guide (Build Output API v3, Node 22/24/26 Functions, multi-domain localized CDN caching, automatic CDN header promotion, CLI & programmatic APIs).
- `/ui` — `@neuralangular/angular-ui` guide (setup, Reactive Forms across 27 controls, interactive sandbox, public `--n-*` design tokens, and deep links to Storybook).
- `/mcp` — `@neuralangular/mcp` server for AI agents: setup, tools, and recipes.
- `/foundations` — Tokens, theme, colors, typography, spacing, elevation, motion, icons, and styling modes.
- `/flow`, `/charts`, `/editor`, `/scheduler` — Overview, setup, and API of each package.
- `/mobile` — Mobile screens, the starter app, and Android with Capacitor.
- `/blocks` & `/blocks/[family]/[category]/[slug]` — Complete workflows with a live preview and a download.
- `/playground` — Monaco IDE with guided tracks for UI, Flow, SSR, and security.
- `/learn` — Study guide to Angular 22 in 11 lessons. The bookings app in `apps/site/bookings-app` is compiled by `site:build-bookings`, runs inside the lessons, and is the source of their code samples. Mark a sample with `// #region name` and show it with `<AppCode file="…" region="name" />`.
- `/tutorials` — Interactive Core Playground (live SSR/CDN multi-domain simulator, `neural-verify` security threat lab, live `--n-*` token studio) and 3 step-by-step production tutorials.
- `/components` & `/components/[slug]` — Catalog of the `@neuralangular/angular-ui` components with live embedded Angular 22 Storybook previews (`iframe.html`), 4-tab documentation (*Overview*, *Specs*, *Guidelines*, *Accessibility*), and keyboard/ARIA specs.

### Test the blocks

`nx run site:test-blocks` builds the app that shows the blocks and tests it in Chromium: what each block does, its accessibility, and its size on a phone. Add `&fail` to the address of a demo to see the error of its first call.

People copy the blocks into apps with the npm version of `@neuralangular/angular-ui`, so a block cannot use anything that is not published yet. This demo uses the code of the repository and does not notice it.

### Live Angular previews locally

To preview local Storybook edits live inside `/components/[slug]`, run Storybook and point `PUBLIC_STORYBOOK_URL` at it:

```sh
pnpm storybook
# in another terminal:
PUBLIC_STORYBOOK_URL=http://localhost:4400 pnpm site:dev
```

## Local commands

Run these from the repo root:

```sh
pnpm install
pnpm nx run site:dev
pnpm nx run site:build
pnpm nx run site:typecheck
```

## Vercel setup

Recommended setup: use two Vercel projects pointed at the same repository, each with its own root directory.

### 1. Main Astro ecosystem & docs site

- Project domain: `neuralangular.oroyajs.com`
- Framework preset: `Astro`
- Root directory: `apps/site`
- Install command: leave auto-detected
- Build command: `pnpm build`
- Output directory: `dist`

Optional environment variables:

- `SITE_URL`
- `PUBLIC_SITE_URL`
- `PUBLIC_STORYBOOK_URL`
- `PUBLIC_NPM_PACKAGE_URL`
- `PUBLIC_NPM_SSR_URL`
- `PUBLIC_NPM_ADAPTERS_URL`
- `PUBLIC_GITHUB_URL`

### 2. Static UI Storybook

- Project domain: `docs.neuralangular.oroyajs.com`
- Root directory: repository root
- Install command: `pnpm install --frozen-lockfile`
- Build command: `pnpm nx run @neural/angular-ui:build-storybook`
- Output directory: `dist/storybook/@neural/angular-ui`
