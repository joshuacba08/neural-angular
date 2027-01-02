import { styleText } from 'node:util';
import type { Rule, Tree } from '@angular-devkit/schematics';
import { multiselect } from '@clack/prompts';
import { JSONFile } from '@schematics/angular/utility/json-file';
import { PACKAGES } from '../../schematics/src/index.ts';
import { answer, CLI } from './session.ts';

const MCP_PACKAGE = '@neuralangular/mcp';
const SERVER = 'neural-angular';

/** The agents that the CLI sets up, with the file of their MCP servers. */
const AGENTS = {
  claude: { label: 'Claude', servers: '.mcp.json' },
  codex: { label: 'GPT (Codex)', servers: '.codex/config.toml' },
  cursor: { label: 'Cursor', servers: '.cursor/mcp.json' },
  antigravity: { label: 'Antigravity', servers: '.agents/mcp_config.json' },
} as const;

export type AgentId = keyof typeof AGENTS;
export const AGENT_IDS = Object.keys(AGENTS) as AgentId[];

export interface AgentSetup {
  agents: readonly AgentId[];
  /** What Angular recommends to agents. Only for projects without rules. */
  angular: string;
  /** Commands that build and test the app. */
  checks: readonly string[];
}

export function parseAgent(name: string): AgentId {
  const id = AGENT_IDS.find((item) => item === name.trim().toLowerCase());
  if (!id) {
    throw new Error(
      `Unknown agent "${name}". Use one of: ${AGENT_IDS.join(', ')}.`,
    );
  }
  return id;
}

export async function chooseAgents(tree?: Tree): Promise<AgentId[]> {
  return answer<AgentId[]>(
    await multiselect<AgentId>({
      message: `Which AI agents do you use? ${styleText('dim', 'Space to select, Enter to continue')}`,
      required: false,
      initialValues: AGENT_IDS.filter((id) => tree && hasServer(tree, id)),
      options: AGENT_IDS.map((id) => ({
        value: id,
        label: AGENTS[id].label,
        hint: `${id === 'claude' ? 'CLAUDE.md' : 'AGENTS.md'}, ${AGENTS[id].servers}`,
      })),
    }),
  );
}

/** What the person must know the first time that they open an agent. */
export function agentNote(agents: readonly AgentId[]): string {
  const names = agents.map((id) => AGENTS[id].label).join(', ');
  return `${names}: the rules are in AGENTS.md.\nThe first time, trust the project and allow the ${SERVER} MCP server.`;
}

/** Writes the rules of the project and the MCP server for each agent. */
export function setupAgents({ agents, angular, checks }: AgentSetup): Rule {
  return (tree) => {
    // CLAUDE.md may already have the rules of Angular, from ng new.
    const start =
      tree.exists('/AGENTS.md') || tree.exists('/CLAUDE.md') ? '' : angular;
    write(tree, '/AGENTS.md', (text) => withRules(text || start, checks));
    if (agents.includes('claude')) {
      // Claude does not read AGENTS.md, but it follows this import.
      write(tree, '/CLAUDE.md', (text) =>
        /^@(\.\/)?AGENTS\.md\s*$/m.test(text)
          ? text
          : join(text, '@AGENTS.md\n'),
      );
    }
    for (const id of agents) addServer(tree, id);
  };
}

const START = `<!-- ${SERVER}:start -->`;
const END = `<!-- ${SERVER}:end -->`;

/** Adds the rules of Neural Angular, or replaces the ones that it wrote before. */
function withRules(text: string, checks: readonly string[]): string {
  const rules = `${START}

## Neural Angular

The interface of this project uses Neural Angular (\`${PACKAGES.ui.name}\`).

- Use its components before you write your own or add another UI library.
- Do not write its API from memory. Look it up with the \`${SERVER}\` MCP server, or in \`node_modules/@neuralangular/*/ai/manifest.json\`.
- For a new screen, start with \`get_page_blueprint\`. When you finish it, run \`audit_ui\` and fix what it reports.
- Use the \`--n-*\` tokens for colors, spacing, corners and motion, not fixed values.
- To add a package, run \`${CLI} add <name> --yes\`, with charts, flow, editor, scheduler or mobile. Load Charts, Flow, Editor and Scheduler in a lazy route.
- To copy a ready-made screen, run \`${CLI} block <name> --yes\`. \`${CLI} block --list\` shows all of them.
- If something looks wrong in the setup, run \`${CLI} doctor\`.
- If the project has a \`welcome\` folder from the CLI, it is only a start page. Replace it with the app.
- Before you finish, run ${checks.map((check) => `\`${check}\``).join(' and ')}.

${END}`;
  const from = text.indexOf(START);
  const to = text.indexOf(END, from);
  return from >= 0 && to >= 0
    ? text.slice(0, from) + rules + text.slice(to + END.length)
    : join(text, `${rules}\n`);
}

function hasServer(tree: Tree, id: AgentId): boolean {
  const path = AGENTS[id].servers;
  return tree.exists(path) && tree.readText(path).includes(SERVER);
}

function addServer(tree: Tree, id: AgentId): void {
  // It keeps the options that the person has given to the server.
  if (hasServer(tree, id)) return;
  const path = AGENTS[id].servers;
  const server = { command: 'npx', args: ['-y', MCP_PACKAGE] };
  if (path.endsWith('.toml')) {
    write(tree, path, (text) =>
      join(
        text,
        `[mcp_servers.${SERVER}]\ncommand = "${server.command}"\nargs = [${server.args.map((arg) => `"${arg}"`).join(', ')}]\n`,
      ),
    );
  } else if (tree.exists(path) && tree.readText(path).trim()) {
    new JSONFile(tree, path).modify(['mcpServers', SERVER], server);
  } else {
    write(
      tree,
      path,
      () =>
        `${JSON.stringify({ mcpServers: { [SERVER]: server } }, null, 2)}\n`,
    );
  }
}

function join(text: string, addition: string): string {
  return text.trim() ? `${text.trimEnd()}\n\n${addition}` : addition;
}

/** Changes a file, or creates it. A Windows file keeps its line endings. */
function write(
  tree: Tree,
  path: string,
  change: (text: string) => string,
): void {
  const before = tree.exists(path) ? tree.readText(path) : undefined;
  const after = change(before?.replaceAll('\r\n', '\n') ?? '');
  if (before === undefined) tree.create(path, after);
  else {
    tree.overwrite(
      path,
      before.includes('\r\n') ? after.replaceAll('\n', '\r\n') : after,
    );
  }
}
