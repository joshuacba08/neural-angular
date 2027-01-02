import type { Domain } from './knowledge.ts';

export type BlueprintCategory =
  | 'ai'
  | 'dashboard'
  | 'crud'
  | 'workspace'
  | 'auth'
  | 'marketing'
  | 'mobile';

export type BlueprintDensity = 'compact' | 'comfortable' | 'spacious';
export type BlueprintColorScheme = 'dark' | 'light';

export interface PageBlueprint {
  id: string;
  title: string;
  category: BlueprintCategory;
  domains: readonly Domain[];
  summary: string;
  keywords: readonly string[];
  creativeDirection: {
    mood: string;
    surfaceStrategy: string;
    typographyFocus: string;
    accentBudget: string;
    defaultDensity: BlueprintDensity;
    motionScheme: 'standard' | 'expressive';
    avoid: readonly string[];
  };
  layoutAnatomy: readonly {
    region: string;
    role: string;
    components: readonly string[];
  }[];
  /** Exported symbol names verified against package manifests. */
  components: readonly string[];
  states: {
    loading: string;
    empty: string;
    error: string;
    interactive: string;
  };
  responsive: string;
  relatedRecipes?: readonly string[];
  checklist: readonly string[];
}

export const PAGE_BLUEPRINTS: readonly PageBlueprint[] = [
  {
    id: 'ai-workspace',
    title: 'AI Chat & Assistant Workspace',
    category: 'ai',
    domains: ['ui'],
    summary:
      'Conversational workspace with thread history sidebar, streaming assistant responses, model/tool controls and a sticky prompt composer.',
    keywords: [
      'chat',
      'ai',
      'assistant',
      'copilot',
      'llm',
      'streaming',
      'prompt',
      'conversation',
    ],
    creativeDirection: {
      mood: 'Calm, focused studio — quiet chrome that puts streamed answers and code blocks at center stage.',
      surfaceStrategy:
        'Use `--n-bg-base` for the reading canvas, `--n-surface-1` for the thread sidebar, and `--n-surface-2` for the sticky prompt composer with a 1px `--n-border-1` boundary.',
      typographyFocus:
        'Keep message prose at `--n-font-size-15` with comfortable line-height (1.6) and a `720px` max reading width; use `--n-font-mono` for code and citations.',
      accentBudget:
        'Reserve `--n-color-primary` for the active send/stop action and selected thread. Limit AI gradient/glow accents to the composer focus ring or active voice orb.',
      defaultDensity: 'comfortable',
      motionScheme: 'expressive',
      avoid: [
        'Do not wrap every message bubble in neon glow borders.',
        'Do not make the chat stream span full 1600px ultrawide width without a max-width.',
        'Do not hide the stop-generation button while streaming.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'App Chrome',
        role: 'Collapsible thread history sidebar + slim top app bar with model selector and New Chat button.',
        components: [
          'NShell',
          'NSidebar',
          'NSidebarItem',
          'NAppBar',
          'NSelect',
        ],
      },
      {
        region: 'Conversation Stream',
        role: 'Scrollable centered thread with user/assistant turns, live streaming text, and copy/regenerate actions.',
        components: [
          'NScrollArea',
          'NChat',
          'NChatMessage',
          'NStreamingText',
          'NButton',
        ],
      },
      {
        region: 'Composer Dock',
        role: 'Bottom-anchored prompt input with attachment chip/dropzone, optional voice orb trigger, and stop/send state.',
        components: ['NPromptInput', 'NChip', 'NVoiceOrb'],
      },
      {
        region: 'Feedback & Empty State',
        role: 'Prompt starter suggestions when thread is empty, inline error banner with retry on stream failure.',
        components: ['NEmptyState', 'NAlert'],
      },
    ],
    components: [
      'NShell',
      'NSidebar',
      'NSidebarItem',
      'NAppBar',
      'NSelect',
      'NScrollArea',
      'NChat',
      'NChatMessage',
      'NStreamingText',
      'NPromptInput',
      'NChip',
      'NVoiceOrb',
      'NButton',
      'NEmptyState',
      'NAlert',
    ],
    states: {
      loading:
        'Show `n-streaming-text` while tokens arrive and toggle the composer button into a stop action.',
      empty:
        'Render `n-empty-state` with 3-4 domain-specific starter prompt chips that immediately populate or submit.',
      error:
        'Display `n-alert` inline above the composer with the server error and a retry button without clearing the user prompt.',
      interactive:
        'Auto-scroll to bottom only while the user is near the bottom; allow aborting an active stream with Escape or Stop.',
    },
    responsive:
      'Collapse `n-sidebar` into an overlay drawer below 960px and keep the prompt composer docked with `--n-safe-bottom` padding.',
    relatedRecipes: ['streaming-chat'],
    checklist: [
      'API keys stay on the server; client streams from `/api/chat`.',
      'Active stream can be cancelled cleanly with `AbortController`.',
      'Reading column is width-constrained (`max-width: 720px` to `820px`).',
    ],
  },
  {
    id: 'ai-agent-monitor',
    title: 'AI Agent Run & Tool Execution Monitor',
    category: 'ai',
    domains: ['ui'],
    summary:
      'Live observability view for multi-step AI agent runs showing pipeline stages, tool call payloads, terminal logs and status metrics.',
    keywords: [
      'agent',
      'pipeline',
      'run',
      'execution',
      'trace',
      'tool calls',
      'logs',
      'ai',
    ],
    creativeDirection: {
      mood: 'High-precision devtools console — structured timelines, monospace telemetry, zero decorative fluff.',
      surfaceStrategy:
        'Split the screen on `--n-bg-base` with `--n-surface-1` for the step pipeline and `--n-surface-2` for the selected step inspector; keep `n-terminal` dark-scoped.',
      typographyFocus:
        'Use `--n-font-mono` with tabular numbers (`font-variant-numeric: tabular-nums`) for durations, token counts, and JSON payloads.',
      accentBudget:
        'Use semantic status colors (`--n-color-success`, `--n-color-warning`, `--n-color-danger`, `--n-color-primary` for running) consistently across dots, badges and pipeline steps.',
      defaultDensity: 'compact',
      motionScheme: 'standard',
      avoid: [
        'Do not animate completed steps — animate only the currently active step.',
        'Do not bury failure messages inside collapsed accordions by default.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Run Header',
        role: 'Run ID, live status badge, elapsed time, token budget, and Pause/Cancel/Retry actions.',
        components: ['NPageHeader', 'NStatusDot', 'NBadge', 'NButton'],
      },
      {
        region: 'Summary Strip',
        role: '3-4 compact stat cards (Steps completed, Latency, Tokens, Cost/Errors).',
        components: ['NStatCard', 'NProgress'],
      },
      {
        region: 'Split Inspector',
        role: 'Left pane: `n-ai-pipeline` step list; Right pane: tabs for Tool Payload, Output and live `n-terminal` logs.',
        components: [
          'NSplitView',
          'NAIPipeline',
          'NAIPipelineStep',
          'NTabs',
          'NTabItem',
          'NTabPanel',
          'NTerminal',
        ],
      },
    ],
    components: [
      'NPageHeader',
      'NStatusDot',
      'NBadge',
      'NButton',
      'NStatCard',
      'NProgress',
      'NSplitView',
      'NAIPipeline',
      'NAIPipelineStep',
      'NTabs',
      'NTabItem',
      'NTabPanel',
      'NTerminal',
      'NAlert',
      'NEmptyState',
    ],
    states: {
      loading:
        'Render `n-ai-pipeline` with active step spinner and skeleton rows in the inspector until the first event arrives.',
      empty:
        'Show `n-empty-state` inviting the user to trigger a test run when no runs exist.',
      error:
        'Highlight the failed step in `n-ai-pipeline`, auto-select it in the inspector, and show a top-level `n-alert` with Retry.',
      interactive:
        'Clicking any step selects its inputs/outputs in the right inspector without interrupting live updates.',
    },
    responsive:
      'Stack `n-split-view` vertically below 900px so the pipeline sits above the tabbed inspector.',
    relatedRecipes: ['agent-run'],
    checklist: [
      'Failed steps auto-surface their error trace.',
      'Status indicators pair color with text/badge labels.',
      'Cancel/Retry buttons disable during transitions.',
    ],
  },
  {
    id: 'analytics-dashboard',
    title: 'Executive & Product Analytics Dashboard',
    category: 'dashboard',
    domains: ['ui', 'charts'],
    summary:
      'Telemetry dashboard combining KPI sparkline cards, synced time-series charts, ranked breakdowns and a filterable activity table.',
    keywords: [
      'dashboard',
      'analytics',
      'metrics',
      'kpi',
      'charts',
      'reports',
      'telemetry',
      'saas',
    ],
    creativeDirection: {
      mood: 'Editorial data clarity — crisp grid alignment, generous breathing room around charts, unmistakable primary metric.',
      surfaceStrategy:
        'Place cards on `--n-surface-1` over `--n-bg-base` with subtle 1px `--n-border-1` edges. Keep chart backgrounds transparent so they inherit the card surface.',
      typographyFocus:
        'Use bold `--n-font-size-28`/`32` tabular numerals for KPI values and `--n-font-size-12`/`13` `--n-text-2` for labels and delta periods.',
      accentBudget:
        'Use at most 2-3 coordinated series colors per chart. Keep deltas strictly semantic (`--n-color-success` positive, `--n-color-danger` negative).',
      defaultDensity: 'comfortable',
      motionScheme: 'standard',
      avoid: [
        'Do not cram 8+ charts of identical size into an undifferentiated grid.',
        'Do not mix pie, 3D and radar charts when a clean time-series bar/line and ranked bar answer the question faster.',
        'Do not omit date-range or comparison context on KPI cards.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Workspace Chrome & Filters',
        role: 'Shell navigation plus page header with date range picker, segment selector and Export action.',
        components: [
          'NShell',
          'NSidebar',
          'NPageHeader',
          'NDatePicker',
          'NSelectButton',
          'NButton',
        ],
      },
      {
        region: 'KPI Band',
        role: 'Responsive 4-column strip of KPI sparkline cards highlighting top metrics and period deltas.',
        components: ['NKpiChartCard'],
      },
      {
        region: 'Primary Visualization Row',
        role: 'Asymmetric 2:1 grid — main time-series `n-chart` with reference line on the left, `n-ranked-bar-card` or `n-ring-quota-card` on the right.',
        components: [
          'NChartCard',
          'NChart',
          'NChartSeries',
          'NChartReferenceLine',
          'NRankedBarCard',
          'NRingQuotaCard',
        ],
      },
      {
        region: 'Drill-Down Table',
        role: 'Sortable breakdown table for inspecting the underlying rows behind the chart.',
        components: ['NTable', 'NBadge'],
      },
    ],
    components: [
      'NShell',
      'NSidebar',
      'NPageHeader',
      'NDatePicker',
      'NSelectButton',
      'NButton',
      'NKpiChartCard',
      'NChartCard',
      'NChart',
      'NChartSeries',
      'NChartReferenceLine',
      'NRankedBarCard',
      'NRingQuotaCard',
      'NTable',
      'NBadge',
      'NSkeleton',
      'NEmptyState',
      'NAlert',
    ],
    states: {
      loading:
        'Render `n-skeleton` placeholders matching exact KPI card and chart heights to prevent layout shift.',
      empty:
        'Show `n-empty-state` with a "Reset filters" button when the chosen date range returns zero data.',
      error:
        'Keep previous valid data visible if available and display a dismissible `n-alert` with Retry.',
      interactive:
        'Changing the date range or granularity updates KPI cards, charts and table together via shared Angular signals.',
    },
    responsive:
      'KPI strip collapses 4 -> 2 -> 1 columns; primary 2:1 visualization row stacks below 1024px.',
    relatedRecipes: ['analytics-dashboard', 'data-table'],
    checklist: [
      '`echarts` is installed and charts inherit Neural theme colors.',
      'Primary visualization occupies visual priority (asymmetric grid, not equal boxes).',
      'Numbers use tabular alignment and explicit units.',
    ],
  },
  {
    id: 'crud-admin',
    title: 'Admin Resource Table & Detail Drawer',
    category: 'crud',
    domains: ['ui'],
    summary:
      'Enterprise management view with search/filter toolbar, multi-select typed table, bulk actions, slide-over detail drawer and delete confirmation.',
    keywords: [
      'admin',
      'crud',
      'table',
      'list',
      'directory',
      'users',
      'records',
      'management',
      'drawer',
    ],
    creativeDirection: {
      mood: 'Fast, scannable operational tool — clear column alignment, keyboard-friendly actions, minimal visual noise.',
      surfaceStrategy:
        'Keep table inside a crisp `--n-surface-1` container with `--n-table-header-bg` sticky headers; use `n-drawer` on `--n-surface-2` for create/edit without losing list context.',
      typographyFocus:
        'Left-align text columns, right-align numbers/dates with tabular numerals, use `--n-text-2` for secondary subtitles.',
      accentBudget:
        'One primary "New <Resource>" button in the page header. Selection bulk actions appear cleanly in a contextual toolbar.',
      defaultDensity: 'compact',
      motionScheme: 'standard',
      avoid: [
        'Do not put 4+ buttons inline in every table row — put primary action + overflow `n-menu`.',
        'Do not delete rows without `n-confirm-dialog`.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Header & Navigation',
        role: 'Breadcrumb trail, title, resource count badge, and primary Create CTA.',
        components: [
          'NShell',
          'NSidebar',
          'NBreadcrumb',
          'NPageHeader',
          'NButton',
        ],
      },
      {
        region: 'Filter & Bulk Command Bar',
        role: 'Search input, status/category filters, active filter chips, and contextual bulk actions when rows are selected.',
        components: ['NToolbar', 'NInput', 'NSelect', 'NChip', 'NButtonGroup'],
      },
      {
        region: 'Data Grid',
        role: 'Typed sortable, paginated `n-table` with row selection, status badges, and row overflow menu.',
        components: ['NTable', 'NBadge', 'NMenu', 'NPaginator'],
      },
      {
        region: 'Detail/Edit Drawer & Confirmations',
        role: 'Slide-over `n-drawer` for creating or editing a record plus `n-confirm-dialog` for destructive actions.',
        components: ['NDrawerComponent', 'NConfirmDialog', 'NToastComponent'],
      },
    ],
    components: [
      'NShell',
      'NSidebar',
      'NBreadcrumb',
      'NPageHeader',
      'NButton',
      'NToolbar',
      'NInput',
      'NSelect',
      'NChip',
      'NButtonGroup',
      'NTable',
      'NBadge',
      'NMenu',
      'NPaginator',
      'NDrawerComponent',
      'NConfirmDialog',
      'NToastComponent',
      'NSkeleton',
      'NEmptyState',
      'NAlert',
    ],
    states: {
      loading:
        'Show skeleton table rows during initial load and subtle progress bar during filter/page refetch.',
      empty:
        'Distinguish true empty ("Create your first item") from filtered empty ("No matches — Clear filters") using `n-empty-state`.',
      error:
        'Render `n-alert` above the table with Retry; show save errors inside the edit drawer without closing it.',
      interactive:
        'Row selection reveals bulk action bar; pressing Escape closes the drawer; successful save triggers `n-toast`.',
    },
    responsive:
      'Filter controls wrap cleanly; hide low-priority columns or allow horizontal scroll on narrow screens; drawer expands to full width below 640px.',
    relatedRecipes: ['data-table'],
    checklist: [
      '`provideNeuralOverlay()` is configured for drawers, menus and confirmation dialogs.',
      'Destructive actions require `n-confirm-dialog`.',
      'Filtered-empty and truly-empty states have distinct messages and actions.',
    ],
  },
  {
    id: 'workflow-studio',
    title: 'Visual Workflow & Node Graph Studio',
    category: 'workspace',
    domains: ['ui', 'flow'],
    summary:
      'Full-viewport node-graph canvas with node palette/quick-add, execution bar, minimap, zoom controls and a right-side node property inspector.',
    keywords: [
      'workflow',
      'flow',
      'node',
      'canvas',
      'graph',
      'automation',
      'dag',
      'builder',
      'pipeline',
    ],
    creativeDirection: {
      mood: 'Spatial engineering canvas — quiet dotted grid, crisp node headers, floating HUD controls that never obscure the graph.',
      surfaceStrategy:
        'Canvas sits on `--n-bg-canvas` with `n-flow-background`; floating panels, controls and inspector use `--n-surface-1` / `--n-surface-2` with `--n-border-1`.',
      typographyFocus:
        'Compact node titles (`--n-font-size-13` semibold), monospace port/variable names, concise labels inside the inspector.',
      accentBudget:
        'Use node category accents and execution status colors cleanly; reserve primary button for "Run workflow" / "Publish".',
      defaultDensity: 'compact',
      motionScheme: 'standard',
      avoid: [
        'Do not add heavy page headers or footers that steal vertical canvas height.',
        'Do not generate graphs without validating nodes, edges and handles using `validate_flow`.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Top Studio Toolbar',
        role: 'Workflow name (inline editable), Undo/Redo, Save status, and Run/Publish controls.',
        components: ['NToolbar', 'NInplace', 'NButton', 'NBadge'],
      },
      {
        region: 'Interactive Graph Canvas',
        role: 'Full-height `n-flow` canvas with background grid, zoom/fit controls, minimap, quick-add menu and execution bar.',
        components: [
          'NFlowComponent',
          'NFlowBackgroundComponent',
          'NFlowControlsComponent',
          'NFlowMiniMapComponent',
          'NFlowQuickAddComponent',
          'NFlowExecutionBarComponent',
          'NFlowPanelComponent',
        ],
      },
      {
        region: 'Inspector Panel',
        role: 'Right-hand collapsible panel showing selected node configuration and live payload inspector.',
        components: [
          'NSplitView',
          'NFlowPayloadInspectorComponent',
          'NInput',
          'NSelect',
          'NEmptyState',
        ],
      },
    ],
    components: [
      'NToolbar',
      'NInplace',
      'NButton',
      'NBadge',
      'NSplitView',
      'NFlowComponent',
      'NFlowBackgroundComponent',
      'NFlowControlsComponent',
      'NFlowMiniMapComponent',
      'NFlowQuickAddComponent',
      'NFlowExecutionBarComponent',
      'NFlowPanelComponent',
      'NFlowPayloadInspectorComponent',
      'NInput',
      'NSelect',
      'NEmptyState',
      'NAlert',
    ],
    states: {
      loading:
        'Show centered canvas loader while hydrating saved graph JSON, then fit view.',
      empty:
        'Render an inline starter overlay panel with "Add Trigger" / "Start from template" actions on an empty canvas.',
      error:
        'Surface validation or runtime node errors in the execution bar and highlight the offending node status.',
      interactive:
        'Validate generated or edited graphs with `validate_flow`; support keyboard undo/redo and Delete on selected nodes/edges.',
    },
    responsive:
      'Move the node inspector into a bottom sheet or overlay drawer below 1024px so the canvas stays usable.',
    relatedRecipes: ['workflow-editor'],
    checklist: [
      'Import `@neuralangular/angular-ui/styles` before `@neuralangular/angular-flow/styles`.',
      'Every generated graph passes `validate_flow`.',
      'Canvas container has an explicit height (`100dvh` minus toolbar).',
    ],
  },
  {
    id: 'knowledge-editor',
    title: 'Collaborative Markdown & AI Document Studio',
    category: 'workspace',
    domains: ['ui', 'editor'],
    summary:
      'Notion-inspired document editor with outline navigation, formatting toolbar, slash/bubble menus, AI writing assistant, comments and presence.',
    keywords: [
      'editor',
      'document',
      'markdown',
      'wiki',
      'notes',
      'notion',
      'writing',
      'richtext',
    ],
    creativeDirection: {
      mood: 'Distraction-free editorial craft — generous margins, quiet borders, typography-led hierarchy.',
      surfaceStrategy:
        'Place the writing page on `--n-bg-base` or `--n-surface-1` with a constrained reading column (`680px`-`760px`); outline and comments live in quiet side rails.',
      typographyFocus:
        'Clear heading scale (`--n-font-size-32` doc title, `24`/`20` section headings, `16` body prose) with relaxed vertical rhythm.',
      accentBudget:
        'Keep editing chrome neutral; use `--n-color-primary` only for active selections, AI writing triggers and the Publish/Save action.',
      defaultDensity: 'spacious',
      motionScheme: 'standard',
      avoid: [
        'Do not display every possible toolbar button when slash menu + bubble menu already handle inline formatting.',
        'Do not make the document editor stretch edge-to-edge on wide displays.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Document Top Bar',
        role: 'Breadcrumb path, save state indicator, live presence avatars, Share/Save CTA and panel toggles.',
        components: [
          'NAppBar',
          'NBreadcrumb',
          'NEditorPresenceBar',
          'NButton',
          'NBadge',
        ],
      },
      {
        region: 'Left Outline Rail',
        role: 'Collapsible document tree or live heading outline for fast jumping.',
        components: ['NEditorOutline'],
      },
      {
        region: 'Writing Canvas',
        role: 'Centered `n-editor-root` with toolbar, block handle, slash menu, bubble menu, find bar, content and status bar.',
        components: [
          'NEditorRoot',
          'NEditorToolbar',
          'NEditorFindBar',
          'NEditorContent',
          'NEditorBubbleMenu',
          'NEditorSlashMenu',
          'NEditorBlockHandle',
          'NEditorStatusBar',
        ],
      },
      {
        region: 'AI & Comments Rail',
        role: 'Optional right drawer/panel toggling between AI writing assistant and threaded comments.',
        components: ['NEditorAiPanel', 'NEditorCommentsPanel'],
      },
    ],
    components: [
      'NAppBar',
      'NBreadcrumb',
      'NButton',
      'NBadge',
      'NEditorRoot',
      'NEditorToolbar',
      'NEditorContent',
      'NEditorBubbleMenu',
      'NEditorSlashMenu',
      'NEditorBlockHandle',
      'NEditorOutline',
      'NEditorFindBar',
      'NEditorStatusBar',
      'NEditorPresenceBar',
      'NEditorAiPanel',
      'NEditorCommentsPanel',
      'NAlert',
    ],
    states: {
      loading:
        'Show document title + paragraph `n-skeleton` bars while fetching Markdown content.',
      empty:
        'Display clean placeholder prompt ("Type / for commands...") inside `n-editor-content`.',
      error:
        'Keep unsaved edits in memory and show a non-destructive `n-alert` banner with Retry Save.',
      interactive:
        'Cmd/Ctrl+S saves, Cmd/Ctrl+F opens `n-editor-find-bar`, typing `/` opens `n-editor-slash-menu`.',
    },
    responsive:
      'Hide outline and comments rails behind toolbar drawer toggles below 1100px.',
    relatedRecipes: ['document-editor'],
    checklist: [
      'Tiptap peer dependencies and `@neuralangular/angular-editor/styles` are installed.',
      'AI writing endpoint streams from server-side `/api/ai/editor`.',
      'Prose column has a comfortable max width (`<= 760px`).',
    ],
  },
  {
    id: 'auth-flow',
    title: 'Authentication (Sign-In, Sign-Up & OTP)',
    category: 'auth',
    domains: ['ui'],
    summary:
      'Centered or split-screen authentication flow with reactive validation, social login buttons, password visibility/strength and 2FA OTP step.',
    keywords: [
      'auth',
      'login',
      'signin',
      'signup',
      'register',
      'password',
      'otp',
      '2fa',
    ],
    creativeDirection: {
      mood: 'Trustworthy, frictionless entry — crisp form hierarchy, unmistakable primary CTA, zero clutter.',
      surfaceStrategy:
        'Centered `--n-surface-1` card (`max-width: 420px`) on `--n-bg-canvas`, OR asymmetric 50/50 split with a branded product panel on desktop.',
      typographyFocus:
        'Clear `--n-font-size-24` heading, short 1-line subtitle in `--n-text-2`, high-legibility labels above inputs.',
      accentBudget:
        'Single full-width primary submit button. OAuth providers use secondary/outline `n-login-button` styling so they do not compete.',
      defaultDensity: 'comfortable',
      motionScheme: 'standard',
      avoid: [
        'Do not use vague "Invalid input" errors — show clear field-level guidance and accessible form alerts.',
        'Do not ship placeholder-only inputs without explicit labels.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Auth Container',
        role: 'Focused `n-card` with brand mark, concise title and subtitle.',
        components: [
          'NCard',
          'NCardHeader',
          'NCardTitle',
          'NCardDescription',
          'NCardContent',
        ],
      },
      {
        region: 'Social & Credentials Form',
        role: 'Optional SSO/OAuth buttons, divider, email + `n-password` inputs, remember/forgot row, and full-width submit.',
        components: [
          'NLoginButton',
          'NDivider',
          'NLabel',
          'NInput',
          'NPassword',
          'NCheckbox',
          'NButton',
        ],
      },
      {
        region: 'MFA / Verification Step',
        role: 'Dedicated `n-input-otp` step with resend timer and back link when 2FA is enabled.',
        components: ['NInputOtp', 'NAlert'],
      },
    ],
    components: [
      'NCard',
      'NCardHeader',
      'NCardTitle',
      'NCardDescription',
      'NCardContent',
      'NCardFooter',
      'NLoginButton',
      'NDivider',
      'NLabel',
      'NInput',
      'NPassword',
      'NCheckbox',
      'NInputOtp',
      'NButton',
      'NAlert',
    ],
    states: {
      loading:
        'Bind `[loading]="submitting()"` on the submit `n-button` and lock duplicate submits.',
      empty: 'Pre-focus the email field on client load via `[nAutoFocus]`.',
      error:
        'Display server auth failures in `n-alert` above the submit button without leaking whether an email exists if security policy requires it.',
      interactive:
        'Submit on Enter; support autocomplete attributes (`email`, `current-password`, `one-time-code`).',
    },
    responsive:
      'Collapse split layout to a single centered card with `--n-space-4` viewport padding below 768px.',
    relatedRecipes: ['sign-in-form'],
    checklist: [
      'Uses reactive forms with explicit field labels and inline validation.',
      'Credentials post over HTTPS to a server route setting an `HttpOnly` cookie.',
      'Submit button shows pending state and prevents double submission.',
    ],
  },
  {
    id: 'settings-console',
    title: 'Workspace & Account Settings Console',
    category: 'crud',
    domains: ['ui'],
    summary:
      'Structured multi-section preferences console covering profile, appearance/theme, API keys, notifications and a clearly isolated danger zone.',
    keywords: [
      'settings',
      'preferences',
      'profile',
      'account',
      'configuration',
      'theme',
      'api keys',
    ],
    creativeDirection: {
      mood: 'Calm, structured utility — predictable form sections, clear separation between safe toggles and destructive actions.',
      surfaceStrategy:
        'Settings navigation rail on `--n-surface-1` alongside a constrained form column (`max-width: 760px`) of grouped `n-card` / `n-fieldset` panels.',
      typographyFocus:
        'Clear section titles (`--n-font-size-16` semibold) paired with concise 1-line explanations in `--n-text-2` beside each toggle or field.',
      accentBudget:
        'Keep controls neutral; isolate irreversible actions in a distinct Danger Zone card bordered with `--n-color-danger` tint.',
      defaultDensity: 'comfortable',
      motionScheme: 'standard',
      avoid: [
        'Do not mix instant-save switches and manual-save forms without clearly indicating which changes are unsaved.',
        'Do not scatter 20 unrelated inputs on one endless scroll page without tabbed/sectioned navigation.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Header & Section Tabs',
        role: 'Page header with section tabs or vertical settings nav (General, Appearance, Security, Notifications).',
        components: ['NShell', 'NPageHeader', 'NTabs', 'NTabItem', 'NTabPanel'],
      },
      {
        region: 'Preference Cards',
        role: 'Grouped cards for profile avatar/fields, theme/motion toggles, and notification switches.',
        components: [
          'NCard',
          'NCardHeader',
          'NCardContent',
          'NCardFooter',
          'NAvatar',
          'NInput',
          'NSelect',
          'NSwitch',
          'NSelectButton',
          'NDivider',
        ],
      },
      {
        region: 'Unsaved Changes & Danger Zone',
        role: 'Sticky save/discard bar when dirty, plus an isolated Danger Zone with `n-confirm-dialog`.',
        components: ['NAlert', 'NButton', 'NConfirmDialog', 'NToastComponent'],
      },
    ],
    components: [
      'NShell',
      'NPageHeader',
      'NTabs',
      'NTabItem',
      'NTabPanel',
      'NCard',
      'NCardHeader',
      'NCardContent',
      'NCardFooter',
      'NAvatar',
      'NInput',
      'NSelect',
      'NSwitch',
      'NSelectButton',
      'NDivider',
      'NAlert',
      'NButton',
      'NConfirmDialog',
      'NToastComponent',
    ],
    states: {
      loading: 'Skeleton form rows while loading current workspace settings.',
      empty:
        'Show clear defaults and empty-state card for lists like API keys or webhooks.',
      error:
        'Keep unsaved edits intact and show inline `n-alert` on save failure.',
      interactive:
        'Enable Save button only when form is dirty and valid; confirm account/workspace deletion with `n-confirm-dialog`.',
    },
    responsive:
      'Switch side settings nav to horizontal scrollable `n-tabs` below 768px; stack form label/control pairs vertically.',
    relatedRecipes: ['settings-console'],
    checklist: [
      'Theme switcher integrates with `NeuralThemeService`.',
      'Destructive actions live in a dedicated Danger Zone behind `n-confirm-dialog`.',
      'Dirty state and save confirmation (`n-toast`) are explicit.',
    ],
  },
  {
    id: 'onboarding-wizard',
    title: 'Multi-Step Onboarding & Setup Wizard',
    category: 'auth',
    domains: ['ui'],
    summary:
      'Guided linear setup flow using a stepper, focused single-purpose steps, live summary preview and clear completion feedback.',
    keywords: [
      'onboarding',
      'wizard',
      'stepper',
      'setup',
      'multistep',
      'checkout',
      'intake',
    ],
    creativeDirection: {
      mood: 'Reassuring momentum — one clear decision per step, visible progress, effortless back navigation.',
      surfaceStrategy:
        'Clean focused shell on `--n-bg-base` without distracting full app sidebars; main step card on `--n-surface-1` (`max-width: 680px`).',
      typographyFocus:
        'Step counter in `--n-text-3`, clear action-oriented step title (`--n-font-size-24`), compact helper copy.',
      accentBudget:
        'Primary CTA advances the step; Back/Skip actions stay `ghost` or `secondary`.',
      defaultDensity: 'spacious',
      motionScheme: 'expressive',
      avoid: [
        'Do not hide how many steps remain.',
        'Do not lose entered values when navigating back to an earlier step.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Progress Header',
        role: 'Minimal top bar with Exit/Save Draft plus `n-stepper` showing completed, active and upcoming steps.',
        components: ['NAppBar', 'NStepper', 'NStep', 'NProgress'],
      },
      {
        region: 'Active Step Body',
        role: 'Focused form or option cards (radio group, select, tags, dropzone) with inline validation.',
        components: [
          'NCard',
          'NCardContent',
          'NRadioGroup',
          'NInput',
          'NInputTags',
          'NSelect',
        ],
      },
      {
        region: 'Step Footer',
        role: 'Consistent Back, optional Skip, and Continue/Finish primary button.',
        components: ['NCardFooter', 'NButton', 'NAlert'],
      },
    ],
    components: [
      'NAppBar',
      'NStepper',
      'NStep',
      'NProgress',
      'NCard',
      'NCardContent',
      'NCardFooter',
      'NRadioGroup',
      'NInput',
      'NInputTags',
      'NSelect',
      'NButton',
      'NAlert',
    ],
    states: {
      loading:
        'Bind `[loading]` on Finish button while provisioning resources.',
      empty: 'Pre-select sensible recommended defaults where appropriate.',
      error:
        'Validate each step before advancing; show provisioning errors in `n-alert` on the review step.',
      interactive:
        'Allow clicking completed steps to review and edit without resetting later steps.',
    },
    responsive:
      'Switch horizontal stepper labels to compact step indicator + progress bar below 640px.',
    relatedRecipes: ['onboarding-wizard'],
    checklist: [
      'Each step validates independently before advancing.',
      'Step state persists across Back/Next navigation.',
      'Final step summarizes choices before submitting.',
    ],
  },
  {
    id: 'media-studio',
    title: 'Media Upload, Gallery & Comparison Workspace',
    category: 'workspace',
    domains: ['ui'],
    summary:
      'Asset library and visual review screen with drag-and-drop upload queue, filterable gallery grid, lightbox preview and before/after image comparison.',
    keywords: [
      'media',
      'upload',
      'files',
      'gallery',
      'images',
      'assets',
      'compare',
      'dropzone',
    ],
    creativeDirection: {
      mood: 'Gallery-first visual workspace — neutral dark/light frames so media assets carry all the color.',
      surfaceStrategy:
        'Keep chrome neutral on `--n-bg-base` / `--n-surface-1`; use `--n-media-preview-bg` for lightbox and compare canvases so imagery pops naturally.',
      typographyFocus:
        'Minimal metadata below thumbnails (filename in `--n-text-1`, file size/dimensions in `--n-font-mono` `--n-text-3`).',
      accentBudget:
        'Keep UI accents quiet except for active dropzone highlight (`--n-dropzone-border-active`) and upload progress.',
      defaultDensity: 'comfortable',
      motionScheme: 'expressive',
      avoid: [
        'Do not clip thumbnails at awkward aspect ratios without consistent `aspect-ratio` containers.',
        'Do not block the entire page during file upload — show per-file progress.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Header & Upload Zone',
        role: 'Page header with view toggle (Grid/Compare) and collapsible `n-dropzone` with file type/size hints.',
        components: [
          'NPageHeader',
          'NSelectButton',
          'NDropzone',
          'NFileCard',
          'NProgress',
        ],
      },
      {
        region: 'Asset Grid & Preview',
        role: 'Responsive `n-gallery` / `n-data-view` of media cards opening `n-media-preview` or `n-image-compare`.',
        components: [
          'NGallery',
          'NMediaPreview',
          'NImageCompare',
          'NBadge',
          'NButton',
        ],
      },
    ],
    components: [
      'NPageHeader',
      'NSelectButton',
      'NDropzone',
      'NFileCard',
      'NProgress',
      'NGallery',
      'NMediaPreview',
      'NImageCompare',
      'NBadge',
      'NButton',
      'NEmptyState',
      'NAlert',
      'NSkeleton',
    ],
    states: {
      loading:
        'Render uniform aspect-ratio `n-skeleton` cards while loading assets and per-file `n-progress` during uploads.',
      empty:
        'Promote `n-dropzone` cleanly inside `n-empty-state` when the library has no files yet.',
      error:
        'Flag rejected files (size/MIME) inline on `n-file-card` with clear reason and Remove/Retry.',
      interactive:
        'Support drag-over visual feedback, keyboard navigation in preview, and smooth drag handle in `n-image-compare`.',
    },
    responsive:
      'Gallery adapts via `repeat(auto-fill, minmax(220px, 1fr))` down to 2 columns on mobile.',
    checklist: [
      'Validate file type and max size both client-side and server-side.',
      'Provide alt text / accessible labels on media items and preview close buttons.',
    ],
  },
  {
    id: 'billing-pricing',
    title: 'Plans, Usage Quotas & Billing',
    category: 'dashboard',
    domains: ['ui', 'charts'],
    summary:
      'Subscription management and pricing view combining current usage quotas, billing cycle toggle, tier comparison cards and invoice history.',
    keywords: [
      'billing',
      'pricing',
      'plans',
      'subscription',
      'usage',
      'quota',
      'invoices',
    ],
    creativeDirection: {
      mood: 'Transparent, high-trust commerce — crystal-clear numbers, one highlighted recommended tier, zero dark patterns.',
      surfaceStrategy:
        'Standard plan cards on `--n-surface-1`; highlight the single recommended tier with `--n-border-2` + subtle `--n-color-primary` accent border or single `n-glow-card`.',
      typographyFocus:
        'Large tabular price figures (`--n-font-size-36` bold), explicit billing cadence (`/mo`), scannable feature bullets.',
      accentBudget:
        'Highlight ONLY ONE recommended plan with `variant="primary"`; other tiers use `secondary` or `ghost`.',
      defaultDensity: 'comfortable',
      motionScheme: 'standard',
      avoid: [
        'Do not highlight multiple plans as "Popular" or use primary buttons on every tier.',
        'Do not hide current quota consumption when users are deciding whether to upgrade.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Header & Current Usage',
        role: 'Current plan summary with visual usage quotas (`n-ring-quota-card` / `n-meter-group`) and billing period toggle.',
        components: [
          'NPageHeader',
          'NRingQuotaCard',
          'NMeterGroup',
          'NSelectButton',
          'NBadge',
        ],
      },
      {
        region: 'Plan Comparison Grid',
        role: '3-tier responsive comparison cards with explicit quotas and single recommended focal plan.',
        components: [
          'NCard',
          'NCardHeader',
          'NCardContent',
          'NCardFooter',
          'NGlowCard',
          'NButton',
          'NDivider',
        ],
      },
      {
        region: 'Invoice History',
        role: 'Compact sortable table of past invoices with status badges and download links.',
        components: ['NTable', 'NTag'],
      },
    ],
    components: [
      'NPageHeader',
      'NRingQuotaCard',
      'NMeterGroup',
      'NSelectButton',
      'NBadge',
      'NCard',
      'NCardHeader',
      'NCardContent',
      'NCardFooter',
      'NGlowCard',
      'NButton',
      'NDivider',
      'NTable',
      'NTag',
      'NAlert',
      'NEmptyState',
    ],
    states: {
      loading:
        'Skeleton quota rings and invoice table rows while fetching billing data.',
      empty:
        'Show `n-empty-state` in the invoice section for new free-tier workspaces.',
      error:
        'Surface payment/checkout errors clearly in `n-alert` with support/retry link.',
      interactive:
        'Monthly/Annual toggle immediately updates displayed prices and savings badge.',
    },
    responsive:
      'Stack tier cards vertically below 900px, placing the current or recommended plan clearly labeled.',
    checklist: [
      'Only one tier carries the primary visual highlight.',
      'Quota bars warn clearly when approaching 80% / 100% (`warning` / `danger`).',
    ],
  },
  {
    id: 'marketing-landing',
    title: 'Developer Product Landing & Showcase',
    category: 'marketing',
    domains: ['ui'],
    summary:
      'High-craft technical product landing page with editorial hero, interactive live preview/terminal, focused capability showcase and clean CTA.',
    keywords: [
      'landing',
      'marketing',
      'home',
      'homepage',
      'hero',
      'showcase',
      'product',
    ],
    creativeDirection: {
      mood: 'Precision devtools aesthetic — bold typographic hierarchy, real product UI/code instead of stock illustrations, deliberate pacing.',
      surfaceStrategy:
        'Alternate spacious `--n-bg-base` bands with crisp `--n-surface-1` interactive showcase frames. Use at most one `n-glow-card` or gradient accent in the hero.',
      typographyFocus:
        'Display headline (`--n-font-size-48` to `64`, tight tracking `-0.03em`), crisp 2-line lead in `--n-text-2`, monospace install command.',
      accentBudget:
        'Keep the hero focused on 1 primary CTA + 1 secondary action (e.g. "Get started" + "Read docs" or copyable CLI command).',
      defaultDensity: 'spacious',
      motionScheme: 'expressive',
      avoid: [
        'Do not default to generic purple-pink full-screen hero blobs.',
        'Do not repeat identical 3-column icon cards across every section — vary composition (hero + live preview, asymmetric bento, code/terminal split, FAQ accordion).',
        'Do not gate above-the-fold hero text on scroll animations.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Sticky Navigation',
        role: 'Sticky `n-navbar` with the brand in `nNavbarBrand`, 3-5 `n-navbar-item` links with `routerLink`, and the theme toggle and a single CTA in `nNavbarEnd`.',
        components: ['NNavbar', 'NNavbarItem', 'NButton', 'NBadge'],
      },
      {
        region: 'Hero + Live Product Frame',
        role: 'Strong headline, concise value prop, dual CTAs, and an interactive preview (`n-terminal`, live widget or `n-glow-card`).',
        components: [
          'NGlowCard',
          'NTerminal',
          'NTabs',
          'NTabItem',
          'NTabPanel',
        ],
      },
      {
        region: 'Proof & Capability Bands',
        role: 'Varied sections: asymmetric feature cards, metric highlights, FAQ `n-accordion`, and closing CTA card.',
        components: [
          'NCard',
          'NStatCard',
          'NAccordion',
          'NAccordionTab',
          'NDivider',
        ],
      },
    ],
    components: [
      'NNavbar',
      'NNavbarItem',
      'NButton',
      'NBadge',
      'NGlowCard',
      'NTerminal',
      'NTabs',
      'NTabItem',
      'NTabPanel',
      'NCard',
      'NStatCard',
      'NAccordion',
      'NAccordionTab',
      'NDivider',
    ],
    states: {
      loading:
        'Keep initial hero SSR-rendered with zero client loading spinner.',
      empty: 'Not applicable — static/prerendered content.',
      error:
        'Provide graceful fallback copy if interactive demos or newsletter signup fail (`n-alert`).',
      interactive:
        'Interactive demo tabs and copyable install command work with keyboard and show `n-toast` feedback.',
    },
    responsive:
      'Hero stacks cleanly below 900px; `n-navbar` moves its links to a menu by itself when it is 640px wide or less.',
    checklist: [
      'Hero is fully SSR/prerender-safe with zero hydration mismatch.',
      'At most ONE focal gradient/glow treatment on the page.',
      'Sections vary visually rather than repeating identical 3-card rows.',
    ],
  },
  {
    id: 'incident-ops',
    title: 'Real-Time Operations, Logs & Status Console',
    category: 'dashboard',
    domains: ['ui'],
    summary:
      'Live infrastructure or service monitor combining health summary, incident timeline, searchable log terminal and quick command palette.',
    keywords: [
      'ops',
      'monitoring',
      'status',
      'incidents',
      'logs',
      'terminal',
      'devops',
      'console',
    ],
    creativeDirection: {
      mood: 'High-signal mission control — immediate visual scan of healthy vs degraded services, dense monospace logs.',
      surfaceStrategy:
        'Flat `--n-bg-base` workspace, `--n-surface-1` service cards, dark-scoped `n-terminal` for log streams.',
      typographyFocus:
        'Monospace timestamps, status codes and service IDs; bold concise service names.',
      accentBudget:
        'Color strictly reflects operational health (`success`, `warning`, `danger`). Everything healthy stays visually calm.',
      defaultDensity: 'compact',
      motionScheme: 'standard',
      avoid: [
        'Do not make healthy services flash or pulse — reserve visual urgency for degraded/failed states.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Status Header & Command Palette',
        role: 'Global health banner, environment selector, quick-jump command palette (`Cmd+K`) and Refresh control.',
        components: [
          'NShell',
          'NPageHeader',
          'NStatusDot',
          'NSelect',
          'NCommandPalette',
          'NButton',
        ],
      },
      {
        region: 'Service Health & Timeline',
        role: 'Service status cards paired with chronological `n-timeline` of deployments and incidents.',
        components: ['NMetricCard', 'NBadge', 'NTimeline', 'NTimelineItem'],
      },
      {
        region: 'Live Log Stream',
        role: 'Filterable `n-terminal` with severity filter chips and pause/follow controls.',
        components: ['NToolbar', 'NChip', 'NTerminal', 'NAlert'],
      },
    ],
    components: [
      'NShell',
      'NPageHeader',
      'NStatusDot',
      'NSelect',
      'NCommandPalette',
      'NButton',
      'NMetricCard',
      'NBadge',
      'NTimeline',
      'NTimelineItem',
      'NToolbar',
      'NChip',
      'NTerminal',
      'NAlert',
      'NEmptyState',
    ],
    states: {
      loading:
        'Skeleton service cards and "Connecting to stream..." badge in terminal header.',
      empty:
        'Show "All systems operational — no active incidents" in `n-empty-state`.',
      error:
        'Display connection-lost `n-alert` banner with auto-reconnect countdown and manual Retry.',
      interactive:
        'Command palette filters services/actions; log stream supports Pause/Resume auto-scroll.',
    },
    responsive:
      'Stack timeline and log viewer vertically below 1024px; keep status header pinned.',
    checklist: [
      'Health states pair color dots with explicit text labels.',
      'Stream timers/subscriptions clean up on destroy (`DestroyRef`) and never start on the server.',
    ],
  },
  {
    id: 'mobile-hub',
    title: 'Mobile App Shell (Bottom Nav & Sheets)',
    category: 'mobile',
    domains: ['ui', 'mobile'],
    summary:
      'Touch-first Android/iOS Angular layout using safe-area tokens, compact app bar, thumb-zone bottom navigation, bottom sheets and native haptics.',
    keywords: [
      'mobile',
      'ios',
      'android',
      'capacitor',
      'bottom nav',
      'bottom sheet',
      'touch',
      'app',
    ],
    creativeDirection: {
      mood: 'Native-feeling mobile clarity — large touch targets (>= 44px), thumb-reachable navigation, clean vertical rhythm.',
      surfaceStrategy:
        'Use `--n-bg-canvas` background with full-bleed or softly inset `--n-surface-1` cards and `n-bottom-sheet` for contextual actions/filters.',
      typographyFocus:
        'Minimum `14px` body copy (`--n-font-size-14`/`16`) for effortless reading on handheld screens; concise single-line tab labels.',
      accentBudget:
        'Highlight active `n-bottom-nav-item` with `--n-color-primary`; keep top app bar uncluttered (title + at most 1-2 icon actions).',
      defaultDensity: 'comfortable',
      motionScheme: 'expressive',
      avoid: [
        'Do not reuse desktop sidebars or wide multi-column tables on handheld viewports.',
        'Do not put more than 5 items in `n-bottom-nav`.',
        'Do not forget `--n-safe-top` and `--n-safe-bottom` insets.',
      ],
    },
    layoutAnatomy: [
      {
        region: 'Top App Bar',
        role: 'Compact sticky `n-app-bar` honoring `--n-safe-top` with title and 1-2 icon actions.',
        components: ['NAppBar', 'NButton', 'NAvatar'],
      },
      {
        region: 'Scrollable Feed / Cards',
        role: 'Vertical stack of touch-friendly `n-card` / `n-card-row` / `n-stat-card` items.',
        components: ['NScrollArea', 'NCard', 'NCardRow', 'NStatCard', 'NChip'],
      },
      {
        region: 'Thumb-Zone Navigation & Sheets',
        role: 'Persistent 3-5 tab `n-bottom-nav` honoring `--n-safe-bottom` and `n-bottom-sheet` for pickers/actions.',
        components: ['NBottomNav', 'NBottomNavItem', 'NBottomSheet'],
      },
    ],
    components: [
      'NAppBar',
      'NButton',
      'NAvatar',
      'NScrollArea',
      'NCard',
      'NCardRow',
      'NStatCard',
      'NChip',
      'NBottomNav',
      'NBottomNavItem',
      'NBottomSheet',
      'NeuralMobileService',
      'NSkeleton',
      'NEmptyState',
      'NAlert',
    ],
    states: {
      loading: 'Full-width card `n-skeleton` rows while fetching feed content.',
      empty: 'Centered `n-empty-state` with one thumb-friendly primary CTA.',
      error: 'Compact `n-alert` with Retry button.',
      interactive:
        'Trigger subtle `NeuralMobileService.haptic()` feedback on key toggles/confirmations and handle Android back button.',
    },
    responsive:
      'Designed mobile-first (360px-480px); cap content width (`max-width: 640px`) or switch to `n-shell` + `n-sidebar` above 900px.',
    relatedRecipes: ['mobile-hub'],
    checklist: [
      '`provideNeuralMobile()` is registered in `app.config.ts`.',
      'Touch targets are at least 44x44px and safe-area tokens are applied.',
      '`n-bottom-nav` has 3 to 5 concise destinations.',
    ],
  },
];

/** Blueprints compatible with the enabled domains. */
export function listBlueprints(domains: readonly Domain[]): PageBlueprint[] {
  return PAGE_BLUEPRINTS.filter((blueprint) =>
    blueprint.domains.every((domain) => domains.includes(domain)),
  );
}

/** Finds the best matching blueprint(s) for a natural-language query. */
export function matchBlueprints(
  query: string,
  domains: readonly Domain[],
  limit = 3,
): PageBlueprint[] {
  const words = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1);
  if (words.length === 0) return [];
  const available = listBlueprints(domains);
  const scored = available
    .map((blueprint) => {
      const idText = blueprint.id.toLowerCase();
      const titleText = blueprint.title.toLowerCase();
      const haystack = [
        blueprint.category,
        blueprint.summary,
        ...blueprint.keywords,
        ...blueprint.components,
      ]
        .join(' ')
        .toLowerCase();
      let score = 0;
      if (idText === query.trim().toLowerCase()) score += 100;
      for (const word of words) {
        if (idText.includes(word)) score += 12;
        if (titleText.includes(word)) score += 8;
        if (
          blueprint.keywords.some(
            (kw) => kw.includes(word) || word.includes(kw),
          )
        ) {
          score += 6;
        }
        if (haystack.includes(word)) score += 2;
      }
      return { blueprint, score };
    })
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.blueprint.id.localeCompare(b.blueprint.id, 'en'),
    );
  return scored.slice(0, limit).map(({ blueprint }) => blueprint);
}

const DENSITY_GUIDANCE: Record<BlueprintDensity, string> = {
  compact:
    'Compact density: container padding `--n-space-3`/`--n-space-4`, section gaps `--n-space-4`, control size `sm`/`md`, tabular numerals.',
  comfortable:
    'Comfortable density: container padding `--n-space-5`/`--n-space-6`, section gaps `--n-space-6`, control size `md`, balanced whitespace.',
  spacious:
    'Spacious density: container padding `--n-space-6`/`--n-space-8`, section gaps `--n-space-8`/`--n-space-12`, generous editorial breathing room.',
};

const SCHEME_GUIDANCE: Record<BlueprintColorScheme, string> = {
  dark: 'Dark mode: lean on subtle `--n-surface-1`/`--n-surface-2` stepping and 1px `--n-border-1` edges rather than heavy shadows; keep glow restrained.',
  light:
    'Light mode: place crisp `--n-surface-1` (`#ffffff`) cards over `--n-bg-base` (`#f8f9fc`) with `--n-border-1` and subtle `--n-elevation-1`; rely on darker WCAG-tuned accents.',
};

/** Formats a summary index of all available blueprints. */
export function formatBlueprintCatalog(
  blueprints: readonly PageBlueprint[],
): string {
  const lines = [
    '# Neural Angular Page Blueprints',
    'Call `get_page_blueprint` with an `id` or `query` to get the full layout anatomy, creative direction, component map and verification checklist.',
  ];
  const byCategory = new Map<BlueprintCategory, PageBlueprint[]>();
  for (const blueprint of blueprints) {
    const group = byCategory.get(blueprint.category) ?? [];
    group.push(blueprint);
    byCategory.set(blueprint.category, group);
  }
  for (const [category, items] of byCategory) {
    lines.push('', `## ${category}`);
    for (const item of items) {
      lines.push(
        `- \`${item.id}\` (${item.domains.join(', ')}): ${item.title} — ${item.summary}`,
      );
    }
  }
  return lines.join('\n');
}

/** Formats a complete page blueprint with tailored creative direction. */
export function formatPageBlueprint(
  blueprint: PageBlueprint,
  options: {
    density?: BlueprintDensity;
    colorScheme?: BlueprintColorScheme;
  } = {},
): string {
  const density = options.density ?? blueprint.creativeDirection.defaultDensity;
  const lines = [
    `# Page Blueprint: ${blueprint.title} (\`${blueprint.id}\`)`,
    blueprint.summary,
    `Domains: ${blueprint.domains.join(', ')} | Recommended motionScheme: \`${blueprint.creativeDirection.motionScheme}\``,
    '',
    '## Creative Direction',
    `- **Mood:** ${blueprint.creativeDirection.mood}`,
    `- **Surface Strategy:** ${blueprint.creativeDirection.surfaceStrategy}`,
    `- **Typography:** ${blueprint.creativeDirection.typographyFocus}`,
    `- **Accent Budget:** ${blueprint.creativeDirection.accentBudget}`,
    `- **Density:** ${DENSITY_GUIDANCE[density]}`,
  ];
  if (options.colorScheme) {
    lines.push(`- **Color Scheme:** ${SCHEME_GUIDANCE[options.colorScheme]}`);
  }
  lines.push(
    '- **Avoid (Anti-Slop):**',
    ...blueprint.creativeDirection.avoid.map((rule) => `  - ${rule}`),
    '',
    '## Layout Anatomy',
    ...blueprint.layoutAnatomy.map(
      (part, index) =>
        `${index + 1}. **${part.region}** — ${part.role} (${part.components.map((name) => `\`${name}\``).join(', ')})`,
    ),
    '',
    '## Required States',
    `- **Loading:** ${blueprint.states.loading}`,
    `- **Empty:** ${blueprint.states.empty}`,
    `- **Error:** ${blueprint.states.error}`,
    `- **Interactive:** ${blueprint.states.interactive}`,
    '',
    '## Responsive Behavior',
    blueprint.responsive,
    '',
    '## Components to Inspect via `get_api`',
    blueprint.components.map((name) => `\`${name}\``).join(', '),
  );
  if (blueprint.relatedRecipes && blueprint.relatedRecipes.length > 0) {
    lines.push(
      '',
      '## Related Compilable Recipes (`get_recipe`)',
      blueprint.relatedRecipes.map((id) => `- \`${id}\``).join('\n'),
    );
  }
  lines.push(
    '',
    '## Verification Checklist (Before Finishing)',
    ...blueprint.checklist.map((item) => `- [ ] ${item}`),
    '- [ ] Verify finished component(s) with `audit_ui`.',
  );
  return lines.join('\n');
}
