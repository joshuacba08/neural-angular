# @neuralangular/mcp

Official MCP server for Neural Angular: gives AI agents project context, design
system rules, curated page blueprints, a WCAG-verified theme designer, the exact
installed API of Neural Angular packages, and a static UI quality inspector.

It covers `@neuralangular/angular-ui`, `angular-flow`, `angular-charts`,
`angular-editor`, `angular-scheduler` and `angular-mobile`.

## Connect

Start it from the folder of your Angular project. It needs Node.js 22.12 or
later.

Claude Code:

```bash
claude mcp add neural-angular -- npx -y @neuralangular/mcp
```

Cursor (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "neural-angular": {
      "command": "npx",
      "args": ["-y", "@neuralangular/mcp"]
    }
  }
}
```

VS Code (`.vscode/mcp.json`) uses `servers` instead of `mcpServers`.

## Tools

| Tool | Role | Purpose |
| --- | --- | --- |
| `get_project_context` | Setup Expert | Installed versions, styles, theme/motion config, Tailwind, SSR, routes and providers |
| `get_design_rules` | Rules Enforcer | Design tokens (`--n-*`), visual restraint (anti-AI-slop), layout, states, a11y, SSR and Angular 22 rules |
| `get_page_blueprint` | Page Architect & Creative Director | Curated page architectures with creative direction, layout anatomy, verified component maps, states and checklists |
| `design_theme` | Theme Designer | WCAG 2.1 contrast-checked `defineNeuralTheme()` + CSS custom properties and curated starter presets |
| `search` | Discovery | Find components, directives, services, types, functions and recipes |
| `get_api` | Component Syntax Expert | Exact inputs, outputs, methods, content slots and types |
| `get_recipe` | Compilable Starters | Complete standalone components for common tasks |
| `validate_usage` | API Validator | Check names, values, required inputs and imports of a component or template |
| `audit_ui` | Quality Inspector | API validation plus static checks for `--n-*` tokens, a11y, SSR safety, Angular 22 idioms and visual restraint |
| `validate_flow` | Graph Validator | Check nodes, edges, handles and groups of a Neural Flow graph |

## Prompts

MCP clients that support prompts also get three ready-to-use workflows:

- `blueprint-page`: End-to-end 6-step workflow for building a new Neural Angular page or feature.
- `blueprint-theme`: Guided creation of a WCAG-verified custom `defineNeuralTheme()` theme.
- `blueprint-audit`: Structured UI audit and repair loop using `audit_ui`.

The server reads the API description inside each installed package, so its
answers match your version. If a package is missing or has no description, it
uses its own copy and says so.

`validate_usage` and `audit_ui` do not replace the Angular compiler, which also
finds type errors.

## Options

- `--project <folder>`: Angular project to read. By default, the current folder.
- `--domains <list>`: `ui`, `flow`, `charts`, `editor`, `scheduler` and `mobile`, separated by commas. By default, all.

## Safety

The server only reads files. It does not write files, run commands or use the
network. What it reads goes to the agent that you connected.

## Use from code

```ts
import {
  auditUi,
  designNeuralTheme,
  validateFlow,
  validateUsage,
} from '@neuralangular/mcp';
```

Validation functions take manifests as an argument. Each package ships its own,
such as `@neuralangular/angular-ui/ai/manifest.json`.

## License

MIT
