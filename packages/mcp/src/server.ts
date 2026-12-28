import { McpServer } from '@modelcontextprotocol/server';
import { join } from 'node:path';
import { z } from 'zod';
import { auditUi, formatAuditReport } from './audit-ui.ts';
import {
  describeDesignRules,
  RULE_TOPICS,
  TOKEN_GROUPS,
} from './blueprint-rules.ts';
import {
  designNeuralTheme,
  formatThemeDesign,
  formatThemePresets,
  THEME_PRESETS,
} from './blueprint-theme.ts';
import {
  formatBlueprintCatalog,
  formatPageBlueprint,
  listBlueprints,
  matchBlueprints,
} from './blueprints.ts';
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
const INSTRUCTIONS = `Exact API, design system blueprint and quality inspector for the Neural Angular packages installed in this project.
Do not write Neural Angular code from memory:
- For a new page, screen or feature (Blueprint workflow):
  1. Call get_project_context once to inspect versions, styles, theme, SSR and providers.
  2. Call get_design_rules for token, accessibility, SSR and anti-slop rules.
  3. Call get_page_blueprint for a layout architecture, creative direction and component map (or get_recipe for a compilable component).
  4. Call get_api on each component you will use before writing code.
  5. Call audit_ui (and validate_flow for n-flow graphs) on the finished code and fix every reported error.
- For small edits or lookups:
  1. Call get_project_context once if you have not inspected the project yet.
  2. Find components with search and read their exact API with get_api.
  3. Check the finished code with validate_usage or audit_ui.
- For custom themes: use design_theme to generate WCAG-verified defineNeuralTheme() code.`;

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
        'Setup Expert: versions of Angular and Neural Angular packages in this project, styles, theme/motion config, Tailwind, SSR, routes and providers. Call it once before writing code.',
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => text(describeProject(project, offered())),
  );

  server.registerTool(
    'get_design_rules',
    {
      title: 'Get design & implementation rules',
      description:
        'Rules Enforcer: Neural Angular rules for design tokens (--n-*), visual restraint (anti-AI-slop), layout, required states, accessibility, SSR safety, Angular 22 idioms and motion, plus the --n-* token reference.',
      inputSchema: z.object({
        topics: z
          .array(z.enum(RULE_TOPICS))
          .optional()
          .describe('Specific rule topics to load. Omit to load all rules.'),
        tokenGroups: z
          .array(z.enum(TOKEN_GROUPS))
          .optional()
          .describe(
            'Specific --n-* token groups to list. Included automatically when topics includes "tokens" or is omitted.',
          ),
      }),
      annotations: READ_ONLY,
    },
    async ({ topics, tokenGroups }) =>
      text(describeDesignRules({ topics, tokenGroups })),
  );

  server.registerTool(
    'get_page_blueprint',
    {
      title: 'Get a page blueprint',
      description:
        'Page Architect & Creative Director: returns curated page architectures with creative direction, layout anatomy, verified Neural Angular component map, loading/empty/error states, responsive rules and UX checklist. Leave out id and query to list all blueprints.',
      inputSchema: z.object({
        id: z
          .string()
          .optional()
          .describe(
            'Exact blueprint id from the catalog (e.g. "analytics-dashboard").',
          ),
        query: z
          .string()
          .optional()
          .describe(
            'Describe the page or screen you want to build (e.g. "SaaS analytics dashboard", "AI chat", "settings", "mobile app").',
          ),
        density: z
          .enum(['compact', 'comfortable', 'spacious'])
          .optional()
          .describe(
            'Optional density override for spacing and sizing guidance.',
          ),
        colorScheme: z
          .enum(['dark', 'light'])
          .optional()
          .describe('Optional color scheme for surface and contrast guidance.'),
      }),
      annotations: READ_ONLY,
    },
    async ({ id, query, density, colorScheme }) => {
      const available = listBlueprints(domains);
      if (!id && !query) {
        return text(formatBlueprintCatalog(available));
      }
      if (id) {
        const found = available.find((item) => item.id === id);
        if (!found) {
          return text(
            `There is no blueprint "${id}" for the active domains (${domains.join(', ')}).\n\n${formatBlueprintCatalog(available)}`,
            true,
          );
        }
        return text(formatPageBlueprint(found, { density, colorScheme }));
      }
      const matches = matchBlueprints(query ?? '', domains, 3);
      if (matches.length === 0) {
        return text(
          `No blueprint matched "${query}". Available blueprints:\n\n${formatBlueprintCatalog(available)}`,
        );
      }
      const [top, ...others] = matches;
      const output = [formatPageBlueprint(top, { density, colorScheme })];
      if (others.length > 0) {
        output.push(
          '',
          '## Other Relevant Blueprints',
          ...others.map(
            (item) => `- \`${item.id}\`: ${item.title} — ${item.summary}`,
          ),
        );
      }
      return text(output.join('\n'));
    },
  );

  server.registerTool(
    'design_theme',
    {
      title: 'Design & verify a Neural theme',
      description:
        'Theme Designer: generates a typed defineNeuralTheme() + provideNeuralTheme() setup and derived --n-* CSS custom properties with a WCAG 2.1 contrast audit and accessible color suggestions. Set listPresets=true (or omit all arguments) to browse starter presets.',
      inputSchema: z.object({
        listPresets: z
          .boolean()
          .optional()
          .describe('When true, lists curated starter presets.'),
        preset: z
          .string()
          .optional()
          .describe(
            `Optional curated preset slug (${THEME_PRESETS.map((p) => p.name).join(', ')}).`,
          ),
        name: z
          .string()
          .optional()
          .describe('Theme slug (e.g. "obsidian-emerald").'),
        label: z.string().optional().describe('Human-readable theme label.'),
        colorScheme: z
          .enum(['dark', 'light'])
          .optional()
          .describe('Base color scheme ("dark" or "light").'),
        primary: z
          .string()
          .optional()
          .describe('Primary accent hex color (e.g. "#34d399").'),
        secondary: z
          .string()
          .optional()
          .describe('Secondary accent hex color.'),
        tertiary: z.string().optional().describe('Tertiary accent hex color.'),
        base: z
          .string()
          .optional()
          .describe(
            'Base page background hex color (derives canvas and surface-1..4).',
          ),
        success: z.string().optional().describe('Success semantic hex color.'),
        warning: z.string().optional().describe('Warning semantic hex color.'),
        danger: z.string().optional().describe('Danger semantic hex color.'),
        info: z.string().optional().describe('Info semantic hex color.'),
        radiusMd: z
          .number()
          .min(0)
          .max(24)
          .optional()
          .describe(
            'Medium border radius in px (0..24); derives xs..2xl scale.',
          ),
        motionScheme: z
          .enum(['standard', 'expressive'])
          .optional()
          .describe('Motion physics preset for provideNeuralTheme().'),
      }),
      annotations: READ_ONLY,
    },
    async (args) => {
      const hasDesignParams = Boolean(
        args.preset ||
        args.name ||
        args.primary ||
        args.secondary ||
        args.base ||
        args.colorScheme ||
        args.radiusMd !== undefined ||
        args.motionScheme,
      );
      if (args.listPresets || !hasDesignParams) {
        return text(formatThemePresets());
      }
      if (
        args.preset &&
        !THEME_PRESETS.some((candidate) => candidate.name === args.preset)
      ) {
        return text(
          `Unknown preset "${args.preset}".\n\n${formatThemePresets()}`,
          true,
        );
      }
      try {
        return text(formatThemeDesign(designNeuralTheme(args)));
      } catch (error) {
        return text(
          error instanceof Error ? error.message : String(error),
          true,
        );
      }
    },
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
        'Component Syntax Expert: inputs, outputs, methods, content slots and types of components, directives, services, types or functions.',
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

  server.registerTool(
    'audit_ui',
    {
      title: 'Audit Neural Angular UI',
      description:
        'Quality Inspector: audits a component, template and optional CSS for API/import correctness, hardcoded colors vs --n-* tokens, accessibility (icon-only buttons, img alt, focus ring), SSR safety, Angular 22 idioms and visual restraint, returning an actionable repair list.',
      inputSchema: z.object({
        code: z
          .string()
          .min(1)
          .describe(
            'Component TypeScript (with inline template/styles) or HTML template to audit.',
          ),
        styles: z
          .string()
          .optional()
          .describe(
            'Optional companion CSS/SCSS stylesheet when styles are in a separate file.',
          ),
        strictSsr: z
          .boolean()
          .optional()
          .describe(
            'When true, unguarded browser globals (window, document, localStorage) are reported as errors.',
          ),
      }),
      annotations: READ_ONLY,
    },
    async ({ code, styles, strictSsr }) => {
      const knowledge = everything();
      const report = auditUi(
        code,
        knowledge.map(({ manifest }) => manifest),
        { styles, strictSsr },
      );
      return text(
        formatAuditReport(
          report,
          knowledge.map((entry) => `API: ${describeOrigin(entry)}`),
        ),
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

  registerBlueprintPrompts(server);
  return server;
}

function registerBlueprintPrompts(server: McpServer): void {
  server.registerPrompt(
    'blueprint-page',
    {
      title: 'Build a Neural Angular page (Blueprint workflow)',
      description:
        'Guides the agent through the 6-step Neural Blueprint workflow: project setup inspection, design rules, page architecture, exact API lookup, implementation and quality audit.',
      argsSchema: {
        goal: z
          .string()
          .describe(
            'What page or feature to build (e.g. "SaaS analytics dashboard with KPI cards").',
          ),
        colorScheme: z
          .enum(['dark', 'light'])
          .optional()
          .describe('Target color scheme if specified.'),
        density: z
          .enum(['compact', 'comfortable', 'spacious'])
          .optional()
          .describe('Optional visual density.'),
      },
    },
    ({ goal, colorScheme, density }) => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: [
              `Build the following Neural Angular page: ${goal}`,
              colorScheme ? `Preferred color scheme: ${colorScheme}.` : '',
              density ? `Preferred density: ${density}.` : '',
              '',
              'Follow the Neural Blueprint workflow strictly:',
              '1. Call `get_project_context` to inspect installed Neural Angular packages, styles, theme, SSR and providers.',
              '2. Call `get_design_rules` to load token, accessibility, SSR and anti-slop rules.',
              '3. Call `get_page_blueprint` with a query matching this goal (and inspect related recipes with `get_recipe` if helpful).',
              '4. Call `get_api` for every Neural Angular component/service you plan to use — never guess inputs or selectors.',
              '5. Implement the standalone OnPush Angular component(s) using `--n-*` tokens and all required states (loading, empty, error).',
              '6. Call `audit_ui` (and `validate_flow` if using `n-flow`) on every generated component/template and fix all reported errors before finishing.',
            ]
              .filter(Boolean)
              .join('\n'),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'blueprint-theme',
    {
      title: 'Create a WCAG-verified Neural Angular theme',
      description:
        'Guides the agent to inspect the project theme setup and generate an accessible defineNeuralTheme() configuration.',
      argsSchema: {
        brief: z
          .string()
          .describe(
            'Brand mood, palette idea or preset name (e.g. "warm editorial light theme with copper accent").',
          ),
        colorScheme: z
          .enum(['dark', 'light'])
          .optional()
          .describe('Target color scheme ("dark" or "light").'),
      },
    },
    ({ brief, colorScheme }) => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: [
              `Design a custom Neural Angular theme for: ${brief}`,
              colorScheme ? `Color scheme: ${colorScheme}.` : '',
              '',
              'Steps:',
              '1. Call `get_project_context` to inspect existing theme files and `provideNeuralTheme()` setup.',
              '2. Call `design_theme` (inspecting presets first if helpful) with intentional, domain-appropriate hex colors.',
              '3. If any WCAG 2.1 contrast check warns, adjust the hex values and re-run `design_theme` until all checks pass.',
              '4. Wire the resulting `defineNeuralTheme()` definition into `provideNeuralTheme()` cleanly without hardcoding raw colors in components.',
            ]
              .filter(Boolean)
              .join('\n'),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'blueprint-audit',
    {
      title: 'Audit existing Neural Angular UI',
      description:
        'Audits components, templates and styles with audit_ui and produces concrete fixes.',
      argsSchema: {
        target: z
          .string()
          .optional()
          .describe('File path or component name to audit.'),
      },
    },
    ({ target }) => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: [
              target
                ? `Audit the Neural Angular UI in ${target}.`
                : 'Audit the Neural Angular components in this workspace.',
              '',
              'Steps:',
              '1. Call `get_project_context` to check whether SSR is enabled and which package versions are installed.',
              '2. Call `audit_ui` on each target component (passing its companion CSS in `styles` and setting `strictSsr: true` when SSR is enabled).',
              '3. For any API error, call `get_api` to verify the exact signature.',
              '4. Fix every reported error and address recommended token, accessibility, SSR and design warnings, then re-run `audit_ui` until clean.',
            ].join('\n'),
          },
        },
      ],
    }),
  );
}

function text(value: string, isError = false) {
  return {
    content: [{ type: 'text' as const, text: value }],
    ...(isError ? { isError } : {}),
  };
}
