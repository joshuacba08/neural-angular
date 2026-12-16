import { McpServer } from '@modelcontextprotocol/server';
import { join } from 'node:path';
import { z } from 'zod';
import { describeApi } from './format.ts';
import {
  describeOrigin,
  DOMAINS,
  loadKnowledge,
  readJson,
  type Domain,
} from './knowledge.ts';
import { describeProject } from './project.ts';
import { listRecipes, recipeCode } from './recipes.ts';
import { search, suggestNames } from './search.ts';
import { validateFlow } from './validate-flow.ts';
import { validateUsage } from './validate-usage.ts';

export interface NeuralMcpOptions {
  /** Folder of the Angular project. */
  project: string;
  /** Domains to offer. All of them by default. */
  domains?: readonly Domain[];
}

const READ_ONLY = { readOnlyHint: true, openWorldHint: false };
const INSTRUCTIONS = `Exact API of the Neural Angular packages installed in this project.
Do not write Neural Angular code from memory:
1. Call get_project_context once to see versions, styles and providers.
2. Find components with search, and complete solutions with get_recipe.
3. Read the API with get_api before using a component.
4. Check the finished code with validate_usage.`;

/** Creates the server. It only reads files and never writes or runs anything. */
export function createNeuralMcpServer({
  project,
  domains = DOMAINS,
}: NeuralMcpOptions): McpServer {
  const version =
    readJson<{ version: string }>(join(import.meta.dirname, '../package.json'))
      ?.version ?? '0.0.0';
  const server = new McpServer(
    { name: 'neural-angular', version },
    { instructions: INSTRUCTIONS },
  );
  // Read on every call, so upgrading a package needs no restart.
  const everything = () =>
    DOMAINS.map((domain) => loadKnowledge(domain, project));
  const offered = () =>
    everything().filter(({ domain }) => domains.includes(domain));

  server.registerTool(
    'get_project_context',
    {
      title: 'Get project context',
      description:
        'Versions of Angular and the Neural Angular packages in this project, and whether their styles and providers are set up. Call it once, before writing code.',
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => text(describeProject(project, offered())),
  );

  server.registerTool(
    'search',
    {
      title: 'Search Neural Angular',
      description:
        'Finds components, directives, services, types, functions and recipes by what they do. Write the query in English, such as "file upload" or "streaming chat".',
      inputSchema: z.object({
        query: z.string().min(1).describe('What you need, in a few words.'),
        limit: z.number().int().min(1).max(50).default(10),
      }),
      annotations: READ_ONLY,
    },
    async ({ query, limit }) => {
      const results = search(query, offered(), listRecipes(domains), limit);
      if (results.length === 0) {
        return text(`Nothing matches "${query}". Try other words, in English.`);
      }
      return text(
        results
          .map(
            ({ name, kind, domain, description, experimental }) =>
              `- ${name} (${kind}, ${domain}${experimental ? ', experimental' : ''}): ${description}`,
          )
          .join('\n'),
      );
    },
  );

  server.registerTool(
    'get_api',
    {
      title: 'Get an API',
      description:
        'Inputs, outputs, methods, content slots and types of components, directives, services, types or functions.',
      inputSchema: z.object({
        names: z
          .array(z.string().min(1))
          .min(1)
          .max(10)
          .describe(
            'Exported names or selectors, such as "NTable" or "n-flow".',
          ),
      }),
      annotations: READ_ONLY,
    },
    async ({ names }) => {
      const knowledge = offered();
      const found = names.map((name) => ({
        name,
        api: describeApi(name, knowledge),
      }));
      return text(
        found
          .map(({ name, api }) => {
            if (api) return api;
            const similar = suggestNames(name, knowledge);
            return `"${name}" does not exist.${similar.length > 0 ? ` Similar names: ${similar.join(', ')}.` : ''}`;
          })
          .join('\n\n---\n\n'),
        found.every(({ api }) => !api),
      );
    },
  );

  server.registerTool(
    'get_recipe',
    {
      title: 'Get a recipe',
      description:
        'Complete components for common tasks, checked against the API. Leave out the id to list them.',
      inputSchema: z.object({
        id: z.string().optional().describe('Id from the list of recipes.'),
      }),
      annotations: READ_ONLY,
    },
    async ({ id }) => {
      const recipes = listRecipes(domains);
      const list = recipes
        .map(
          (recipe) => `- ${recipe.id}: ${recipe.title}. ${recipe.description}`,
        )
        .join('\n');
      if (!id) return text(list);
      const recipe = recipes.find((candidate) => candidate.id === id);
      if (!recipe) {
        return text(`There is no recipe "${id}". Recipes:\n${list}`, true);
      }
      return text(
        [
          `# ${recipe.title}`,
          recipe.description,
          '',
          '## Setup',
          ...recipe.setup.map((step) => `- ${step}`),
          '',
          '```ts',
          recipeCode(recipe),
          '```',
        ].join('\n'),
      );
    },
  );

  server.registerTool(
    'validate_usage',
    {
      title: 'Check Neural Angular code',
      description:
        'Checks a component or template against the installed API: names, inputs, outputs, allowed values, required inputs and imports. Call it on the code you wrote. It does not replace the Angular compiler.',
      inputSchema: z.object({
        code: z
          .string()
          .min(1)
          .describe(
            'A component with its inline template and imports, or only a template. If the template is in its own file, send each file in its own call.',
          ),
      }),
      annotations: READ_ONLY,
    },
    async ({ code }) => {
      // Uses every domain: a template may mix packages that are not offered.
      const knowledge = everything();
      const { problems, templates } = validateUsage(
        code,
        knowledge.map(({ manifest }) => manifest),
      );
      return text(
        [
          problems.length === 0
            ? 'No problems found.'
            : `${problems.length} problem(s):`,
          ...problems.map((problem) => `- ${problem}`),
          templates === 0
            ? 'No template was found, so only the imports were checked. Send the HTML file in another call.'
            : `Templates checked: ${templates}.`,
          ...knowledge.map((entry) => `API: ${describeOrigin(entry)}`),
        ].join('\n'),
      );
    },
  );

  if (domains.includes('flow')) {
    server.registerTool(
      'validate_flow',
      {
        title: 'Check a flow graph',
        description:
          'Checks the nodes and edges of an n-flow graph: ids, missing nodes, handles, parents and allowed values. Use it on any graph that you write or generate.',
        inputSchema: z.object({
          nodes: z.array(z.looseObject({})).describe('NFlowNode[]'),
          edges: z.array(z.looseObject({})).describe('NFlowEdge[]'),
          nodeTypes: z
            .record(
              z.string(),
              z.object({
                sources: z.array(z.string().nullable()).optional(),
                targets: z.array(z.string().nullable()).optional(),
              }),
            )
            .optional()
            .describe(
              'Your own node types and the ids of their handles, such as {"agent": {"sources": ["out"], "targets": ["in"]}}. Use null for a handle without an id.',
            ),
          allowSelfConnections: z.boolean().optional(),
        }),
        annotations: READ_ONLY,
      },
      async (graph) => {
        const { manifest } = loadKnowledge('flow', project);
        const { errors, warnings } = validateFlow(graph, manifest);
        if (errors.length + warnings.length === 0) {
          return text(
            `No problems found. Nodes: ${graph.nodes.length}. Edges: ${graph.edges.length}.`,
          );
        }
        return text(
          [
            ...errors.map((error) => `- Error: ${error}`),
            ...warnings.map((warning) => `- Warning: ${warning}`),
          ].join('\n'),
        );
      },
    );
  }
  return server;
}

function text(value: string, isError = false) {
  return {
    content: [{ type: 'text' as const, text: value }],
    ...(isError ? { isError } : {}),
  };
}
