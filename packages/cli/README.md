# @neuralangular/cli

Creates Angular apps with Neural Angular, or sets it up in the app that you have.

```bash
npm create neural-angular@latest
```

| Command                           | Use                                           |
| --------------------------------- | --------------------------------------------- |
| `npx @neuralangular/cli new`      | Create an Angular app                         |
| `npx @neuralangular/cli init`     | Set up Angular UI                             |
| `npx @neuralangular/cli add flow` | Add Charts, Flow, Editor, Scheduler or Mobile |
| `npx @neuralangular/cli block`    | Copy ready-made screens and sections          |
| `npx @neuralangular/cli theme`    | Choose the theme, or create one               |
| `npx @neuralangular/cli doctor`   | Find what is missing, and how to fix it       |

Except for `new`, run them in the folder of an Angular or Nx workspace. Angular
UI and Mobile need Angular 22. The CLI needs the Node.js versions that Angular 22 supports:
22.22.3, 24.15 or 26, or later.

## What `neural new` does

```bash
npx @neuralangular/cli new my-app
```

`npm create neural-angular my-app` does the same. It asks for the style
language, Tailwind CSS, the theme, server rendering, the packages to add and the
AI agents that you use. Then it creates an Angular 22 app, as `ng new` does, with Angular UI and a start page
in `src/app/welcome`. It installs everything once, with the package manager that
runs the command.

Tailwind CSS also works with SCSS, because it has its own file,
`src/tailwind.css`. Its classes use the colors of the theme. In an app that
exists, run `ng add tailwindcss` before `init`.

To use your own first page, change the route in `src/app/app.routes.ts`, and
delete `src/app/welcome`.

To answer in the command, use the options and `--yes`. With `npm create`, the
options go after `--`:

```bash
npm create neural-angular my-app -- --tailwind --ssr --add charts,flow --theme warm-sand --agents claude,cursor --yes
```

It does not create Nx workspaces or apps inside them. For that, use
`npx nx g @nx/angular:app`, and then `init`.

## Server rendering

With `--ssr`, the app has a server with [Hono](https://hono.dev) in
`src/server.ts`. It uses the standard `Request` and `Response`, and has:

- Security headers, and long cache for the files of the build.
- An API in `src/server/api.ts`, with `GET /api/health` for your host and an
  example that the page `/server` shows.
- The variables of the server in `src/server/env.ts`. If one is missing or
  wrong, the server does not start, and says which one.
- The rules of each page in `src/app/app.routes.server.ts`: when it is made, and
  who can keep a copy of it.

These rules come from
[`@neuralangular/angular-ssr`](https://neuralangular.oroyajs.com/ssr).

To protect the app, the server only answers to `localhost`. In production, write
your domains in `NG_ALLOWED_HOSTS`, with commas between them:

```bash
ng build
NG_ALLOWED_HOSTS=example.com,www.example.com node dist/my-app/server/server.mjs
```

### Vercel

`new` asks where you will deploy the app. Choose Vercel, or write
`--deploy vercel`, and then import the repository in Vercel. The server is the
same, and it answers to the domains that Vercel gives to the app.
`vercel.json` runs `build:vercel`, which prepares the files and the Function with
[`@neuralangular/angular-adapters`](https://neuralangular.oroyajs.com/vercel).

There can be several copies of the server in Vercel, and they stop at any
moment. Keep sessions, counters and files in a database or a store.

## AI agents

`new` and `init` ask which AI agents you use. You can choose several, or write
them with `--agents`:

```bash
npx @neuralangular/cli init --agents claude,codex,cursor,antigravity
```

| Agent         | Rules                                | MCP server                |
| ------------- | ------------------------------------ | ------------------------- |
| `claude`      | `CLAUDE.md`, which loads `AGENTS.md` | `.mcp.json`               |
| `codex`       | `AGENTS.md`                          | `.codex/config.toml`      |
| `cursor`      | `AGENTS.md`                          | `.cursor/mcp.json`        |
| `antigravity` | `AGENTS.md`                          | `.agents/mcp_config.json` |

`AGENTS.md` has the rules that Angular recommends, and the ones of Neural
Angular. If the project already has rules, the CLI only adds its own part, and
keeps the rest. It also keeps your other MCP servers. To add an agent later, run
`init` again.

The first time that you open the project, the agent may ask you to trust it and
to allow the `neural-angular` server.

## Nx

The commands find the Angular apps in the `project.json` files, and save the
styles and the style language there. If the workspace has several apps, choose
one with `--project`. After a change, `npx nx format:write` formats the files.

The app needs a `build` target in its `project.json` with an Angular executor,
such as `@angular/build:application` or `@nx/angular:application`. The CLI does
not find targets that an Nx plugin adds, such as the ones of Rspack. For those
apps, follow the
[manual setup](https://github.com/joshuacba08/neural-angular/blob/main/docs/ui/getting-started.md).

## What `neural init` does

It asks for the style language and the theme of the app, shows the files that it
will change, and waits for your answer. You can read the whole diff first. Then
it:

- Installs `@neuralangular/angular-ui` and the peer dependencies that the app
  does not have, with the package manager of the project.
- Creates `src/neural.css` with the styles, and loads it in `angular.json`, or
  in the `project.json` of Nx, before your global stylesheet. With Tailwind CSS v4, it adds the import to
  your stylesheet instead.
- Registers the theme, the icons and the overlays in the providers of the app.
- Writes the theme next to them, such as `warm-sand.theme.ts`, if you choose a
  preset or create your own.
- Sets the theme in `index.html`, so the page has the right colors before
  Angular starts.

It keeps the styles and providers that the app already has, so you can run it
again. If the install fails, it does not change any source file.

### CSS or SCSS

The choice is for your own styles: Angular UI works the same with both. If you
change the language of the app, new components use it, and the global stylesheet
gets the new extension. The command does not rename a stylesheet that may not
work in the other language, and it does not change the components that exist.

## What `neural add` does

```bash
npx @neuralangular/cli add charts editor
```

Without names, it asks what to add. It shows the changes and waits for your
answer, as `init` does.

| Package  | Besides the package and its peer dependencies, it adds            |
| -------- | ----------------------------------------------------------------- |
| `charts` | Nothing else                                                      |
| `flow`   | Its styles                                                        |
| `editor` | Its styles, the ones of KaTeX, and `katex`, `mermaid`, `echarts`  |
| `scheduler` | Its styles                                                     |
| `mobile` | `provideNeuralMobile()`. It needs Angular UI, so run `init` first |

The Editor loads KaTeX, Mermaid and ECharts only when a document uses them, but
Angular does not build the app if they are not installed.

Load these components in a lazy route. In the first load, they can exceed the
size limit of the Angular build.

For Mobile, the command prints the steps that create the native project with
Capacitor. It does not run them.

## What `neural block` does

```bash
npx @neuralangular/cli block pricing sign-in
```

A block is a screen or a section with its logic, made with Angular UI, such as a
checkout, a data table or a chat. The command copies its code to
`src/app/blocks`, so you can change all of it. Without names, it asks, and you
can search. `--list` shows all of them, and the
[site](https://neuralangular.oroyajs.com/blocks) has a preview of each one.

Some blocks use the same files, in the `shared` folder. If you run the command
again, it keeps the files that you have changed. To replace them, use
`--overwrite`.

The app needs Angular UI, so run `init` first.

## What `neural theme` does

```bash
npx @neuralangular/cli theme
```

It shows the themes with their colors. To create your own, choose the colors,
the background and the corners step by step, with a sample of the result. If
some text is hard to read, it offers the closest colors that pass WCAG AA.

You can also create a theme without questions. Write the colors without the `#`,
or in quotes:

```bash
npx @neuralangular/cli theme --primary 7c3aed --scheme light --name "My brand" --yes
```

The command writes the theme in a file such as `my-brand.theme.ts`, and the app
starts with it. The themes that the app had stay in `provideNeuralTheme()`, so
you can still switch to them. A theme with the same name replaces the file.

## What `neural doctor` does

It changes nothing. It checks that:

- The packages and what they need are installed, in versions that work together.
- Each app loads the styles and calls the providers of the packages. In a
  workspace with several apps, it checks the packages that each app imports. Use
  `--project` to check only one app.
- No `.scss` file imports the styles of Angular UI in a way that Sass cannot
  read.

It prints the commands that fix the problems, and exits with code 1 if there are
any, so you can use it in CI.

## Options

| Option                     | Commands                      | Use                                                                        |
| -------------------------- | ----------------------------- | -------------------------------------------------------------------------- |
| `--style <css\|scss>`      | `new`, `init`                 | Style language of the app. Default: `scss` in a new app, or the one it has |
| `--theme <name>`           | `new`, `init`                 | `dark` (default), `light`, `system` or a preset                            |
| `--tailwind`               | `new`                         | Add Tailwind CSS, with the colors of the theme                             |
| `--ssr`                    | `new`                         | Render the pages on the server, with an API                                |
| `--deploy <node\|vercel>`  | `new`                         | Where the app with SSR goes. Default: `node`                               |
| `--add <packages>`         | `new`                         | Packages to add, with commas between them                                  |
| `--agents <names>`         | `new`, `init`                 | Rules and MCP server for `claude`, `codex`, `cursor` or `antigravity`      |
| `--package-manager <name>` | `new`                         | `npm`, `pnpm`, `yarn` or `bun`                                             |
| `--skip-git`               | `new`                         | Do not create a Git repository                                             |
| `--list`                   | `block`                       | Show all the blocks                                                        |
| `--path <folder>`          | `block`                       | Folder for the blocks. Default: `src/app/blocks`                           |
| `--overwrite`              | `block`                       | Replace the files that you have changed                                    |
| `--primary <hex>`          | `theme`                       | Main color of a new theme                                                  |
| `--secondary <hex>`        | `theme`                       | Second color                                                               |
| `--background <hex>`       | `theme`                       | Color of the page                                                          |
| `--scheme <scheme>`        | `theme`                       | `dark` (default) or `light`                                                |
| `--radius <pixels>`        | `theme`                       | Corners, from 0 to 24. Default: 12                                         |
| `--name <name>`            | `theme`                       | Name of the new theme. Default: Custom                                     |
| `--dry-run`                | All but `doctor`              | Show the changes without writing or installing                             |
| `-y`, `--yes`              | All but `doctor`              | Do not ask; use the options and the default values                         |
| `--skip-install`           | `new`, `init`, `add`, `block` | Change the files, but do not install packages                              |
| `--project <name>`         | All but `new`                 | App to use, if the workspace has several                                   |
| `--cwd <folder>`           | All                           | Folder of the workspace, or where the new app goes                         |

Presets: `obsidian-emerald`, `midnight-amber`, `crimson-studio`, `nordic-slate`,
`paper-indigo` and `warm-sand`.

In CI, or from an AI agent, use `--yes` or `--dry-run`, because there is no
terminal to answer the questions:

```bash
npx @neuralangular/cli init --yes --style scss --theme nordic-slate
```

The commands follow `NO_COLOR` and `FORCE_COLOR`. With `ACCESSIBLE=1`, the
questions work with a screen reader.
