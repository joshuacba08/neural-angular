export interface EditorNavItem {
  label: string;
  href: string;
  icon: string;
  badge?: string;
  badgeTone?: 'new' | 'updated';
  presetId?: string;
}

export interface EditorNavGroup {
  title: string;
  items: EditorNavItem[];
}

export interface EditorPresetDoc {
  id: string;
  label: string;
  defaultMode: 'typora' | 'notion' | 'classic';
  markdown: string;
}

export const editorPresetDocs: EditorPresetDoc[] = [
  {
    id: 'spec',
    label: 'AI-Native Spec (Typora + Phase 3)',
    defaultMode: 'typora',
    markdown: `# Neural Editor — AI-Native Studio

Reviewed by @arthur and @marvin. Press \`/ai\` (or select any sentence and click **✦ Ask AI**) to stream drafts inline, hover any block to drag (\`⋮⋮\`), or edit the live **\`<n-chart>\`** and **\`<n-flow>\`** blocks embedded directly inside this document.

:::tip
**Phase 3 is live:** Click **✦ Ask AI** above to stream a summary or translation with \`AbortSignal\` cancellation, switch the embedded Chart between \`area / bar / line / donut\`, or click **Edit Flow** to mutate the pipeline live.
:::

## Embedded Live \`<n-flow>\` Pipeline

:::flow
{"title":"Inline /ai Streaming Architecture","nodes":[{"id":"trigger","label":"Slash /ai","kind":"trigger","meta":"Selection + Context"},{"id":"llm","label":"Gemini / SSE","kind":"llm","meta":"AsyncIterable<string>"},{"id":"tool","label":"Markdown Codec","kind":"tool","meta":"ProseMirror AST"},{"id":"out","label":"Undo-Safe Tx","kind":"output","meta":"Insert or Replace"}],"edges":[{"from":"trigger","to":"llm"},{"from":"llm","to":"tool"},{"from":"tool","to":"out"}]}
:::

## Embedded Live \`<n-chart>\` Telemetry

:::chart
{"title":"Weekly Editor Adoption (k docs)","chartType":"area","labels":["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],"values":[42,58,64,79,95,112,134],"unit":"k"}
:::

:::columns
### Typora + Notion Flow
- Instant Markdown InputRules (\`##\`, \`>\`, \`- [ ]\`, \`:::tip\`)
- Hover left **\`+ ⋮⋮\` Drag Handle**, **Toggles**, & **Columns**
- Collapsible live **Outline TOC** & **Focus Mode**
|||
### AI-Native Ecosystem
- Provider-agnostic \`AsyncIterable<string>\` streaming
- **23 \`/\` Slash Commands** including \`/ai\`, \`/chart\`, \`/flow\`
- Lazy **KaTeX**, **Mermaid**, & **ECharts SVG** blocks
:::

:::toggle Implementation Notes — Provider-Agnostic AI Streaming
Pass any \`NEditorAiProvider\` to \`provideNeuralEditor({ aiProvider })\` or use the built-in \`createFetchSseAiProvider('/api/ai/editor')\` helper paired with \`@neuralangular/angular-ssr\` \`defineNeuralApiRoute()\` so API secrets never touch the browser.
:::

## Attention Formula (Live KaTeX)

$$
\\text{Attention}(Q, K, V) = \\text{softmax}\\left(\\frac{QK^\\top}{\\sqrt{d_k}}\\right)V
$$

## Angular 22 Code Block (Language Selector + 1-Click Copy)

\`\`\`ts
import { Component, signal } from '@angular/core';
import { NEditor, createFetchSseAiProvider } from '@neuralangular/angular-editor';

@Component({
  standalone: true,
  imports: [NEditor],
  template: '<n-editor [(markdown)]="doc" [(theme)]="theme" [aiProvider]="ai" />',
})
export class SpecEditorComponent {
  readonly theme = signal<'auto' | 'neural' | 'paper' | 'sepia' | 'nord' | 'obsidian'>('sepia');
  readonly doc = signal('# Ready for production');
  readonly ai = createFetchSseAiProvider('/api/ai/editor');
}
\`\`\`

## Launch Checklist

- [x] Phase 1: Modular Tiptap v3 core, Markdown codec, \`/\` Slash Menu & Bubble Menu
- [x] Phase 2: Block drag handles (\`⋮⋮\`), Toggles, 2–3 Columns, \`@mentions\`, Image Upload, KaTeX & Mermaid
- [x] Phase 3: Inline \`/ai\` streaming assistant + live embedded \`<n-chart>\` & \`<n-flow>\` blocks
- [x] Phase 4: Real-time collaboration (\`BroadcastChannel\` + Yjs bridge), inline comments & \`.md/.html/PDF\` export`,
  },
  {
    id: 'notion-hub',
    label: 'Product Sprint Hub (Notion)',
    defaultMode: 'notion',
    markdown: `# Q4 Release — Neural Angular Studio

:::info
**Owners:** @arthur · @jerome · @ralph · **Status:** Phase 3 Live · **Target:** Angular v22.0.1
:::

:::columns
### Active Milestones
- [x] \`@neuralangular/angular-editor\` v0.3.0
- [x] Inline \`/ai\` streaming + \`createFetchSseAiProvider\`
- [x] Live embedded \`<n-chart>\` & \`<n-flow>\` blocks
|||
### Key Architecture
- **Engine:** Tiptap v3 (ProseMirror)
- **State:** Angular 22 Signals
- **Tokens:** \`--n-*\` Dark & Light
|||
### Quality Gates
- **SSR Audit:** 0 findings
- **Node Tests:** 100% pass
- **Playwright QA:** Dark + Light
:::

:::chart
{"title":"Sprint Velocity by Package","chartType":"bar","labels":["UI","SSR","Flow","Charts","Editor"],"values":[99,94,88,92,96],"unit":"pts"}
:::

## Team Roster & Ownership

| Area | Lead | Package |
| --- | --- | --- |
| Editor Core + AI | @arthur | \`@neuralangular/angular-editor\` |
| Charts & Bento | @marvin | \`@neuralangular/angular-charts\` |
| SSR & Security | @jerome | \`@neuralangular/angular-ssr\` |

---

Press \`/ai\`, \`/\`, or \`@\` below to test streaming AI & Notion blocks:`,
  },
  {
    id: 'release-notes',
    label: 'Release Notes (Classic CMS)',
    defaultMode: 'classic',
    markdown: `# Release v0.3.0 — AI-Native & Live Ecosystem Blocks

Welcome to \`@neuralangular/angular-editor\` **v0.3.0**. Select any paragraph and click **✦ Ask AI** in the Bubble Menu, or use the classic toolbar above to insert live \`<n-chart>\` and \`<n-flow>\` blocks.

:::warning
**Security Best Practice:** Always terminate Gemini/OpenAI API keys inside a hardened server route (\`defineNeuralApiRoute\`) and connect the editor with \`createFetchSseAiProvider('/api/ai/editor')\`.
:::

## Highlights

- **Inline \`/ai\` Streaming:** Real-time token preview with \`AbortSignal\` stop, non-destructive Insert/Replace commit, and full ProseMirror undo history.
- **Embedded \`<n-chart>\` & \`<n-flow>\`:** Live ECharts SVG charts and Bezier node pipelines serialized cleanly to \`:::chart\` and \`:::flow\` Markdown.

\`\`\`ts
import { provideNeuralEditor, createFetchSseAiProvider } from '@neuralangular/angular-editor';

export const appConfig = {
  providers: [
    provideNeuralEditor({
      aiProvider: createFetchSseAiProvider('/api/ai/editor'),
    }),
  ],
};
\`\`\``,
  },
];

export const editorNavGroups: EditorNavGroup[] = [
  {
    title: 'Editor Docs',
    items: [
      { label: 'Live Studio (Typora + Notion)', href: '/editor', icon: 'pen-tool', badge: 'v0.4', badgeTone: 'new' },
      { label: 'Setup, AI, Collab & Export', href: '/editor/setup', icon: 'book-open' },
    ],
  },
  {
    title: 'Interactive Presets',
    items: [
      { label: 'AI-Native + Chart + Flow', href: '/editor?preset=spec', icon: 'sparkles', presetId: 'spec' },
      { label: 'Notion Hub (Columns + Chart)', href: '/editor?preset=notion-hub', icon: 'blocks', presetId: 'notion-hub' },
      { label: 'Classic Toolbar (CMS)', href: '/editor?preset=release-notes', icon: 'align-left', presetId: 'release-notes' },
    ],
  },
  {
    title: 'All 4 Phases Live',
    items: [
      { label: 'Phase 1: Core & Markdown', href: '/editor/setup#roadmap', icon: 'check-circle-2', badge: 'Live', badgeTone: 'updated' },
      { label: 'Phase 2: Drag, Toggles & Math', href: '/editor/setup#roadmap', icon: 'grip-vertical', badge: 'Live', badgeTone: 'updated' },
      { label: 'Phase 3: Inline /ai & Live Blocks', href: '/editor/setup#roadmap', icon: 'sparkles', badge: 'Live', badgeTone: 'updated' },
      { label: 'Phase 4: Collab, Comments & Export', href: '/editor/setup#roadmap', icon: 'users', badge: 'Live', badgeTone: 'new' },
    ],
  },
];
