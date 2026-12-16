export interface FlowNavItem {
  label: string;
  href: string;
  icon: string;
  description: string;
  badge?: string;
  badgeTone?: 'new' | 'updated';
}

export interface FlowNavGroup {
  title: string;
  items: FlowNavItem[];
}

export const flowNavGroups: FlowNavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Neural Flow Hub',
        href: '/flow',
        icon: 'sparkles',
        description: 'Interactive showcase, AI use cases, and core capabilities.',
        badge: 'v0.8.0',
        badgeTone: 'new',
      },
    ],
  },
  {
    title: 'Learn',
    items: [
      {
        label: 'Quick Start',
        href: '/flow/learn',
        icon: 'rocket',
        description: 'Install, import styles, bind [(nodes)]/[(edges)], and pan/zoom in 2 minutes.',
      },
      {
        label: 'Custom Angular Nodes',
        href: '/flow/custom-nodes',
        icon: 'boxes',
        description: 'Build interactive standalone Angular nodes with injectNFlowNode() and Neural UI.',
        badge: 'Signals',
        badgeTone: 'updated',
      },
      {
        label: 'Paths & Magnetic Handles',
        href: '/flow/paths-handles',
        icon: 'cable',
        description: '6 SVG path engines (incl. Smart A*), magnetic snapping, waypoints, and animations.',
      },
      {
        label: 'High-Scale (5k+ Nodes)',
        href: '/flow/performance',
        icon: 'gauge',
        description: 'Quadtree spatial index, viewport culling, automatic zoom LOD, and hybrid Canvas edges.',
      },
      {
        label: 'Execution & AI-Native',
        href: '/flow/execution',
        icon: 'activity',
        description: 'Live telemetry overlays, Time-Travel Execution Replay, Payload Inspector, and Visual Graph Diff.',
      },
      {
        label: 'Collab, Export & A11y',
        href: '/flow/collab-export',
        icon: 'users',
        description: 'Quick-Add Command Palette, multiplayer cursors, bidirectional Mermaid/SVG export, and WCAG 2.2 AA.',
      },
      {
        label: 'Visual Editing & Subflows',
        href: '/flow/subflows',
        icon: 'layers',
        description: 'Wire insertion, neighbor heal-delete, pinned branch rearrange, and reusable subflows with named ports.',
      },
      {
        label: 'Triggers & Integrations',
        href: '/flow/integrations',
        icon: 'webhook',
        description: 'Schedule/webhook/event triggers, HTTP field mapping, named credentials, retries, and deduplication.',
      },
      {
        label: 'Executable Code Nodes',
        href: '/flow/code-nodes',
        icon: 'file-code-2',
        description: 'Versioned JS/TS modules, fixture test runner, pinned reuse across flows, and sandbox limits.',
        badge: 'v0.8.0',
        badgeTone: 'new',
      },
    ],
  },
  {
    title: 'Reference',
    items: [
      {
        label: 'Components & Core API',
        href: '/flow/reference',
        icon: 'code-2',
        description: 'Full Inputs/Outputs, NFlowStore imperative API, and @neuralangular/angular-flow/core.',
      },
    ],
  },
  {
    title: 'Examples & Use Cases',
    items: [
      {
        label: 'AI Agents & Media Flows',
        href: '/flow/examples',
        icon: 'workflow',
        description: 'AI agent routers, prompt refinement pipelines, and generative media studios.',
        badge: '3 Blueprints',
        badgeTone: 'new',
      },
    ],
  },
  {
    title: 'Roadmap',
    items: [
      {
        label: 'v0.0.1 → v1.0.0',
        href: '/flow/roadmap',
        icon: 'milestone',
        description: 'Milestone roadmap from v0.0.1 foundation to a full production workflow platform for AI-era Angular applications.',
        badge: 'v1.0',
        badgeTone: 'updated',
      },
    ],
  },
];
