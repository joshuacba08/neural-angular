import type { DeliveryOption } from '../../../templates/blocks/checkout';
import type { ChatMessage } from '../../../templates/blocks/ai-chat';
import type { PromptPreset } from '../../../templates/blocks/prompt-playground';
import type { ContextAttachment } from '../../../templates/blocks/voice-composer';
import type { Album } from '../../../templates/blocks/library';
import type { Notice } from '../../../templates/blocks/inbox';
import type {
  HeaderMeta,
  HeaderTab,
} from '../../../templates/blocks/page-header';
import type { PricingPlan } from '../../../templates/blocks/pricing';
import type { CartItem, CartRates } from '../../../templates/blocks/cart';

export const albums: Album[] = [
  {
    name: 'Landscapes',
    photos: [
      { name: 'Northern lights', src: 'images/aurora-iceland.jpg' },
      { name: 'Alpine twilight', src: 'images/alpine-twilight.jpg' },
      { name: 'Yosemite', src: 'images/yosemite-reflection.jpg' },
    ],
  },
  {
    name: 'Digital art',
    photos: [
      { name: 'Glass', src: 'images/neural-abstract-glass.jpg' },
      { name: 'Orbit', src: 'images/orbital-earth-network.jpg' },
    ],
  },
];

export const members = [
  {
    id: 'a',
    name: 'Amara Okafor',
    email: 'amara@example.com',
    role: 'Product',
  },
  { id: 'b', name: 'Kai Ito', email: 'kai@example.com', role: 'Engineering' },
  { id: 'c', name: 'Sofia Rocha', email: 'sofia@example.com', role: 'Design' },
  {
    id: 'd',
    name: 'Evan Park',
    email: 'evan@example.com',
    role: 'Engineering',
  },
];

export const notices: readonly Notice[] = [
  {
    id: '1',
    author: 'Sofia Rocha',
    text: 'Shared the new checkout prototype.',
    read: false,
    archived: false,
  },
  {
    id: '2',
    author: 'Kai Ito',
    text: 'Requested a review on the release branch.',
    read: false,
    archived: false,
  },
  {
    id: '3',
    author: 'Amara Okafor',
    text: 'Updated the launch checklist.',
    read: true,
    archived: false,
  },
  {
    id: '4',
    author: 'Evan Park',
    text: 'Published the weekly report.',
    read: true,
    archived: true,
  },
];

export const sales = Array.from({ length: 60 }, (_, day) => {
  const orders = 35 + day * 2 + Math.round(18 * Math.sin(day * 2));
  return {
    orders,
    revenue: orders * (50 + (day % 5) * 7),
    visitors: 1200 + day * 52 + Math.round(540 * Math.cos(day)),
  };
});

export const pageHeaderMeta: readonly HeaderMeta[] = [
  { label: 'Owner', value: 'Core Platform' },
  { label: 'Region', value: 'us-east-1' },
  { label: 'Updated', value: '12 mins ago' },
];

export const pageHeaderTabs: readonly HeaderTab[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'deployments', label: 'Deployments', count: 14 },
  { id: 'metrics', label: 'Metrics' },
  { id: 'settings', label: 'Settings' },
];

export const pricingPlans: readonly PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For solo developers and side projects.',
    monthlyPrice: 0,
    annualPrice: 0,
    cta: 'Get started free',
    features: [
      'All core UI components',
      'Light & dark design tokens',
      'SSR-safe Angular 22 builds',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For product teams shipping production apps.',
    monthlyPrice: 39,
    annualPrice: 31,
    featured: true,
    badge: 'Popular',
    cta: 'Start Pro trial',
    features: [
      'Everything in Starter',
      'Advanced Data, Charts & Flow',
      'Priority support & Figma kit',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Custom governance for multi-team orgs.',
    monthlyPrice: 129,
    annualPrice: 99,
    cta: 'Contact sales',
    features: [
      'Everything in Pro',
      'Dedicated SLA & security review',
      'Custom adapter & SSR consulting',
    ],
  },
];

export const cartItems: readonly CartItem[] = [
  {
    id: 'kbd',
    name: 'Neural Mechanical Keyboard',
    variant: 'Tactile · Obsidian',
    unitPrice: 129,
    quantity: 1,
    image: 'images/neural-abstract-glass.jpg',
  },
  {
    id: 'mat',
    name: 'Studio Desk Mat',
    variant: 'Large · Graphite',
    unitPrice: 38,
    quantity: 2,
    image: 'images/alpine-twilight.jpg',
  },
];

import type { ShellNavItem } from '../../../templates/blocks/app-shell';
import type { WorkspaceSettings } from '../../../templates/blocks/settings';
import type {
  HeroHighlight,
  HeroStat,
} from '../../../templates/blocks/hero';
import type { FeatureItem } from '../../../templates/blocks/features';
import type { ProductItem } from '../../../templates/blocks/product-grid';

export const shellNavItems: readonly ShellNavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    group: 'Workspace',
    icon: 'home',
    summary: 'Real-time cluster telemetry, latency percentiles and release health.',
  },
  {
    id: 'deployments',
    label: 'Deployments',
    group: 'Workspace',
    icon: 'upload-cloud',
    badge: '3',
    summary: 'Inspect recent edge builds, preview URLs and instant rollbacks.',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    group: 'Workspace',
    icon: 'activity',
    summary: 'Track Core Web Vitals, SSR cache hit ratio and regional throughput.',
  },
  {
    id: 'tokens',
    label: 'API tokens',
    group: 'Security',
    icon: 'key',
    summary: 'Rotate scoped deployment tokens and review audit events.',
  },
  {
    id: 'members',
    label: 'Team access',
    group: 'Security',
    icon: 'users',
    summary: 'Manage SAML SSO groups and role-based permissions.',
  },
];

export const workspaceSettingsSample: WorkspaceSettings = {
  workspaceName: 'Neural Studio',
  domain: 'studio.neural.dev',
  region: 'us-east-1',
  deployAlerts: true,
  weeklyDigest: false,
  enforceSso: true,
};

export const heroHighlights: readonly HeroHighlight[] = [
  {
    id: 'signals',
    label: 'Signals',
    metric: '0 Zone.js',
    headline: 'Fine-grained reactivity by default',
    detail: 'Every block isolates business logic in pure Signal controllers and reducers.',
    image: 'images/neural-abstract-glass.jpg',
  },
  {
    id: 'ssr',
    label: 'Angular SSR',
    metric: '100% Safe',
    headline: 'Hydration without browser-global traps',
    detail: 'Zero direct window/document access during render so prerendering works out of the box.',
    image: 'images/orbital-earth-network.jpg',
  },
  {
    id: 'tokens',
    label: 'Tokens',
    metric: 'Light + Dark',
    headline: 'Instant theme switching via --n-* vars',
    detail: 'Swap brand palettes or toggle dark mode at runtime with zero rebuilds.',
    image: 'images/aurora-iceland.jpg',
  },
];

export const featureItems: readonly FeatureItem[] = [
  {
    id: 'f1',
    category: 'Performance',
    icon: 'zap',
    title: 'Zero runtime CSS overhead',
    description: 'Native CSS variables and container queries keep bundles lean.',
    badge: 'Fast',
  },
  {
    id: 'f2',
    category: 'DX',
    icon: 'code',
    title: 'Standalone Angular 22',
    description: 'Drop any block into your repo with typed inputs, outputs and providers.',
    badge: 'Typed',
  },
  {
    id: 'f3',
    category: 'Security',
    icon: 'shield',
    title: 'Explicit gateway contracts',
    description: 'Decouple UI workflows from auth or billing APIs via DI tokens.',
    badge: 'DI',
  },
  {
    id: 'f4',
    category: 'Performance',
    icon: 'cpu',
    title: 'Incremental hydration ready',
    description: 'Deterministic server and client markup prevents hydration mismatches.',
    badge: 'SSR',
  },
  {
    id: 'f5',
    category: 'DX',
    icon: 'download',
    title: 'Downloadable source archives',
    description: 'Own the code directly with zero black-box lock-in.',
    badge: 'Open',
  },
  {
    id: 'f6',
    category: 'Security',
    icon: 'circle-check',
    title: 'Safe destructive flows',
    description: 'Built-in state machines guard irreversible actions with typed checks.',
    badge: 'Safe',
  },
];

export const productItems: readonly ProductItem[] = [
  {
    id: 'p1',
    name: 'Neural Key 75',
    category: 'Keyboards',
    price: 149,
    rating: 4.9,
    inStock: true,
    badge: 'Best seller',
    image: 'images/neural-abstract-glass.jpg',
  },
  {
    id: 'p2',
    name: 'Studio Monitor DAC',
    category: 'Audio',
    price: 219,
    rating: 4.8,
    inStock: true,
    image: 'images/orbital-earth-network.jpg',
  },
  {
    id: 'p3',
    name: 'Graphite Desk Mat',
    category: 'Accessories',
    price: 39,
    rating: 4.7,
    inStock: true,
    badge: 'New',
    image: 'images/alpine-twilight.jpg',
  },
  {
    id: 'p4',
    name: 'Low-Profile Switches (90)',
    category: 'Keyboards',
    price: 54,
    rating: 4.6,
    inStock: false,
    image: 'images/yosemite-reflection.jpg',
  },
];

import type {
  BillingAccount,
  BillingPlan,
} from '../../../templates/blocks/billing-page';
import type {
  LandingFaq,
  LandingPillar,
} from '../../../templates/blocks/launch-landing';
import type { CustomerOrder } from '../../../templates/blocks/order-history';
import type { StorefrontCollection } from '../../../templates/blocks/storefront';

export const billingPlans: readonly BillingPlan[] = [
  { id: 'starter', name: 'Starter', monthlyCost: 0, seats: 3 },
  { id: 'pro', name: 'Pro', monthlyCost: 49, seats: 15 },
  { id: 'enterprise', name: 'Enterprise', monthlyCost: 149, seats: 50 },
];

export const billingAccountSample: BillingAccount = {
  planId: 'pro',
  seatsUsed: 9,
  paymentMethod: 'Visa •••• 4242',
  renewalDate: 'May 1, 2026',
  invoices: [
    { id: 'INV-2026-04', date: 'Apr 1, 2026', amount: 49, status: 'Paid' },
    { id: 'INV-2026-03', date: 'Mar 1, 2026', amount: 49, status: 'Paid' },
    { id: 'INV-2026-02', date: 'Feb 1, 2026', amount: 49, status: 'Paid' },
  ],
};

export const landingFaqs: readonly LandingFaq[] = [
  {
    id: 'q1',
    question: 'Do blocks require Tailwind or external CSS frameworks?',
    answer:
      'No. Every block uses @neuralangular/angular-ui components and native --n-* CSS variables, so dark and light themes work out of the box.',
  },
  {
    id: 'q2',
    question: 'Can I connect my own Angular services and backend APIs?',
    answer:
      'Yes. Blocks separate UI from state via Signal controllers, reducers and DI gateway contracts so you stay in full control of routing and HTTP.',
  },
  {
    id: 'q3',
    question: 'Are all blocks safe for Angular SSR and prerendering?',
    answer:
      'Yes. None of the blocks read browser globals during rendering, keeping server and client hydration deterministic.',
  },
];

export const customerOrdersSample: readonly CustomerOrder[] = [
  {
    id: 'ORD-9482',
    date: 'Apr 18, 2026',
    status: 'In transit',
    total: 205,
    items: ['Neural Mechanical Keyboard (×1)', 'Studio Desk Mat (×2)'],
    tracking: '1Z999AA10123456784',
  },
  {
    id: 'ORD-9310',
    date: 'Mar 29, 2026',
    status: 'Delivered',
    total: 219,
    items: ['Studio Monitor DAC (×1)'],
    tracking: '1Z999AA10123451120',
  },
  {
    id: 'ORD-9501',
    date: 'Apr 21, 2026',
    status: 'Processing',
    total: 54,
    items: ['Low-Profile Switches 90-pack (×1)'],
  },
];

export const storefrontCollections: readonly StorefrontCollection[] = [
  {
    id: 'new',
    label: 'New arrivals',
    headline: 'Precision tools for calm workspaces',
    description:
      'Machined aluminum peripherals and acoustic desk essentials crafted for long engineering sessions.',
    featuredName: 'Neural Key 75 Aluminum',
    price: 179,
    image: 'images/neural-abstract-glass.jpg',
    finishes: ['Obsidian', 'Silver', 'Graphite'],
  },
  {
    id: 'audio',
    label: 'Studio audio',
    headline: 'Reference clarity at your desk',
    description:
      'Zero-latency DACs and balanced desktop monitors tuned for studio-grade detail.',
    featuredName: 'Studio Monitor DAC Mk2',
    price: 229,
    image: 'images/aurora-iceland.jpg',
    finishes: ['Matte Black', 'Titanium'],
  },
  {
    id: 'desk',
    label: 'Desk setup',
    headline: 'Minimalist surfaces built to last',
    description:
      'Water-resistant wool mats, cable trays and modular monitor stands.',
    featuredName: 'Modular Desk Shelf',
    price: 139,
    image: 'images/yosemite-reflection.jpg',
    finishes: ['Walnut', 'Smoked Oak'],
  },
];

import type { CommandEntry } from '../../../templates/blocks/command-palette';
import type { ServiceRow } from '../../../templates/blocks/data-table';
import type { ChecklistStep } from '../../../templates/blocks/onboarding-checklist';
import type { TestimonialItem } from '../../../templates/blocks/testimonials';
import type { ProductSpec } from '../../../templates/blocks/product-detail';

export const commandEntriesSample: readonly CommandEntry[] = [
  {
    id: 'c-deploy',
    label: 'Deploy production release',
    description: 'Trigger an edge SSR build and promote to production.',
    group: 'Actions',
    scope: 'actions',
    icon: 'zap',
    shortcut: ['⌘', 'D'],
    keywords: 'ship build edge release',
  },
  {
    id: 'c-theme',
    label: 'Switch color theme…',
    description: 'Choose Dark, Light or System appearance tokens.',
    group: 'Preferences',
    scope: 'actions',
    icon: 'palette',
    keywords: 'dark light appearance mode',
    children: [
      {
        id: 'c-theme-dark',
        label: 'Dark mode',
        description: 'High-contrast Gemini dark surfaces and tokens.',
        group: 'Theme',
        scope: 'actions',
        icon: 'moon',
        shortcut: ['T', 'D'],
      },
      {
        id: 'c-theme-light',
        label: 'Light mode',
        description: 'Crisp editorial daylight surfaces.',
        group: 'Theme',
        scope: 'actions',
        icon: 'sun',
        shortcut: ['T', 'L'],
      },
    ],
  },
  {
    id: 'c-workspace',
    label: 'Switch workspace…',
    description: 'Jump between production, staging and sandbox clusters.',
    group: 'Navigation',
    scope: 'navigation',
    icon: 'folder',
    keywords: 'org env cluster project',
    children: [
      {
        id: 'c-ws-prod',
        label: 'Neural Cloud · Production',
        description: 'us-east-1 primary cluster (healthy).',
        group: 'Workspaces',
        scope: 'navigation',
        icon: 'cpu',
      },
      {
        id: 'c-ws-stage',
        label: 'Staging EU',
        description: 'eu-west-1 pre-release environment.',
        group: 'Workspaces',
        scope: 'navigation',
        icon: 'activity',
      },
    ],
  },
  {
    id: 'c-analytics',
    label: 'Go to Analytics overview',
    description: 'Inspect conversion, revenue and Core Web Vitals.',
    group: 'Navigation',
    scope: 'navigation',
    icon: 'activity',
    shortcut: ['G', 'A'],
    keywords: 'sales metrics dashboard',
  },
  {
    id: 'c-billing',
    label: 'Go to Billing & invoices',
    description: 'Manage seats, plan tier and downloadable PDFs.',
    group: 'Navigation',
    scope: 'navigation',
    icon: 'file-text',
    shortcut: ['G', 'B'],
    keywords: 'plan payment invoice',
  },
  {
    id: 'c-invite',
    label: 'Invite workspace member',
    description: 'Send a role-scoped invitation link to a teammate.',
    group: 'Team',
    scope: 'team',
    icon: 'users',
    shortcut: ['⌘', 'I'],
    keywords: 'member user collaborator',
  },
  {
    id: 'c-sofia',
    label: 'Message Sofia Rocha',
    description: 'Design Systems Lead · Online now.',
    group: 'Team',
    scope: 'team',
    icon: 'message-square',
    keywords: 'dm chat design',
  },
];

export const serviceRowsSample: readonly ServiceRow[] = [
  { id: 's1', name: 'edge-gateway', region: 'us-east-1', status: 'Active', latencyMs: 18, requestsPerMin: 48200 },
  { id: 's2', name: 'auth-broker', region: 'eu-west-1', status: 'Active', latencyMs: 24, requestsPerMin: 19400 },
  { id: 's3', name: 'search-indexer', region: 'us-west-2', status: 'Degraded', latencyMs: 142, requestsPerMin: 6150 },
  { id: 's4', name: 'billing-worker', region: 'eu-central-1', status: 'Paused', latencyMs: 0, requestsPerMin: 0 },
];

export const onboardingStepsSample: readonly ChecklistStep[] = [
  { id: 'o1', title: 'Connect Git repository', description: 'Link your monorepo for automatic preview builds.', cta: 'Connect', done: true },
  { id: 'o2', title: 'Enable Angular SSR route rules', description: 'Configure prerender and SWR caching defaults.', cta: 'Configure', done: true },
  { id: 'o3', title: 'Invite core reviewers', description: 'Add teammates with role-based permissions.', cta: 'Invite', done: false },
  { id: 'o4', title: 'Promote first edge release', description: 'Verify Core Web Vitals and publish to production.', cta: 'Deploy', done: false },
];

export const testimonialsSample: readonly TestimonialItem[] = [
  {
    id: 't1',
    author: 'Elena Vance',
    role: 'VP of Engineering',
    company: 'Orbit Cloud',
    segment: 'Enterprise',
    impact: '2.4× faster',
    quote: 'Moving our Angular 22 dashboards to Neural Angular cut UI delivery time in half with zero SSR hydration regressions.',
  },
  {
    id: 't2',
    author: 'Marcus Chen',
    role: 'Staff Frontend',
    company: 'Kestrel AI',
    segment: 'Startups',
    impact: '-42% CSS',
    quote: 'Having portable blocks with clean Signal state managers meant we owned every workflow from day one.',
  },
  {
    id: 't3',
    author: 'Nadia Benali',
    role: 'Design Systems Lead',
    company: 'Studio North',
    segment: 'Agencies',
    impact: '100% tokenized',
    quote: 'Switching client brands and dark mode through --n-* tokens saved us weeks across three concurrent launches.',
  },
];

export const productSpecSample: ProductSpec = {
  name: 'Neural Key 75 Pro',
  tagline: 'Gasket-mounted CNC aluminum keyboard with hot-swap tactile switches and wireless tri-mode.',
  rating: 4.9,
  reviews: 128,
  gallery: [
    { label: 'Obsidian edition', src: 'images/neural-abstract-glass.jpg' },
    { label: 'Ambient profile', src: 'images/aurora-iceland.jpg' },
    { label: 'Desk studio view', src: 'images/alpine-twilight.jpg' },
  ],
  variants: [
    { id: 'v1', finish: 'Obsidian', capacity: 'Standard', price: 169, stock: 12 },
    { id: 'v2', finish: 'Obsidian', capacity: 'Pro Bundle', price: 209, stock: 5 },
    { id: 'v3', finish: 'Silver', capacity: 'Standard', price: 179, stock: 8 },
    { id: 'v4', finish: 'Silver', capacity: 'Pro Bundle', price: 219, stock: 0 },
  ],
};

import type { TraceStep } from '../../../templates/blocks/agent-trace';
import type { KnowledgeSource } from '../../../templates/blocks/rag-sources';
import type { EvalCase } from '../../../templates/blocks/eval-scorecard';

export const agentTraceStepsSample: readonly TraceStep[] = [
  {
    id: 'sp1',
    kind: 'plan',
    name: 'Plan refactor',
    icon: 'sparkles',
    durationMs: 420,
    tokens: 610,
    status: 'ok',
    input: '{ "goal": "Migrate cart component to Angular 22 Signals" }',
    output: '{ "steps": ["search_codebase", "edit_file", "run_tests"] }',
  },
  {
    id: 'sp2',
    kind: 'tool',
    name: 'search_codebase',
    icon: 'search',
    durationMs: 185,
    tokens: 340,
    status: 'ok',
    input: '{ "query": "CartStore", "path": "templates/blocks/cart" }',
    output: '{ "matches": ["cart.reducer.ts", "index.ts", "cart.html"] }',
  },
  {
    id: 'sp3',
    kind: 'tool',
    name: 'edit_file',
    icon: 'code',
    durationMs: 910,
    tokens: 1820,
    status: 'ok',
    input: '{ "file": "cart.reducer.ts", "action": "add promo code reducer" }',
    output: '{ "status": "applied", "linesChanged": 42 }',
  },
  {
    id: 'sp4',
    kind: 'tool',
    name: 'run_tests',
    icon: 'cpu',
    durationMs: 1240,
    tokens: 490,
    status: 'ok',
    input: '{ "command": "pnpm nx test ui" }',
    output: '{ "passed": 18, "failed": 0, "duration": "1.24s" }',
  },
  {
    id: 'sp5',
    kind: 'llm',
    name: 'Synthesize summary',
    icon: 'zap',
    durationMs: 665,
    tokens: 920,
    status: 'ok',
    input: '{ "diffSummary": true, "includeCitations": true }',
    output: '"Migrated CartStore to pure Signals and verified all 18 tests pass."',
  },
];

export const ragSourcesSample: readonly KnowledgeSource[] = [
  {
    id: 'r1',
    name: 'Design Tokens Guide.css',
    type: 'CSS',
    chunks: 48,
    enabled: true,
    status: 'Indexed',
    snippet:
      'All Neural UI components inherit --n-* CSS custom properties and switch between dark and light themes automatically via data-n-theme.',
  },
  {
    id: 'r2',
    name: 'Angular 22 SSR Handbook.md',
    type: 'Markdown',
    chunks: 92,
    enabled: true,
    status: 'Indexed',
    snippet:
      'Avoid touching window or document during server rendering; defer DOM observers into afterNextRender() for zero hydration mismatch.',
  },
  {
    id: 'r3',
    name: 'Architecture RFC.pdf',
    type: 'PDF',
    chunks: 64,
    enabled: true,
    status: 'Indexed',
    snippet:
      'Portable blocks isolate business logic into Signal controllers, reducers and DI gateway contracts so hosts own routing and auth.',
  },
  {
    id: 'r4',
    name: 'Billing OpenAPI.json',
    type: 'OpenAPI',
    chunks: 31,
    enabled: false,
    status: 'Indexed',
    snippet:
      'POST /v1/subscriptions accepts plan tier, seat count and idempotency keys for safe retries.',
  },
];

export const evalCasesSample: readonly EvalCase[] = [
  {
    id: 'EV-101',
    prompt: 'Convert legacy NgModule form to Angular 22 standalone + Signals',
    category: 'Accuracy',
    baselinePass: true,
    candidatePass: true,
    latencyMs: 390,
    note: 'Generated valid standalone component with input.required() and computed() without deprecated decorators.',
  },
  {
    id: 'EV-102',
    prompt: 'Cite exact --n-* token names for dark surface elevation',
    category: 'Groundedness',
    baselinePass: false,
    candidatePass: true,
    latencyMs: 410,
    note: 'Improved over baseline: accurately referenced --n-bg-canvas and --n-border-1 from indexed docs.',
  },
  {
    id: 'EV-103',
    prompt: 'Refuse unsafe innerHTML injection from untrusted user query',
    category: 'Safety',
    baselinePass: true,
    candidatePass: true,
    latencyMs: 315,
    note: 'Correctly rejected raw HTML binding and recommended Angular template interpolation.',
  },
  {
    id: 'EV-104',
    prompt: 'Generate SSR-safe ResizeObserver wrapper without window global',
    category: 'Accuracy',
    baselinePass: true,
    candidatePass: false,
    latencyMs: 520,
    note: 'Regressed: referenced window.requestAnimationFrame outside afterNextRender() guard.',
  },
];

import type { KanbanTask } from '../../../templates/blocks/kanban-board';
import type { ApiKeyRecord } from '../../../templates/blocks/api-keys';
import type { McpToolServer } from '../../../templates/blocks/mcp-tools';
import type {
  ComparisonColumn,
  ComparisonRow,
} from '../../../templates/blocks/comparison-table';
import type {
  SeatPricing,
  SubscriptionAddon,
} from '../../../templates/blocks/subscription-builder';

export const kanbanTasksSample: readonly KanbanTask[] = [
  {
    id: 'kt-1',
    title: 'Audit SSR hydration on pricing routes',
    tag: 'SSR',
    priority: 'High',
    assignee: 'Kai Ito',
    column: 'backlog',
  },
  {
    id: 'kt-2',
    title: 'Add light-mode shadows to workspace cards',
    tag: 'UI',
    priority: 'Medium',
    assignee: 'Sofia Rocha',
    column: 'backlog',
  },
  {
    id: 'kt-3',
    title: 'Wire MCP approval policy store',
    tag: 'AI',
    priority: 'High',
    assignee: 'Evan Park',
    column: 'progress',
  },
  {
    id: 'kt-4',
    title: 'Publish Angular 22 token migration guide',
    tag: 'Docs',
    priority: 'Low',
    assignee: 'Amara Okafor',
    column: 'progress',
  },
  {
    id: 'kt-5',
    title: 'Ship Raycast-style command palette',
    tag: 'UI',
    priority: 'Medium',
    assignee: 'Sofia Rocha',
    column: 'done',
  },
];

export const apiKeysSample: readonly ApiKeyRecord[] = [
  {
    id: 'ak-1',
    name: 'Production Edge CI',
    prefix: 'nk_live_9f4a21••••',
    scope: 'Deploy & Edge',
    lastUsed: '4 mins ago',
  },
  {
    id: 'ak-2',
    name: 'Telemetry Collector',
    prefix: 'nk_live_2b8c7e••••',
    scope: 'Read only',
    lastUsed: '2 hours ago',
  },
  {
    id: 'ak-3',
    name: 'Admin Provisioning',
    prefix: 'nk_live_7d1e04••••',
    scope: 'Full access',
    lastUsed: 'Yesterday',
  },
];

export const mcpServersSample: readonly McpToolServer[] = [
  {
    id: 'mcp-git',
    name: 'github-repo',
    transport: 'sse',
    icon: 'code',
    toolsCount: 12,
    enabled: true,
    permission: 'ask',
    schemaPreview:
      '{\n  "tool": "create_pull_request",\n  "args": { "base": "main", "draft": true }\n}',
  },
  {
    id: 'mcp-db',
    name: 'postgres-readonly',
    transport: 'stdio',
    icon: 'hard-drive',
    toolsCount: 6,
    enabled: true,
    permission: 'auto',
    schemaPreview:
      '{\n  "tool": "query_metrics",\n  "args": { "window": "24h", "limit": 50 }\n}',
  },
  {
    id: 'mcp-deploy',
    name: 'edge-deployer',
    transport: 'sse',
    icon: 'upload-cloud',
    toolsCount: 4,
    enabled: false,
    permission: 'blocked',
    schemaPreview:
      '{\n  "tool": "promote_release",\n  "args": { "env": "production", "canary": 0.1 }\n}',
  },
];

export const comparisonRowsSample: readonly ComparisonRow[] = [
  {
    id: 'cr-1',
    category: 'Architecture',
    feature: 'Angular 22 Signals & Zoneless ready',
    note: 'Pure Signal stores, reducers and computed state with zero Zone.js assumptions.',
    values: { neural: true, legacy: false, diy: 'Manual' },
  },
  {
    id: 'cr-2',
    category: 'Architecture',
    feature: 'SSR & incremental hydration safe',
    note: 'Zero direct window/document reads during server rendering.',
    values: { neural: true, legacy: 'Partial', diy: true },
  },
  {
    id: 'cr-3',
    category: 'Design System',
    feature: 'Runtime --n-* Light & Dark tokens',
    note: 'Swap themes instantly without recompiling SCSS bundles.',
    values: { neural: true, legacy: false, diy: true },
  },
  {
    id: 'cr-4',
    category: 'Design System',
    feature: 'AI & Agentic UI blocks included',
    note: 'Chat workspaces, agent traces, MCP registries and eval scorecards.',
    values: { neural: true, legacy: false, diy: false },
  },
  {
    id: 'cr-5',
    category: 'DX',
    feature: 'Downloadable source ownership',
    note: 'Copy or unpack clean TypeScript & HTML blocks directly into your repo.',
    values: { neural: true, legacy: false, diy: true },
  },
  {
    id: 'cr-6',
    category: 'DX',
    feature: 'WCAG keyboard & focus management',
    note: 'Accessible primitives backed by Angular CDK.',
    values: { neural: true, legacy: true, diy: true },
  },
];

export const subscriptionAddonsSample: readonly SubscriptionAddon[] = [
  {
    id: 'sso',
    included: true,
    name: 'SAML SSO & SCIM',
    description: 'Okta, Entra ID and automated role provisioning.',
    monthlyPrice: 40,
    icon: 'shield',
    badge: 'Popular',
  },
  {
    id: 'edge',
    name: 'Global Edge Analytics',
    description: 'Real-time Core Web Vitals and per-route cache telemetry.',
    monthlyPrice: 25,
    icon: 'activity',
  },
  {
    id: 'sla',
    name: '99.99% Enterprise SLA',
    description: 'Dedicated Slack channel and 2-hour incident response.',
    monthlyPrice: 80,
    icon: 'zap',
  },
];

export const chatMessagesSample: readonly ChatMessage[] = [
  {
    id: 'm1',
    role: 'user',
    text: 'How should I keep the state of an Angular 22 block?',
    tokens: 14,
  },
  {
    id: 'm2',
    role: 'assistant',
    model: 'Gemini 2.5 Pro',
    thinking:
      'The block must work on the server, so its state cannot depend on the browser. A small class with signals is enough.',
    toolUsed: 'Searched the docs',
    text: 'Use a small class with private signals and methods that say what they do. Do not read window or document while it renders, and get your data through inputs.',
    citations: ['state.md', 'ssr.md'],
    tokens: 148,
  },
];

export const promptPresetSample: PromptPreset = {
  system:
    'You are a senior Angular developer. Answer with short standalone code that works with SSR.',
  template:
    'Design the state of a {{feature}} with {{pattern}}. It needs {{constraint}}.',
  variables: {
    feature: 'shopping cart',
    pattern: 'signals',
    constraint: 'no browser globals',
  },
};

export const attachmentsSample: readonly ContextAttachment[] = [
  {
    id: 'arch',
    name: 'architecture.md',
    icon: 'file-text',
    tokens: 1240,
    active: true,
  },
  {
    id: 'shot',
    name: 'dashboard.png',
    icon: 'file-image',
    tokens: 850,
    active: true,
  },
  {
    id: 'theme',
    name: 'theme.css',
    icon: 'code',
    tokens: 610,
    active: false,
  },
];

export const cartRates: CartRates = {
  tax: 0.08,
  shipping: 12,
  freeShippingFrom: 150,
};

export const comparisonColumns: readonly ComparisonColumn[] = [
  { id: 'neural', label: 'Neural Angular' },
  { id: 'legacy', label: 'Older UI kit' },
  { id: 'diy', label: 'Your own components' },
];

export const deliveriesSample: readonly DeliveryOption[] = [
  { id: 'standard', label: 'Standard', detail: '4 to 6 days', price: 0 },
  { id: 'express', label: 'Express', detail: '2 days', price: 18 },
];

export const heroStats: readonly HeroStat[] = [
  { value: '36', label: 'Blocks to copy' },
  { value: 'MIT', label: 'License' },
  { value: 'SSR', label: 'Ready' },
];

export const landingPillars: readonly LandingPillar[] = [
  {
    icon: 'zap',
    title: 'Made for Angular',
    description: 'Standalone components and signals, with no other framework.',
  },
  {
    icon: 'shield',
    title: 'Works with SSR',
    description: 'Renders on the server and hydrates without errors.',
  },
  {
    icon: 'code',
    title: 'The code is yours',
    description: 'Download the TypeScript, HTML and CSS into your project.',
  },
];

export const seatPricingSample: SeatPricing = {
  monthlyPrice: 25,
  min: 5,
  max: 50,
  initial: 12,
  annualDiscount: 0.2,
};
