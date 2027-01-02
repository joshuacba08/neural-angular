# Neural Angular MCP: architecture

Status: phases 1 and 2 are implemented for UI, Flow, Charts, Editor, Scheduler and Mobile.
The SSR and deploy domains are proposed.

## Decision

One server, `@neuralangular/mcp`, with one internal domain per package: `ui`,
`flow`, `charts`, `editor`, `scheduler`, `mobile` and, in phase 3, `ssr` and `deploy`. Common
tasks cross packages, such as a chat with a history table, server rendering and
a Vercel deployment. One server needs one installation and gives agents one set
of tools. `--domains ui,flow` limits it.

The name leaves `@neuralangular/angular-mcp` free for a library that Angular
apps could use to act as MCP clients.

## Where the knowledge lives

Each package publishes `ai/manifest.json`, generated from its source. The
server reads the manifest of the version installed in the user's project, so
its answers match that version. When a package is not installed or is too old to
have a manifest, the server uses a bundled copy and says so.

```text
packages/ui/src  ->  packages/ui/ai/manifest.json  ->  npm package  ->  MCP server
                                                  ->  site component pages
```

The build of `packages/mcp` copies the manifests and recipes into
`dist/knowledge`, so they are part of its npm package.

See [manifest.md](./manifest.md) for the format.

## Tools

| Tool | Purpose | Domains |
| --- | --- | --- |
| `get_project_context` | Installed versions, styles, theme/motion, Tailwind, SSR, routes and providers | all |
| `get_design_rules` | Design token (`--n-*`), visual restraint, layout, a11y, SSR and Angular 22 rules | all |
| `get_page_blueprint` | Curated page architectures, creative direction, component maps and states | filtered by domain |
| `design_theme` | WCAG 2.1 contrast-verified `defineNeuralTheme()` and CSS custom properties | all |
| `search` | Find components, services, types, functions and recipes | all |
| `get_api` | Exact API, with its types and experimental status | all |
| `get_recipe` | Complete solutions, such as a streaming chat | all |
| `validate_usage` | Check a component or template against the installed API | all |
| `audit_ui` | API check plus static token, a11y, SSR, Angular 22 and design restraint audit | all |
| `validate_flow` | Check the nodes, edges and handles of a graph | `flow` |
| `run_verify` (phase 3) | Run `neural-verify`. Off by default: it starts the app | `deploy` |

The server also exposes three MCP prompts (`blueprint-page`, `blueprint-theme`,
`blueprint-audit`) to orchestrate the guided Blueprint workflow without forcing
overhead on small single-component edits.

```mermaid
flowchart LR
  Setup["1. get_project_context<br/>Setup Expert"] --> Rules["2. get_design_rules<br/>Rules Enforcer"]
  Rules --> Plan["3. get_page_blueprint / design_theme<br/>Page Architect & Creative Director"]
  Plan --> Api["4. get_api / get_recipe<br/>Component Syntax Expert"]
  Api --> Code["5. Implement Angular Component"]
  Code --> Audit["6. audit_ui / validate_flow<br/>Quality Inspector"]
  Audit -->|issues found| Code
```

Every tool only reads files. `validate_usage` finds wrong names, values and
imports, but not type errors, so the Angular compiler is still needed. It accepts
the project's own `n-` components when the code declares their selector or imports
a class with the same name, such as `SignIn` for `n-sign-in`. `site:lint`
uses the same validator for the examples on the site.

## Recipes

`packages/mcp/recipes` has one component per file and an `index.json` with the
title, description, domains and setup of each. To add one, write the component
and its entry. `@neural/mcp:typecheck` compiles every recipe with strict
templates, and `@neural/mcp:test` runs `validate_usage` on it.

## Adding a package

`validate_usage` reports every unknown `n-` element as an error, so a new
package with components needs its own domain. The build fails when a package has
a manifest and no domain, or a manifest in another format:

1. Generate its manifest. See [manifest.md](./manifest.md).
2. Add the domain to `DOMAINS`, `PACKAGE_OF` and `SETUP` in `packages/mcp/src`,
   and its project to `implicitDependencies` in `packages/mcp/project.json`.
3. Add its types to `packages/mcp/recipes/tsconfig.json`, and a recipe.
4. Name it in the README, the `/mcp` page of the site and this file.

New built-in node types of Flow also need an entry in
`packages/mcp/src/validate-flow.ts`.

## Checks

| Target | What it proves |
| --- | --- |
| `@neural/mcp:typecheck` | The server and the recipes compile |
| `@neural/mcp:test` | The validators, and every tool through a real MCP client |
| `@neural/mcp:external-check` | The npm package works when installed elsewhere |

The Angular CLI has its own MCP server for best practices, documentation, builds
and the dev server. This server does not repeat those tools.

## Phases

1. Manifests. Done for UI, Flow, Charts, Editor, Scheduler and Mobile; SSR and adapters are
   part of phase 3.
2. Server over stdio with the UI, Flow, Charts, Editor, Scheduler and Mobile domains, and the
   `/mcp` page. Done.
3. SSR and deploy domains, with `run_verify`.
4. Read-only HTTP server and MCP Apps.
