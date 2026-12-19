import { blocks } from './blocks';

export interface NavDestination {
  href: string;
  label: string;
  shortLabel: string;
  icon: string;
  summary: string;
  external?: boolean;
  matchPrefixes?: string[];
}

export interface DocsTreeItem {
  label: string;
  href: string;
  badge?: string;
  badgeTone?: 'new' | 'updated';
  external?: boolean;
}

export interface DocsTreeGroup {
  title: string;
  items: DocsTreeItem[];
}

export interface SearchItem {
  title: string;
  category: 'Guide' | 'Foundations' | 'Component' | 'API & CLI' | 'Storybook';
  description: string;
  href: string;
  keywords: string;
  external?: boolean;
}

export interface ShowcaseCapture {
  id: string;
  src: string;
  alt: string;
  title: string;
  tag: string;
  caption: string;
  href: string;
  cta: string;
}

export const siteConfig = {
  brand: 'Neural Angular',
  tagline: 'The AI-era Angular frontend ecosystem: Node Flows, AI UI, Security & SSR',
  packageName: '@neuralangular/angular-ui',
  ssrPackageName: '@neuralangular/angular-ssr',
  adaptersPackageName: '@neuralangular/angular-adapters',
  flowPackageName: '@neuralangular/angular-flow',
  chartsPackageName: '@neuralangular/angular-charts',
  editorPackageName: '@neuralangular/angular-editor',
  domain: 'neuralangular.oroyajs.com',
  siteUrl:
    import.meta.env.PUBLIC_SITE_URL ?? 'https://neuralangular.oroyajs.com',
  storybookUrl:
    import.meta.env.PUBLIC_STORYBOOK_URL ??
    'https://docs.neuralangular.oroyajs.com/',
  npmUiUrl:
    import.meta.env.PUBLIC_NPM_PACKAGE_URL ??
    'https://www.npmjs.com/package/@neuralangular/angular-ui',
  npmSsrUrl:
    import.meta.env.PUBLIC_NPM_SSR_URL ??
    'https://www.npmjs.com/package/@neuralangular/angular-ssr',
  npmAdaptersUrl:
    import.meta.env.PUBLIC_NPM_ADAPTERS_URL ??
    'https://www.npmjs.com/package/@neuralangular/angular-adapters',
  npmFlowUrl:
    import.meta.env.PUBLIC_NPM_FLOW_URL ??
    'https://www.npmjs.com/package/@neuralangular/angular-flow',
  npmChartsUrl:
    import.meta.env.PUBLIC_NPM_CHARTS_URL ??
    'https://www.npmjs.com/package/@neuralangular/angular-charts',
  githubUrl:
    import.meta.env.PUBLIC_GITHUB_URL ??
    'https://github.com/joshuacba08/neural-angular',
  heroDescription:
    'The Angular-native ecosystem for the AI-era frontend: magnetic node-based workflow builders, Gemini-style AI chat and prompt workspaces, enterprise dashboards, canary-verified SSR, and dark-first UI.',
  navLinks: [
    {
      href: '/get-started',
      label: 'Docs',
      shortLabel: 'Docs',
      icon: 'file-text',
      summary: 'Guides for SSR Core, Security, Vercel Adapters, and UI System',
      matchPrefixes: ['/get-started', '/ssr', '/security', '/vercel', '/ui', '/mcp'],
    },
    {
      href: '/foundations',
      label: 'Foundations',
      shortLabel: 'Found.',
      icon: 'swatch-book',
      summary: 'Color palette, dark/light theme, typography, spacing, rounded radii, elevation, glows, utilities, and --n-* tokens',
      matchPrefixes: ['/foundations'],
    },
    {
      href: '/components',
      label: 'Components',
      shortLabel: 'UI',
      icon: 'layout-grid',
      summary: 'Visual catalog, specs, guidelines, and accessibility for Angular 22 UI components',
      matchPrefixes: ['/components'],
    },
    {
      href: '/blocks',
      label: 'Blocks',
      shortLabel: 'Blocks',
      icon: 'blocks',
      summary: 'Complete Angular workflows with interactive previews and integration contracts',
      matchPrefixes: ['/blocks'],
    },
    {
      href: '/flow',
      label: 'Flow',
      shortLabel: 'Flow',
      icon: 'git-branch',
      summary: 'Angular-native node-based workflow engine for AI agents, automations, prompt chains, and generative media pipelines',
      matchPrefixes: ['/flow'],
    },
    {
      href: '/charts',
      label: 'Charts',
      shortLabel: 'Charts',
      icon: 'bar-chart-3',
      summary: 'Unified Angular charting system powered by ECharts 6 with dual SVG & Canvas rendering, Signals compound API, and 14 chart families',
      matchPrefixes: ['/charts'],
    },
    {
      href: '/editor',
      label: 'Editor',
      shortLabel: 'Editor',
      icon: 'pen-tool',
      summary: 'Typora-fluid + Notion-modular Angular 22 rich text & Markdown editor powered by Tiptap v3 (ProseMirror) and Signals',
      matchPrefixes: ['/editor'],
    },
    {
      href: '/mobile',
      label: 'Mobile',
      shortLabel: 'Mobile',
      icon: 'smartphone',
      summary: 'Mobile web and Android apps with Angular: screen components, safe areas, touch sizes, and Capacitor',
      matchPrefixes: ['/mobile'],
    },
    {
      href: '/playground',
      label: 'Playground',
      shortLabel: 'IDE',
      icon: 'flask-conical',
      summary: 'Interactive Monaco IDE with live UI preview, --n-* token editing, Vercel SSR simulator & Canary T1–T14 lab',
      matchPrefixes: ['/playground', '/tutorials'],
    },
    {
      href:
        import.meta.env.PUBLIC_STORYBOOK_URL ??
        'https://docs.neuralangular.oroyajs.com/',
      label: 'Storybook',
      shortLabel: 'Storybook',
      icon: 'book-open',
      summary: 'Interactive UI Storybook component canvas & ArgTypes',
      external: true,
    },
  ] satisfies NavDestination[],
};

export const docsSidebarGroups: DocsTreeGroup[] = [
  {
    title: 'Introduction',
    items: [
      { label: 'Get Started', href: '/get-started' },
      { label: 'Version Matrix', href: '/get-started#compatibility' },
      { label: 'Package Boundaries', href: '/get-started#boundaries' },
    ],
  },
  {
    title: 'Core Guides',
    items: [
      { label: 'SSR & Hybrid Routing', href: '/ssr', badge: 'v0.3', badgeTone: 'updated' },
      { label: 'Multi-Domain & Locales', href: '/ssr#domains-locales', badge: 'New', badgeTone: 'new' },
      { label: 'Cache Policies & ETags', href: '/ssr#cache-policies' },
      { label: 'Security Model', href: '/security', badge: 'T1–T14', badgeTone: 'updated' },
      { label: 'Hardened API Routes', href: '/security#api-routes' },
      { label: 'Canary Verify CLI', href: '/security#neural-verify', badge: 'New', badgeTone: 'new' },
      { label: 'Vercel Build Output v3', href: '/vercel', badge: 'v0.2', badgeTone: 'updated' },
      { label: 'Localized CDN Caching', href: '/vercel#multi-domain' },
    ],
  },
  {
    title: 'AI Agents',
    items: [
      { label: 'MCP Server', href: '/mcp', badge: 'New', badgeTone: 'new' },
      { label: 'MCP Tools', href: '/mcp#tools' },
      { label: 'Recipes', href: '/mcp#recipes' },
    ],
  },
  {
    title: 'Workflow Engine',
    items: [
      { label: 'Neural Flow Hub', href: '/flow', badge: 'v0.8.0', badgeTone: 'new' },
      { label: 'Quick Start', href: '/flow/learn' },
      { label: 'Custom Angular Nodes', href: '/flow/custom-nodes' },
      { label: 'Paths & Magnetic Handles', href: '/flow/paths-handles' },
      { label: 'High-Scale (5k+ Nodes)', href: '/flow/performance' },
      { label: 'Execution & AI-Native', href: '/flow/execution' },
      { label: 'Collab, Export & A11y', href: '/flow/collab-export' },
      { label: 'Visual Editing & Subflows', href: '/flow/subflows' },
      { label: 'Triggers & Integrations', href: '/flow/integrations' },
      { label: 'Executable Code Nodes', href: '/flow/code-nodes', badge: 'v0.8.0', badgeTone: 'new' },
      { label: 'API Reference', href: '/flow/reference' },
      { label: 'AI & Media Examples', href: '/flow/examples' },
      { label: 'Roadmap (0.0.1 → 1.0.0)', href: '/flow/roadmap', badge: 'v1.0', badgeTone: 'updated' },
    ],
  },
  {
    title: 'Mobile Apps',
    items: [
      { label: 'Neural Mobile', href: '/mobile', badge: 'New', badgeTone: 'new' },
      { label: 'Starter App', href: '/mobile/starter' },
      { label: 'Quick Start', href: '/mobile/get-started' },
      { label: 'Screen Components', href: '/mobile/screens' },
      { label: 'Safe Areas & Touch', href: '/mobile/safe-areas-touch' },
      { label: 'Android with Capacitor', href: '/mobile/capacitor' },
      { label: 'Release on Android', href: '/mobile/release' },
    ],
  },
  {
    title: 'UI & Design System',
    items: [
      { label: 'UI System Overview', href: '/ui', badge: 'v0.2', badgeTone: 'updated' },
      { label: 'Foundations & Utilities', href: '/foundations', badge: 'New', badgeTone: 'new' },
      { label: 'Tokens Explorer (--n-*)', href: '/foundations/tokens' },
      { label: 'Reactive Forms (27)', href: '/ui#reactive-forms' },
      {
        label: 'Component Storybook',
        href:
          import.meta.env.PUBLIC_STORYBOOK_URL ??
          'https://docs.neuralangular.oroyajs.com/',
        external: true,
      },
    ],
  },
  {
    title: 'Interactive & Learn',
    items: [
      { label: 'Monaco IDE Playground', href: '/playground', badge: 'IDE', badgeTone: 'new' },
      { label: 'Guided Tutorials', href: '/tutorials' },
      { label: 'Localized Vercel SSR', href: '/playground?track=vercel-ssr' },
      { label: 'Security Lab (T1–T14)', href: '/playground?track=security-lab' },
    ],
  },
];

export const showcaseCaptures: ShowcaseCapture[] = [
  {
    id: 'prod-studio',
    src: '/screenshots/final-v3.png',
    alt: 'Production AI video workspace built with Neural Angular UI',
    title: 'Production AI Studio Shell',
    tag: 'Production App · Angular UI',
    caption:
      'Dark-first split-view workspace combining image comparison, AI model cards, enhancement sliders, live VRAM metrics, and timeline controls.',
    href: '/ui',
    cta: 'Explore UI System',
  },
  {
    id: 'comp-command-menu',
    src: '/screenshots/components/command-menu.png',
    alt: 'NCommandPalette interactive command palette rendered in Angular 22',
    title: 'Command Palette & Keyboard Navigation',
    tag: 'Components · NCommandPalette',
    caption:
      'Keyboard-first command palette with instant search, grouped actions, shortcut badges, and CDK overlay focus management.',
    href: '/components/command-menu',
    cta: 'Inspect Command Menu',
  },
  {
    id: 'comp-light-cards',
    src: '/screenshots/components-light/card.png',
    alt: 'NCard variants rendered in Neural Angular built-in light theme',
    title: 'Built-In Light & Dark Token Themes',
    tag: 'Foundations · Dark & Light',
    caption:
      'Public --n-* tokens power crisp dark and daylight surfaces out of the box—complete with WCAG-tuned accents, elevations, and scoped theme regions.',
    href: '/foundations/theme',
    cta: 'Explore Themes',
  },
  {
    id: 'comp-ai-pipeline',
    src: '/screenshots/components/ai-pipeline.png',
    alt: 'NAIPipeline vertical step inspector rendered in Angular 22',
    title: 'AI Pipeline & App Patterns',
    tag: 'App Patterns · NAIPipeline',
    caption:
      'Multi-step AI processing timelines, job cards, prompt inputs, streaming text, and voice orbs tailored for real AI apps.',
    href: '/components/ai-pipeline',
    cta: 'Inspect AI Pipeline',
  },
  {
    id: 'prod-exports',
    src: '/screenshots/exports-actions.png',
    alt: 'Export History data table screen built with Neural Angular',
    title: 'Dense Data Tables & Shell Navigation',
    tag: 'Data Display · Production Screen',
    caption:
      'Clean tabular hierarchy, inline action controls, and persistent telemetry cards engineered for dashboards and admin panels.',
    href: '/components/table',
    cta: 'Inspect Table',
  },
  {
    id: 'comp-light-datepicker',
    src: '/screenshots/components-light/datepicker.png',
    alt: 'NDatePicker range selection rendered in Neural Angular light theme',
    title: 'Reactive Forms & Date Range Pickers',
    tag: 'Light Theme · NDatePicker',
    caption:
      'Accessible ControlValueAccessor form controls styled cleanly across dark and built-in light palettes.',
    href: '/components/datepicker',
    cta: 'Inspect DatePicker',
  },
  {
    id: 'comp-light-dialog',
    src: '/screenshots/components-light/dialog.png',
    alt: 'NDialog modal surface rendered in Neural Angular light theme',
    title: 'CDK-Backed Overlays & Dialogs',
    tag: 'Light Theme · NDialog',
    caption:
      'Accessible modals, drawers, bottom sheets, and popovers with calibrated backdrop blur and smooth transitions.',
    href: '/components/dialog',
    cta: 'Inspect Dialog',
  },
  {
    id: 'comp-light-fileupload',
    src: '/screenshots/components-light/file-upload.png',
    alt: 'NFileUpload dropzone and transfer progress rendered in Neural Angular light theme',
    title: 'Media Upload & Progress Pipelines',
    tag: 'Light Theme · NFileUpload',
    caption:
      'Dropzone validation, quota progress tracking, and per-file upload states ready for enterprise workflows.',
    href: '/components/file-upload',
    cta: 'Inspect File Upload',
  },
  {
    id: 'prod-inspector',
    src: '/screenshots/pipeline-compact.png',
    alt: 'Compact inspector panel and split-view preview built with Neural Angular',
    title: 'Split-View Inspector & Controls',
    tag: 'Layout & Forms · Reactive Controls',
    caption:
      'Native-backed checkboxes, switches, sliders, and collapsible inspector sections that hydrate cleanly under Angular SSR.',
    href: '/ssr',
    cta: 'Explore SSR Core',
  },
];

export const searchIndex: SearchItem[] = [
  ...blocks.filter(block => block.path !== 'forms').map(block => ({
    title: block.title,
    category: 'Guide' as const,
    description: block.description,
    href: '/blocks/application/' + block.path + '/' + block.slug,
    keywords: ['blocks', block.group, block.pattern, block.slug].join(' '),
  })),
  {
    title: 'Blocks',
    category: 'Guide',
    description: 'Explore complete workflows, source code, and integration contracts.',
    href: '/blocks',
    keywords: 'blocks patrones architecture Angular application UI marketing ecommerce',
  },
  {
    title: 'Sign in — Credential Gateway',
    category: 'Guide',
    description: 'Try sign in, credential rejection, and password recovery.',
    href: '/blocks/application/forms/sign-in',
    keywords: 'auth login sign in iniciar sesión reactive forms recovery',
  },
  {
    title: 'Sign up — Guided Onboarding',
    category: 'Guide',
    description: 'Try registration, account conflict, and email confirmation.',
    href: '/blocks/application/forms/sign-up',
    keywords: 'auth registration signup registro onboarding wizard reactive forms',
  },
  {
    title: 'Neural Editor — Typora + Notion Rich Text Studio',
    category: 'Guide',
    description: 'Typora-fluid Markdown & Notion-modular block editor for Angular 22 powered by Tiptap v3 (ProseMirror), Signals, Slash Menu, Bubble Menu, Outline TOC, and Focus Mode.',
    href: '/editor',
    keywords: 'editor text editor rich text markdown typora notion tiptap prosemirror slash menu bubble menu focus mode outline',
  },
  {
    title: 'Neural Editor — Setup, Compound Parts & Extensions',
    category: 'API & CLI',
    description: 'Install @neuralangular/angular-editor, configure provideNeuralEditor(), compose <n-editor-root> parts, and register custom ProseMirror extensions.',
    href: '/editor/setup',
    keywords: 'editor setup install provideNeuralEditor n-editor n-editor-root callout slash commands markdown',
  },
  {
    title: 'Neural Flow — Overview & Interactive Showcase',
    category: 'Guide',
    description: 'Angular-native node-based workflow engine for AI agents, prompt chains, automations, and generative media pipelines.',
    href: '/flow',
    keywords: 'flow workflow node graph diagram ai agents automation generative media canvas signals',
  },
  {
    title: 'Neural Flow — Quick Start & Learn',
    category: 'Guide',
    description: 'Install @neuralangular/angular-flow, configure [(nodes)]/[(edges)], and build your first interactive canvas.',
    href: '/flow/learn',
    keywords: 'flow quick start learn install setup nodes edges viewport shortcuts',
  },
  {
    title: 'Neural Flow — Custom Angular Nodes',
    category: 'Guide',
    description: 'Build interactive Angular 22 standalone nodes with injectNFlowNode(), nFlowNodeTemplate, and @neuralangular/angular-ui components.',
    href: '/flow/custom-nodes',
    keywords: 'custom nodes nodeTypes injectNFlowNode nFlowNodeTemplate nodrag forms buttons cards',
  },
  {
    title: 'Neural Flow — Paths, Handles & Magnetic Snapping',
    category: 'API & CLI',
    description: '6 SVG path engines (bezier, smoothstep, step, straight, simplebezier, and A* smart routing), editable waypoints, magnetic connectionRadius, typed ports, and pulse animations.',
    href: '/flow/paths-handles',
    keywords: 'magnetic snap connectionRadius isValidConnection bezier smoothstep step straight smart waypoints animateMotion pulse handle',
  },
  {
    title: 'Neural Flow — High-Scale Performance (5,000+ Nodes)',
    category: 'Guide',
    description: 'Quadtree spatial index, viewport virtualization/culling, automatic zoom Level-of-Detail (LOD), and hybrid HTML5 Canvas edge layer.',
    href: '/flow/performance',
    keywords: 'performance 5000 nodes quadtree spatial index virtualization culling lod level of detail canvas edges benchmark',
  },
  {
    title: 'Neural Flow — Execution Telemetry, Replay & Visual Diff',
    category: 'Guide',
    description: 'Live execution telemetry overlays (latency, tokens, cost), Time-Travel Execution Replay (<n-flow-execution-bar>), Payload Inspector (<n-flow-payload-inspector>), and Visual Graph Diff.',
    href: '/flow/execution',
    keywords: 'execution telemetry latency tokens replay time travel scrubber payload inspector visual diff graph diff ai native',
  },
  {
    title: 'Neural Flow — Quick-Add, Multiplayer Collab, Export & A11y',
    category: 'Guide',
    description: 'Built-in <n-flow-quick-add> Command Palette (Ctrl+K), multiplayer presence cursors, bidirectional Mermaid & standalone SVG export, and WCAG 2.2 AA keyboard navigation.',
    href: '/flow/collab-export',
    keywords: 'quick add command palette ctrl+k collab multiplayer cursors crdt broadcastchannel mermaid svg export json schema wcag a11y keyboard',
  },
  {
    title: 'Neural Flow — Visual Editing & Reusable Subflows (v0.6.0)',
    category: 'Guide',
    description: 'Insert nodes onto wires, reconnect neighbors after deletion, rearrange branches keeping pinned nodes fixed, and extract/reuse subflows with named inputs and outputs.',
    href: '/flow/subflows',
    keywords: 'visual editing insert node on wire heal delete reconnect neighbors pinned rearrange branch reusable subflow extract approval undo',
  },
  {
    title: 'Neural Flow — Triggers & Integrations (v0.7.0)',
    category: 'Guide',
    description: 'Schedule, webhook, and event triggers, HTTP field mapping with live sample previews, host-resolved named credentials, retry policies, and idempotent deduplication.',
    href: '/flow/integrations',
    keywords: 'triggers webhook schedule event http integration field mapping credentials secrets retry deduplication idempotent crm order',
  },
  {
    title: 'Neural Flow — Executable Code Nodes (v0.8.0)',
    category: 'Guide',
    description: 'Versioned JavaScript/TypeScript code modules with typed inputs/outputs, independent fixture tests, immutable version pinning, cross-flow reuse, and host sandbox limits.',
    href: '/flow/code-nodes',
    keywords: 'code nodes executable typescript javascript module version pin fixture tests sandbox timeout memory network isolate pricing',
  },
  {
    title: 'Neural Flow — API Reference & Core Math',
    category: 'API & CLI',
    description: 'Complete reference for <n-flow>, <n-flow-handle>, <n-flow-background>, <n-flow-controls>, <n-flow-minimap>, NFlowStore, and @neuralangular/angular-flow/core.',
    href: '/flow/reference',
    keywords: 'api reference n-flow n-flow-handle minimap controls panel store core math',
  },
  {
    title: 'Neural Flow — AI Agents & Generative Media Examples',
    category: 'Guide',
    description: 'Production-inspired workflow blueprints: AI Agent Orchestrator, Prompt Refinement Chain, and Generative Media Studio.',
    href: '/flow/examples',
    keywords: 'examples use cases ai agents prompt refinement generative media automation workflow',
  },
  {
    title: 'Neural Flow — Roadmap (v0.0.1 → v1.0.0)',
    category: 'Guide',
    description: 'Milestone roadmap from MVP v0.0.1 to v1.0.0: alignment helper lines, undo/redo, subflows, ELK/Dagre auto-layout, Quadtree LOD, typed ports, and live execution replay.',
    href: '/flow/roadmap',
    keywords: 'roadmap flow undo redo helper lines subflows elk dagre quadtree typed ports execution replay',
  },
  {
    title: 'Monaco IDE Playground',
    category: 'Guide',
    description: 'Modern 3-pane Monaco IDE with TypeScript IntelliSense, live @neuralangular/angular-ui preview, SSR header simulator, and T1–T14 Security Lab.',
    href: '/playground',
    keywords: 'playground monaco ide editor live preview install ui theme tokens ssr vercel canary security lab',
  },
  {
    title: 'Components Catalog (61 UI Components)',
    category: 'Guide',
    description: 'Overview, Specs, Guidelines, and Accessibility across Actions, Forms, Overlay (7), Messages (2), Panel (10), Menu (9), Misc (20), Communication, and AI & Data.',
    href: '/components',
    keywords: 'components catalog button card accordion divider fieldset panel scrollarea splitter stepper tabs toolbar breadcrumb command menu context dock megamenu menubar sidebar tieredmenu animateonscroll autofocus avatar badge bind blockui chip classnames fluid focustrap inplace metergroup progressbar progressspinner ripple scrolltop skeleton styleclass tag terminal checkbox radio select confirm dialog popup drawer dynamic popover tooltip message toast alert table ai pipeline',
  },
  {
    title: 'Message (NMessage)',
    category: 'Guide',
    description: 'Inline contextual messages with 6 severities, filled/outlined/simple variants, form validation, closable exit animations, and auto-dismiss life.',
    href: '/components/message',
    keywords: 'message n-message inline validation severity outlined simple closable life',
  },
  {
    title: 'Toast (NToastComponent & NMessageService)',
    category: 'Guide',
    description: 'Floating notification stack with 7 viewport positions, directional animations, sticky alerts, batch addAll(), and imperative NToastService.',
    href: '/components/toast',
    keywords: 'toast n-toast notification nmessageservice ntoastservice sticky position snackbar',
  },
  {
    title: 'Interactive Playground & Tutorials',
    category: 'Guide',
    description: 'Live SSR/CDN simulator, neural-verify threat lab, --n-* token studio, and step-by-step guides.',
    href: '/tutorials',
    keywords: 'playground tutorials learn simulator interactive lab ssr security tokens hands-on',
  },
  {
    title: 'Get Started Hub',
    category: 'Guide',
    description: 'Pick an adoption track: SSR + Vercel, Security + APIs, or UI Design System.',
    href: '/get-started',
    keywords: 'install setup start requirements angular 21 22 node pnpm',
  },
  {
    title: 'SSR Core & Typed Routing',
    category: 'Guide',
    description: 'defineNeuralServerRoutes, provideNeuralHydration, Transfer Cache, and multi-domain locales.',
    href: '/ssr',
    keywords: 'ssr routing hydration transfer cache accept-language domain i18n etag',
  },
  {
    title: 'Security Model & Canary Verify',
    category: 'Guide',
    description: 'Server-only secrets, hardened API routes, Upstash/Redis rate limits, and 14 threats (T1–T14).',
    href: '/security',
    keywords: 'security secrets csrf rate limit redis upstash canary scan verify t1 t14',
  },
  {
    title: 'Vercel Build Output API v3',
    category: 'Guide',
    description: 'Deploy Angular 22 SSR to Vercel Node 22/24/26 Functions with localized CDN caching.',
    href: '/vercel',
    keywords: 'vercel deploy build output api v3 cdn cache vary host x-forwarded-host',
  },
  {
    title: 'UI System, Sandbox & --n-* Tokens',
    category: 'Guide',
    description: 'Standalone Angular 22 components, 27 Reactive Forms controls, interactive preview, and CSS tokens.',
    href: '/ui',
    keywords: 'ui components tokens dark mode light mode reactive forms checkbox radio button card',
  },
  {
    title: 'defineNeuralServerEnv & NeuralSecret',
    category: 'API & CLI',
    description: 'Startup env validation with WeakMap-backed [redacted] secrets and browser throw guard.',
    href: '/security#server-secrets',
    keywords: 'env secret redacted openai api key server-only',
  },
  {
    title: 'defineNeuralApiRoute & toNeuralNodeHandler',
    category: 'API & CLI',
    description: 'Same-origin CSRF guard, JSON-only 415, streaming body limits 413, timeouts 504, and rate limiting.',
    href: '/security#api-routes',
    keywords: 'api route express node handler csrf body limit timeout 403 413 429 504',
  },
  {
    title: 'neural-verify (Canary Security CLI)',
    category: 'API & CLI',
    description: 'Boots your compiled app with fake canary secrets to prove zero leaks across bundles, HTML, APIs, and logs.',
    href: '/security#neural-verify',
    keywords: 'cli neural-verify strict canary neural.verify.json leak',
  },
  {
    title: 'neural-vercel-build & neural-secret-scan',
    category: 'API & CLI',
    description: 'Emits .vercel/output v3 and scans browser/ output for secrets before publishing.',
    href: '/vercel#quick-deploy',
    keywords: 'cli neural-vercel-build neural-secret-scan nodejs22 nodejs24 nodejs26',
  },
  {
    title: 'defineNeuralRequestDomains',
    category: 'API & CLI',
    description: 'Multi-domain host allowlist, canonical origins, and Accept-Language quality-weight negotiation.',
    href: '/ssr#domains-locales',
    keywords: 'domains locales i18n accept-language canonical origin multi-tenant',
  },
  {
    title: 'Storybook — Ecosystem & SSR',
    category: 'Storybook',
    description: 'Interactive Storybook overview connecting UI 0.3.0 to SSR 0.3.0 and Adapters 0.2.0.',
    href: `${siteConfig.storybookUrl}?path=/docs/getting-started-ecosystem-ssr--docs`,
    keywords: 'storybook ecosystem ssr docs',
    external: true,
  },
  {
    title: 'Storybook — Reactive Forms (27 Controls)',
    category: 'Storybook',
    description: 'ControlValueAccessor guide including NCheckbox, NRadioGroup, NSelect, and NDatePicker.',
    href: `${siteConfig.storybookUrl}?path=/docs/getting-started-reactive-forms--docs`,
    keywords: 'storybook reactive forms formcontrol checkbox radio select datepicker',
    external: true,
  },
  {
    title: 'Storybook — Foundation Tokens',
    category: 'Storybook',
    description: 'Complete --n-* token reference across 12 groups.',
    href: `${siteConfig.storybookUrl}?path=/docs/foundation-tokens--docs`,
    keywords: 'storybook tokens colors surfaces spacing radius motion',
    external: true,
  },
];
