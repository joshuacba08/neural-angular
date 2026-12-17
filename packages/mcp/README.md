# @neuralangular/mcp

MCP server that gives AI agents the exact API of the Neural Angular packages
installed in a project, and checks the code they write against it.

It covers `@neuralangular/angular-ui`, `angular-flow`, `angular-charts`,
`angular-editor` and `angular-mobile`.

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

| Tool | Purpose |
| --- | --- |
| `get_project_context` | Installed versions, and whether styles and providers are set up |
| `search` | Find components, services, types, functions and recipes |
| `get_api` | Inputs, outputs, methods, content slots and types |
| `get_recipe` | Complete components for common tasks |
| `validate_usage` | Check the names, values, required inputs and imports of a component or template |
| `validate_flow` | Check the nodes, edges, handles and groups of a Neural Flow graph |

The server reads the API description inside each installed package, so its
answers match your version. If a package is missing or has no description, it
uses its own copy and says so.

`validate_usage` does not replace the Angular compiler, which also finds type
errors.

## Options

- `--project <folder>`: Angular project to read. By default, the current folder.
- `--domains <list>`: `ui`, `flow`, `charts`, `editor` and `mobile`, separated by commas. By default, all.

## Safety

The server only reads files. It does not write files, run commands or use the
network. What it reads goes to the agent that you connected.

## Use from code

```ts
import { validateFlow, validateUsage } from '@neuralangular/mcp';
```

Both functions take manifests as an argument. Each package has its own, such as
`@neuralangular/angular-ui/ai/manifest.json`.

## License

MIT
