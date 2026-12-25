import type { PlaygroundTrack } from './playground-tracks';

export const neuralFlowExtraLibs: { filePath: string; content: string }[] = [
  {
    filePath: 'file:///node_modules/@neuralangular/angular-flow/index.d.ts',
    content: `declare module '@neuralangular/angular-flow' {
  export type NFlowEdgeType = 'bezier' | 'smoothstep' | 'step' | 'straight' | 'simplebezier' | 'smart';
  export type NFlowEdgeAnimation = 'none' | 'dash' | 'pulse' | 'both';
  export type NFlowExecutionStatus = 'idle' | 'queued' | 'running' | 'success' | 'error' | 'skipped';
  export interface NFlowPoint { x: number; y: number; }
  export interface NFlowNode<T = Record<string, unknown>> {
    id: string;
    type?: string;
    position: NFlowPoint;
    data: T;
    appearance?: { shape?: 'rectangle' | 'circle' | 'diamond' | 'hexagon'; color?: string };
    shapePorts?: { id: string; type: 'source' | 'target'; label?: string }[];
    width?: number;
    height?: number;
    parentId?: string;
    extent?: 'parent' | null;
    expandParent?: boolean;
    collapsed?: boolean;
    status?: NFlowExecutionStatus;
  }
  export interface NFlowEdge<T = Record<string, unknown>> {
    id: string;
    source: string;
    target: string;
    sourceHandle?: string | null;
    targetHandle?: string | null;
    type?: NFlowEdgeType;
    label?: string;
    animation?: NFlowEdgeAnimation;
    pulseColor?: string;
    data?: T;
  }
  export interface NFlowExecutionEvent {
    id: string;
    timestamp: number;
    kind: 'run-start' | 'node-status' | 'edge-transfer' | 'run-complete' | 'run-error';
    label?: string;
    nodeId?: string;
    edgeId?: string;
    status?: NFlowExecutionStatus;
    latencyMs?: number;
    tokens?: number;
    costUsd?: number;
    payload?: unknown;
    payloadLabel?: string;
  }
  export class NFlowComponent {}
  export class NFlowHandleComponent {}
  export class NFlowBackgroundComponent {}
  export class NFlowControlsComponent {}
  export class NFlowMiniMapComponent {}
  export class NFlowPanelComponent {}
  export class NFlowGroupNodeComponent {}
  export class NFlowNodeResizerComponent {}
  export class NFlowNodeToolbarComponent {}
  export class NFlowExecutionBarComponent {}
  export class NFlowPayloadInspectorComponent {}
  export class NFlowQuickAddComponent {}
  export class NFlowPresenceLayerComponent {}
  export class NFlowSubflowNodeComponent {}
  export class NFlowTriggerNodeComponent {}
  export class NFlowHttpNodeComponent {}
  export class NFlowCodeNodeComponent {}
  export function injectNFlow(): unknown;
  export function injectNFlowNode<T = Record<string, unknown>>(): { id: string; data: () => T; selected: () => boolean };
  export function generateStressGraph(count: number): { nodes: NFlowNode[]; edges: NFlowEdge[] };
  export function diffWorkflowGraphs(base: { nodes: NFlowNode[]; edges: NFlowEdge[] }, target: { nodes: NFlowNode[]; edges: NFlowEdge[] }): unknown;
  export function exportFlowToMermaid(nodes: NFlowNode[], edges: NFlowEdge[]): string;
  export function importMermaidToFlow(source: string): { nodes: NFlowNode[]; edges: NFlowEdge[] };
  export function exportFlowToSvg(nodes: NFlowNode[], edges: NFlowEdge[]): string;
  export function createBroadcastChannelAdapter(roomId: string): unknown;
  export function createInMemoryCollabBus(): unknown;
  export function insertNodeOnEdge(nodes: NFlowNode[], edges: NFlowEdge[], edgeId: string, newNode: NFlowNode): unknown;
  export function deleteNodesAndReconnect(nodes: NFlowNode[], edges: NFlowEdge[], ids: string[]): unknown;
  export function rearrangeBranchPreservingPinned(nodes: NFlowNode[], edges: NFlowEdge[], rootId: string | null): NFlowNode[];
  export function extractSubflowFromSelection(nodes: NFlowNode[], edges: NFlowEdge[], ids: string[], opts: { id: string; name: string }): unknown;
  export function evaluateFieldMappings(payload: unknown, mappings: unknown[]): unknown;
  export function previewHttpIntegrationRequest(config: unknown, samplePayload: unknown): unknown;
  export function createInMemoryDeduplicationStore(): unknown;
  export function executeIntegrationStep(config: unknown, payload: unknown, host: unknown): Promise<unknown>;
  export function createCodeModuleRegistry(): unknown;
  export function createGuardedCodeRunner(handlers: Record<string, unknown>): unknown;
  export function runCodeModuleTests(module: unknown, runner: unknown): Promise<unknown>;
  export function runCodeModuleWithValidation(module: unknown, input: Record<string, unknown>, runner: unknown): Promise<unknown>;
}`,
  },
];

export const neuralFlowTrack: PlaygroundTrack = {
  id: 'neural-flow',
  badge: 'Track 01 · Neural Flow v0.8.0',
  title: 'Neural Flow — Interactive AI Workflow Engine',
  shortTitle: 'Neural Flow',
  description:
    'Hands-on interactive examples for @neuralangular/angular-flow: magnetic AI agent pipelines, collapsible subflows, 5,000+ node stress lab, Time-Travel Execution Replay, Payload Inspector, and Visual Graph Diff.',
  steps: [
    {
      id: 'flow-step-1',
      title: '1. AI Agent Router & Magnetic Paths',
      duration: '3 min',
      summary:
        'Wire an interactive AI Agent workflow with magnetic port snapping, animated data pulses, and switchable SVG path engines.',
      goal: 'Ensure src/app/app.component.html renders <n-flow> with mode="agent-router", edge-type="smart", and animation="both", then drag nodes and draw new wires live in the Preview!',
      defaultPreviewTab: 'ui',
      activeFile: 'src/app/app.component.html',
      terminalBoot: [
        '$ pnpm add @neuralangular/angular-flow',
        'Packages: +1 added · @neuralangular/angular-flow (zero runtime deps)',
        '✔ Signals store initialized · Magnetic snapping radius: 42px',
        'Tip: Drag any node on the right, or drag from an output port ● to an input port ● to connect!',
      ],
      files: [
        {
          path: 'README.md',
          language: 'markdown',
          content: `# Neural Flow · Example 1: AI Agent Router & Magnetic Paths

Build an interactive **AI Agent Orchestrator** with \`@neuralangular/angular-flow\`.

## Try it live in the Preview pane
- **Drag any node** — connected SVG paths re-route in real time at 60fps.
- **Draw a new magnetic wire** — drag from any right-side output dot to any left-side input dot to snap and connect.
- **Switch path engines** — change \`edge-type="smart"\` to \`bezier\`, \`smoothstep\`, or \`straight\` in \`src/app/app.component.html\` (or use the canvas bar).
- **Pan & Zoom** — drag empty canvas space or scroll/click the zoom controls.

## Key APIs
| Feature | Binding |
|---|---|
| Two-way graph state | \`[(nodes)]="nodes"\` \`[(edges)]="edges"\` |
| Magnetic snap radius | \`[connectionRadius]="42"\` |
| Animated data pulses | \`animation: 'both'\` (dash + SVG \`<animateMotion>\`) |
| Custom Angular nodes | \`[nodeTypes]="{ workflow: WorkflowNodeComponent }"\` |`,
        },
        {
          path: 'src/app/flow.component.ts',
          language: 'typescript',
          content: `import { Component, signal } from '@angular/core';
import {
  NFlowComponent,
  NFlowBackgroundComponent,
  NFlowControlsComponent,
  NFlowMiniMapComponent,
  type NFlowNode,
  type NFlowEdge,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-ai-router-flow',
  standalone: true,
  imports: [
    NFlowComponent,
    NFlowBackgroundComponent,
    NFlowControlsComponent,
    NFlowMiniMapComponent,
  ],
  templateUrl: './app.component.html',
})
export class AiRouterFlowComponent {
  readonly nodes = signal<NFlowNode[]>([
    { id: 'prompt', position: { x: 24, y: 120 }, data: { title: 'User Prompt', badge: 'Trigger' } },
    { id: 'router', position: { x: 240, y: 110 }, data: { title: 'Intent Router', badge: 'Router' } },
    { id: 'rag', position: { x: 470, y: 36 }, data: { title: 'Vector Retriever', badge: 'RAG' } },
    { id: 'tool', position: { x: 470, y: 200 }, data: { title: 'API Tool Runner', badge: 'Tool' } },
    { id: 'synth', position: { x: 700, y: 118 }, data: { title: 'Synthesizer', badge: 'Output' } },
  ]);

  readonly edges = signal<NFlowEdge[]>([
    { id: 'e1', source: 'prompt', target: 'router', label: 'prompt', animation: 'both' },
    { id: 'e2', source: 'router', target: 'rag', label: 'semantic', pulseColor: '#7b5cf6' },
    { id: 'e3', source: 'router', target: 'tool', label: 'action', pulseColor: '#fbbc05' },
    { id: 'e4', source: 'rag', target: 'synth', label: 'context', pulseColor: '#34a853' },
    { id: 'e5', source: 'tool', target: 'synth', label: 'result', pulseColor: '#34a853' },
  ]);
}`,
        },
        {
          path: 'src/app/app.component.html',
          language: 'html',
          content: `<n-flow-sandbox
  mode="agent-router"
  edge-type="smart"
  animation="both"
  grid="dots"
  title="AI Agent Router · Magnetic Snapping"
></n-flow-sandbox>`,
        },
        {
          path: 'src/styles.css',
          language: 'css',
          content: `@import '@neuralangular/angular-flow/styles';

:root {
  --nf-primary: #4285f4;
  --nf-primary-bright: #669df6;
}`,
        },
      ],
      solutionFiles: {
        'src/app/app.component.html': `<n-flow-sandbox
  mode="agent-router"
  edge-type="smart"
  animation="both"
  grid="dots"
  title="AI Agent Router · Magnetic Snapping"
></n-flow-sandbox>`,
      },
      checks: [
        {
          id: 'chk-flow-1-import',
          label: 'Import NFlowComponent from @neuralangular/angular-flow',
          file: 'src/app/flow.component.ts',
          mustMatch: '@neuralangular/angular-flow',
        },
        {
          id: 'chk-flow-1-sandbox',
          label: 'Render <n-flow-sandbox mode="agent-router"> with smart paths',
          file: 'src/app/app.component.html',
          mustMatch: 'mode="agent-router"',
        },
        {
          id: 'chk-flow-1-styles',
          label: 'Import @neuralangular/angular-flow/styles in src/styles.css',
          file: 'src/styles.css',
          mustMatch: '@neuralangular/angular-flow/styles',
        },
      ],
    },
    {
      id: 'flow-step-2',
      title: '2. Subflows & Smart A* Routing',
      duration: '3 min',
      summary:
        'Organize complex AI pipelines inside collapsible parent groups with automatic edge re-anchoring and DAG auto-layout.',
      goal: 'Click the collapse toggle on the Parallel Execution Subflow group in the Preview to watch child nodes fold and external edges re-anchor automatically.',
      defaultPreviewTab: 'ui',
      activeFile: 'src/app/subflow.component.ts',
      terminalBoot: [
        '$ neural-flow --demo subflows-smart-routing',
        '✔ Subflow hierarchy resolved (parentId + extent: "parent" + expandParent)',
        '✔ Zero-dep A* Hanan-grid smart router ready',
        'Tip: Click "Collapse Group" or "Auto-Layout TB/LR" inside the live canvas!',
      ],
      files: [
        {
          path: 'README.md',
          language: 'markdown',
          content: `# Neural Flow · Example 2: Collapsible Subflows & Smart A* Routing

Group related nodes into collapsible containers with **zero external layout libraries**.

## What to test in the Preview
1. Click the **Collapse / Expand** chevron on **Parallel Execution Subflow** — all child nodes fold cleanly and incoming/outgoing edges automatically re-anchor to the group header!
2. Drag child nodes inside the subflow or drag the entire group container.
3. Click **Layout LR** / **Layout TB** to run the zero-dependency Sugiyama DAG layout engine.

## Core Functions
- \`resolveAbsolutePositions(nodes)\`
- \`getEffectiveHiddenNodeIds(nodes)\`
- \`findVisibleCollapsedAncestor(nodeId, nodes)\`
- \`getSmartPath({ obstacles })\` (A* Hanan-grid obstacle avoidance)
- \`layoutWorkflowGraph(nodes, edges, { direction: 'LR' })\``,
        },
        {
          path: 'src/app/subflow.component.ts',
          language: 'typescript',
          content: `import { Component, signal } from '@angular/core';
import { NFlowComponent, type NFlowNode } from '@neuralangular/angular-flow';

@Component({
  selector: 'app-subflow-demo',
  standalone: true,
  imports: [NFlowComponent],
  templateUrl: './app.component.html',
})
export class SubflowDemoComponent {
  readonly nodes = signal<NFlowNode[]>([
    {
      id: 'exec-group',
      type: 'group',
      position: { x: 250, y: 20 },
      width: 240,
      height: 250,
      collapsed: false,
      data: { label: 'Parallel Execution Subflow' },
    },
    {
      id: 'rag',
      parentId: 'exec-group',
      extent: 'parent',
      expandParent: true,
      position: { x: 20, y: 54 },
      data: { title: 'Vector Retriever', badge: 'RAG' },
    },
    {
      id: 'tool',
      parentId: 'exec-group',
      extent: 'parent',
      expandParent: true,
      position: { x: 20, y: 152 },
      data: { title: 'API Tool Runner', badge: 'Tool' },
    },
  ]);
}`,
        },
        {
          path: 'src/app/app.component.html',
          language: 'html',
          content: `<n-flow-sandbox
  mode="subflow"
  edge-type="smart"
  animation="pulse"
  grid="lines"
  title="Collapsible Subflows & Smart A* Routing"
></n-flow-sandbox>`,
        },
        {
          path: 'src/styles.css',
          language: 'css',
          content: `@import '@neuralangular/angular-flow/styles';`,
        },
      ],
      solutionFiles: {
        'src/app/app.component.html': `<n-flow-sandbox
  mode="subflow"
  edge-type="smart"
  animation="pulse"
  grid="lines"
  title="Collapsible Subflows & Smart A* Routing"
></n-flow-sandbox>`,
      },
      checks: [
        {
          id: 'chk-flow-2-parent',
          label: 'Bind child nodes with parentId and extent: "parent"',
          file: 'src/app/subflow.component.ts',
          mustMatch: "parentId:\\s*'exec-group'",
        },
        {
          id: 'chk-flow-2-mode',
          label: 'Render collapsible subflow preview with smart routing',
          file: 'src/app/app.component.html',
          mustMatch: 'mode="subflow"',
        },
      ],
    },
    {
      id: 'flow-step-3',
      title: '3. High-Scale Engine (5,000+ Nodes & LOD)',
      duration: '4 min',
      summary:
        'Benchmark 5,000 nodes at 60fps using Quadtree viewport culling, automatic Zoom Level-of-Detail (LOD), and HTML5 2D Canvas edges.',
      goal: 'Switch between 500, 1,500, and 5,000 nodes in the Preview, pan & zoom out to watch automatic LOD transitions (full → simplified → minimal) and live culling stats.',
      defaultPreviewTab: 'ui',
      activeFile: 'src/app/high-scale.component.ts',
      terminalBoot: [
        '$ neural-flow --benchmark 5000-nodes --quadtree --lod --canvas-edges',
        '✔ Generated 5,000 deterministic nodes & 4,999 edges in 4ms',
        '✔ Quadtree spatial index built · Viewport culling active (>97% culled)',
        'Tip: Scroll to zoom out below 55% (simplified) and 28% (minimal) to watch automatic LOD!',
      ],
      files: [
        {
          path: 'README.md',
          language: 'markdown',
          content: `# Neural Flow · Example 3: High-Scale Engine (5,000+ Nodes)

Enterprise AI topologies and ETL pipelines can easily exceed thousands of nodes. Neural Flow \`v0.3.0\` keeps interactions smooth at **60fps**:

## Built-in Optimizations
1. **\`NFlowQuadtree\` Spatial Index**: Queries only visible nodes in \`O(log n + k)\`.
2. **Viewport Virtualization (\`[onlyRenderVisibleElements]="true"\`)**: Mounts only nodes inside the viewport + overscan buffer.
3. **Automatic Zoom LOD (\`[lodEnabled]="true"\`)**:
   - \`zoom >= 0.55\`: **\`full\`** interactive node UI
   - \`0.28 <= zoom < 0.55\`: **\`simplified\`** title card
   - \`zoom < 0.28\`: **\`minimal\`** bird's-eye status block
4. **Hybrid HTML5 2D Canvas Edge Layer (\`[canvasEdgeLayer]="true"\`)**: Paints thousands of connectors in a single DPR-scaled canvas pass.`,
        },
        {
          path: 'src/app/high-scale.component.ts',
          language: 'typescript',
          content: `import { Component, signal } from '@angular/core';
import {
  NFlowComponent,
  generateStressGraph,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-high-scale-flow',
  standalone: true,
  imports: [NFlowComponent],
  templateUrl: './app.component.html',
})
export class HighScaleFlowComponent {
  private readonly graph = generateStressGraph(5000);
  readonly nodes = signal(this.graph.nodes);
  readonly edges = signal(this.graph.edges);
}`,
        },
        {
          path: 'src/app/app.component.html',
          language: 'html',
          content: `<n-flow-sandbox
  mode="stress"
  node-count="5000"
  culling="true"
  lod="true"
  canvas-edges="true"
  title="High-Scale Engine · 5,000 Nodes + Quadtree + LOD"
></n-flow-sandbox>`,
        },
        {
          path: 'src/styles.css',
          language: 'css',
          content: `@import '@neuralangular/angular-flow/styles';`,
        },
      ],
      solutionFiles: {
        'src/app/app.component.html': `<n-flow-sandbox
  mode="stress"
  node-count="5000"
  culling="true"
  lod="true"
  canvas-edges="true"
  title="High-Scale Engine · 5,000 Nodes + Quadtree + LOD"
></n-flow-sandbox>`,
      },
      checks: [
        {
          id: 'chk-flow-3-gen',
          label: 'Use generateStressGraph(5000) from @neuralangular/angular-flow',
          file: 'src/app/high-scale.component.ts',
          mustMatch: 'generateStressGraph\\s*\\(\\s*5000\\s*\\)',
        },
        {
          id: 'chk-flow-3-opts',
          label: 'Enable culling="true", lod="true", and canvas-edges="true"',
          file: 'src/app/app.component.html',
          mustMatch: 'canvas-edges="true"',
        },
      ],
    },
    {
      id: 'flow-step-4',
      title: '4. Execution Replay, Payload Inspector & Diff',
      duration: '4 min',
      summary:
        'Stream live AI execution telemetry onto the canvas, inspect JSON payloads on edges, scrub Time-Travel Replay, and toggle Visual Graph Diff.',
      goal: 'Click "Run AI Trace" in the Preview, scrub the Time-Travel Execution Bar, click any {} edge payload chip to inspect JSON, and toggle "Compare Diff".',
      defaultPreviewTab: 'ui',
      activeFile: 'src/app/execution-trace.component.ts',
      terminalBoot: [
        '$ neural-flow --demo execution-replay-diff',
        '✔ Live Execution Telemetry overlay active (latency, tokens, cost)',
        '✔ <n-flow-execution-bar> & <n-flow-payload-inspector> mounted',
        'Tip: Click "Run AI Trace", click any {} edge badge, or click "Compare Diff"!',
      ],
      files: [
        {
          path: 'README.md',
          language: 'markdown',
          content: `# Neural Flow · Example 4: Execution Replay, Payload Inspector & Visual Diff

Turn your workflow canvas into an **AI observability cockpit** with \`v0.4.0\`:

## Try all 4 capabilities live in the Preview
1. **Run AI Trace**: Watch nodes transition \`queued → running → success\` with floating **ms / token** telemetry pills and data-driven edge pulses.
2. **Time-Travel Execution Replay**: Use the bottom scrubber (\`◀\`, \`▶\`, \`▶|\` or drag the slider) to rewind and inspect the exact graph state at any step.
3. **Payload Inspector**: Click any **\`{}\` edge payload chip** or **node telemetry pill** to inspect formatted JSON input/output, bytes, tokens, and cost.
4. **Visual Graph Diff**: Click **Compare Diff** to highlight \`+ Added\`, \`~ Modified\`, and \`- Removed\` nodes & edges against the baseline snapshot.`,
        },
        {
          path: 'src/app/execution-trace.component.ts',
          language: 'typescript',
          content: `import { Component } from '@angular/core';
import {
  NFlowComponent,
  NFlowExecutionBarComponent,
  NFlowPayloadInspectorComponent,
  diffWorkflowGraphs,
  type NFlowExecutionEvent,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-execution-trace',
  standalone: true,
  imports: [
    NFlowComponent,
    NFlowExecutionBarComponent,
    NFlowPayloadInspectorComponent,
  ],
  templateUrl: './app.component.html',
})
export class ExecutionTraceComponent {
  readonly sampleEvent: NFlowExecutionEvent = {
    id: 'evt-rag-1',
    timestamp: Date.now(),
    kind: 'edge-transfer',
    edgeId: 'e-router-rag',
    status: 'success',
    payloadLabel: 'topK: 8 chunks',
    tokens: 890,
    latencyMs: 11,
    payload: { query: 'Q4 latency regressions', topK: 8, score: 0.93 },
  };

  readonly diffHelper = diffWorkflowGraphs;
}`,
        },
        {
          path: 'src/app/app.component.html',
          language: 'html',
          content: `<n-flow-sandbox
  mode="execution"
  edge-type="smart"
  animation="both"
  title="v0.4.0 · Execution Telemetry, Replay & Visual Diff"
></n-flow-sandbox>`,
        },
        {
          path: 'src/styles.css',
          language: 'css',
          content: `@import '@neuralangular/angular-flow/styles';`,
        },
      ],
      solutionFiles: {
        'src/app/app.component.html': `<n-flow-sandbox
  mode="execution"
  edge-type="smart"
  animation="both"
  title="v0.4.0 · Execution Telemetry, Replay & Visual Diff"
></n-flow-sandbox>`,
      },
      checks: [
        {
          id: 'chk-flow-4-imports',
          label: 'Import NFlowExecutionBarComponent & NFlowPayloadInspectorComponent',
          file: 'src/app/execution-trace.component.ts',
          mustMatch: 'NFlowExecutionBarComponent',
        },
        {
          id: 'chk-flow-4-diff',
          label: 'Reference diffWorkflowGraphs for Visual Graph Diff',
          file: 'src/app/execution-trace.component.ts',
          mustMatch: 'diffWorkflowGraphs',
        },
        {
          id: 'chk-flow-4-mode',
          label: 'Render execution replay & diff sandbox in app.component.html',
          file: 'src/app/app.component.html',
          mustMatch: 'mode="execution"',
        },
      ],
    },
    {
      id: 'flow-step-5',
      title: '5. Quick-Add, Collab & Mermaid/SVG Export',
      duration: '4 min',
      summary:
        'Use the built-in Quick-Add palette (Ctrl+K), multiplayer presence cursors, bidirectional Mermaid/SVG export, and WCAG 2.2 AA keyboard navigation.',
      goal: 'Toggle "Live Peers" in the Preview to watch multiplayer cursors, click "Quick-Add" to insert a node, and click "Mermaid" or "SVG" to inspect live zero-dep exports.',
      defaultPreviewTab: 'ui',
      activeFile: 'src/app/collab-export.component.ts',
      terminalBoot: [
        '$ neural-flow --demo collab-export-a11y --v0.5.0',
        '✔ <n-flow-quick-add> Blueprint Command Palette ready (Ctrl+K / Drop-to-Add)',
        '✔ BroadcastChannel / InMemory multiplayer adapter ready',
        '✔ Pure-TS Mermaid (bidirectional) & Standalone SVG serializers ready',
      ],
      files: [
        {
          path: 'README.md',
          language: 'markdown',
          content: `# Neural Flow · Example 5: Quick-Add, Collab & Mermaid/SVG Export (\`v0.5.0\`)

Ship collaborative, accessible, exportable AI workflow editors with **zero external dependencies**:

## Try it live in the Preview
1. **Quick-Add Palette**: Click **+ Quick-Add** (or press \`/\`) to search and spawn new AI nodes onto the canvas.
2. **Multiplayer Cursors**: Click **Live Peers** to see real-time remote collaborator cursors and node selection badges.
3. **Native Export**: Click **Mermaid** or **SVG** to generate clean Mermaid flowcharts or standalone SVG diagrams directly from the live canvas state.
4. **WCAG 2.2 AA Keyboard Navigation**: Use \`Tab\` / \`Shift+Tab\`, \`Alt + Arrows\`, and \`Arrow\` keys to navigate and nudge nodes. Press \`C\` to connect the selected node and \`E\` to move through the connections. Screen readers announce each change.`,
        },
        {
          path: 'src/app/collab-export.component.ts',
          language: 'typescript',
          content: `import { Component } from '@angular/core';
import {
  NFlowComponent,
  NFlowQuickAddComponent,
  createBroadcastChannelAdapter,
  exportFlowToMermaid,
  importMermaidToFlow,
  exportFlowToSvg,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-collab-export',
  standalone: true,
  imports: [NFlowComponent, NFlowQuickAddComponent],
  templateUrl: './app.component.html',
})
export class CollabExportComponent {
  readonly collabAdapter = createBroadcastChannelAdapter('ai-studio-room');
  readonly toMermaid = exportFlowToMermaid;
  readonly fromMermaid = importMermaidToFlow;
  readonly toSvg = exportFlowToSvg;
}`,
        },
        {
          path: 'src/app/app.component.html',
          language: 'html',
          content: `<n-flow-sandbox
  mode="collab-export"
  edge-type="smart"
  animation="pulse"
  title="v0.5.0 · Quick-Add, Multiplayer Collab & Mermaid/SVG Export"
></n-flow-sandbox>`,
        },
        {
          path: 'src/styles.css',
          language: 'css',
          content: `@import '@neuralangular/angular-flow/styles';`,
        },
      ],
      solutionFiles: {
        'src/app/app.component.html': `<n-flow-sandbox
  mode="collab-export"
  edge-type="smart"
  animation="pulse"
  title="v0.5.0 · Quick-Add, Multiplayer Collab & Mermaid/SVG Export"
></n-flow-sandbox>`,
      },
      checks: [
        {
          id: 'chk-flow-5-quickadd',
          label: 'Import NFlowQuickAddComponent & createBroadcastChannelAdapter',
          file: 'src/app/collab-export.component.ts',
          mustMatch: 'NFlowQuickAddComponent',
        },
        {
          id: 'chk-flow-5-export',
          label: 'Import exportFlowToMermaid and exportFlowToSvg',
          file: 'src/app/collab-export.component.ts',
          mustMatch: 'exportFlowToMermaid',
        },
        {
          id: 'chk-flow-5-mode',
          label: 'Render mode="collab-export" sandbox in app.component.html',
          file: 'src/app/app.component.html',
          mustMatch: 'mode="collab-export"',
        },
      ],
    },
    {
      id: 'flow-step-6',
      title: '6. Approval Subflow, Wire Insert & Pinned Rearrange',
      duration: '4 min',
      summary:
        'Insert a node on a wire, delete with automatic neighbor reconnection, rearrange a branch keeping pinned nodes fixed, and extract an approval branch as a reusable subflow, reuse it twice, and undo in 1 step.',
      goal: 'In the Preview, click "Extract Approval", then "Reuse ×2", then "Undo (1 Step)"—and test "Insert on Wire", "Delete & Heal", and "Rearrange Branch" with the pinned Purchase Request anchor.',
      defaultPreviewTab: 'ui',
      activeFile: 'src/app/reusable-subflow.component.ts',
      terminalBoot: [
        '$ neural-flow --demo approval-reusable-subflow --v0.6.0',
        '✔ Purchase Request pinned (pinned: true) · Approval branch ready',
        '✔ Transactional 1-step Undo stack ready for subflow extraction',
        'Tip: Click "Extract Approval" → "Reuse ×2" → "Undo (1 Step)" right in the live Preview!',
      ],
      files: [
        {
          path: 'README.md',
          language: 'markdown',
          content: `# Neural Flow · Example 6: Visual Editing & Reusable Subflows (\`v0.6.0\`)

Master high-speed visual graph editing without losing topology or history:

## Try the full v0.6.0 workflow live in the Preview
1. **Extract Approval**: Saves \`Policy Check → Manager Sign-off → Audit Trail\` as a reusable **Approval Gate** subflow with named ports (\`in: request\`, \`out: cleared\`) and rewires the main flow automatically.
2. **Reuse ×2**: Instantiates two additional reusable copies of **Approval Gate** onto the canvas with named input/output handles ready to connect.
3. **Undo (1 Step)**: Reverts the extraction (or any edit) in **one single transactional undo step**.
4. **Insert on Wire**: Splits a wire \`A → B\` by inserting \`Risk Scorer\` right inline (\`A → Risk Scorer → B\`).
5. **Delete & Heal**: Deletes a middle node and automatically reconnects its incoming & outgoing neighbors.
6. **Rearrange Branch (Pinned)**: Rearranges the downstream branch cleanly while keeping the **PINNED** \`Purchase Request\` node fixed at its exact coordinates.`,
        },
        {
          path: 'src/app/reusable-subflow.component.ts',
          language: 'typescript',
          content: `import { Component } from '@angular/core';
import {
  NFlowComponent,
  NFlowSubflowNodeComponent,
  insertNodeOnEdge,
  deleteNodesAndReconnect,
  rearrangeBranchPreservingPinned,
  extractSubflowFromSelection,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-approval-subflow',
  standalone: true,
  imports: [NFlowComponent, NFlowSubflowNodeComponent],
  templateUrl: './app.component.html',
})
export class ApprovalSubflowComponent {
  readonly wireInsert = insertNodeOnEdge;
  readonly healDelete = deleteNodesAndReconnect;
  readonly pinnedRearrange = rearrangeBranchPreservingPinned;
  readonly extractSubflow = extractSubflowFromSelection;
}`,
        },
        {
          path: 'src/app/app.component.html',
          language: 'html',
          content: `<n-flow-sandbox
  mode="approval-subflow"
  edge-type="smoothstep"
  animation="pulse"
  title="v0.6.0 · Extract Approval Branch, Reuse ×2 & 1-Step Undo"
></n-flow-sandbox>`,
        },
        {
          path: 'src/styles.css',
          language: 'css',
          content: `@import '@neuralangular/angular-flow/styles';`,
        },
      ],
      solutionFiles: {
        'src/app/app.component.html': `<n-flow-sandbox
  mode="approval-subflow"
  edge-type="smoothstep"
  animation="pulse"
  title="v0.6.0 · Extract Approval Branch, Reuse ×2 & 1-Step Undo"
></n-flow-sandbox>`,
      },
      checks: [
        {
          id: 'chk-flow-6-extract',
          label: 'Import extractSubflowFromSelection & NFlowSubflowNodeComponent',
          file: 'src/app/reusable-subflow.component.ts',
          mustMatch: 'extractSubflowFromSelection',
        },
        {
          id: 'chk-flow-6-wire',
          label: 'Import insertNodeOnEdge, deleteNodesAndReconnect & rearrangeBranchPreservingPinned',
          file: 'src/app/reusable-subflow.component.ts',
          mustMatch: 'rearrangeBranchPreservingPinned',
        },
        {
          id: 'chk-flow-6-mode',
          label: 'Render mode="approval-subflow" sandbox in app.component.html',
          file: 'src/app/app.component.html',
          mustMatch: 'mode="approval-subflow"',
        },
      ],
    },
    {
      id: 'flow-step-7',
      title: '7. Shapes, avatars and branching decisions',
      duration: '3 min',
      summary: 'Style a document approval with two named outputs. The site simulates the editor using Flow geometry.',
      goal: 'Choose diamond, resize the decision and change its color. Save, switch to a circle and reopen the saved design.',
      defaultPreviewTab: 'ui',
      activeFile: 'src/app/decision.ts',
      terminalBoot: ['Open Neural Flow → Aprobación visual in the Angular playground to try the full editor.'],
      files: [
        {
          path: 'src/app/decision.ts',
          language: 'typescript',
          content: `import type { NFlowNode } from '@neuralangular/angular-flow';

export const decision: NFlowNode = {
  id: 'decision', type: 'shape',
  position: { x: 260, y: 90 },
  width: 240, height: 200,
  appearance: { shape: 'diamond', color: '#599aff' },
  data: { title: 'Approve?', badge: 'Pending' },
  shapePorts: [
    { id: 'in', type: 'target' },
    { id: 'yes', type: 'source', label: 'Publish' },
    { id: 'no', type: 'source', label: 'Revise' },
  ],
};`,
        },
        { path: 'src/app/app.component.html', language: 'html', content: '<n-flow-sandbox mode="shapes"></n-flow-sandbox>' },
      ],
      solutionFiles: { 'src/app/app.component.html': '<n-flow-sandbox mode="shapes"></n-flow-sandbox>' },
      checks: [
        { id: 'chk-flow-7-ports', label: 'Define named ports', file: 'src/app/decision.ts', mustMatch: 'shapePorts' },
        { id: 'chk-flow-7-preview', label: 'Show the shape palette', file: 'src/app/app.component.html', mustMatch: 'mode="shapes"' },
      ],
    },
    {
      id: 'flow-step-8',
      title: '8. Triggers, Field Mapping & CRM Deduplication',
      duration: '4 min',
      summary:
        'Start runs from webhooks, schedules, or events; map fields with live payload previews; resolve named secrets on the host; and enforce retry + deduplication so receiving the same order twice creates a single CRM record.',
      goal: 'Click "Send #8841" twice in the Preview—watch the first delivery retry a transient 503 and create CRM-REC-001, while the duplicate delivery is blocked so CRM Records stays at 1.',
      defaultPreviewTab: 'ui',
      activeFile: 'src/app/order-crm.component.ts',
      terminalBoot: [
        '$ neural-flow --demo order-crm-dedup --v0.7.0',
        '✔ Webhook Trigger POST /hooks/orders · dedupKey: order.id',
        '✔ HTTP CRM Integration · credentialRef: crm_api_token (host-resolved, never plaintext)',
        'Tip: Click "Send #8841" TWICE in the Preview to verify 1 CRM record + 1 duplicate blocked!',
      ],
      files: [
        {
          path: 'README.md',
          language: 'markdown',
          content: `# Neural Flow · Example 8: Triggers, Field Mapping & CRM Deduplication (\`v0.7.0\`)

Connect real APIs safely without leaking secrets into workflow JSON:

## Try the v0.7.0 delivery scenario in the Preview
1. Click **Send #8841** once: maps \`order.id → externalId\` and \`customer.email → contact.email\`, resolves \`crm_api_token\` via the host, retries a transient \`503\`, and creates **\`CRM-REC-001\`** (**CRM Records: 1**).
2. Click **Send #8841** a **second time**: idempotency key \`ORD-2026-8841\` hits the deduplication store—the CRM node turns **\`DEDUPLICATED\`** and **CRM Records stays at 1**!
3. Click **Preview Request**: inspect the exact outgoing JSON body and redacted \`Authorization: Bearer <secret:crm_api_token>\` header.
4. Click **Send #8842**: creates a second distinct record (**CRM Records: 2**).`,
        },
        {
          path: 'src/app/order-crm.component.ts',
          language: 'typescript',
          content: `import { Component } from '@angular/core';
import {
  NFlowComponent,
  NFlowTriggerNodeComponent,
  NFlowHttpNodeComponent,
  previewHttpIntegrationRequest,
  executeIntegrationStep,
  createInMemoryDeduplicationStore,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-order-crm',
  standalone: true,
  imports: [NFlowComponent, NFlowTriggerNodeComponent, NFlowHttpNodeComponent],
  templateUrl: './app.component.html',
})
export class OrderCrmComponent {
  readonly dedupStore = createInMemoryDeduplicationStore();
  readonly preview = previewHttpIntegrationRequest;
  readonly execute = executeIntegrationStep;
}`,
        },
        {
          path: 'src/app/app.component.html',
          language: 'html',
          content: `<n-flow-sandbox
  mode="crm-dedup"
  edge-type="smoothstep"
  animation="pulse"
  title="v0.7.0 · Receive Same Order Twice → Single CRM Record"
></n-flow-sandbox>`,
        },
        {
          path: 'src/styles.css',
          language: 'css',
          content: `@import '@neuralangular/angular-flow/styles';`,
        },
      ],
      solutionFiles: {
        'src/app/app.component.html': `<n-flow-sandbox
  mode="crm-dedup"
  edge-type="smoothstep"
  animation="pulse"
  title="v0.7.0 · Receive Same Order Twice → Single CRM Record"
></n-flow-sandbox>`,
      },
      checks: [
        {
          id: 'chk-flow-8-nodes',
          label: 'Import NFlowTriggerNodeComponent & NFlowHttpNodeComponent',
          file: 'src/app/order-crm.component.ts',
          mustMatch: 'NFlowTriggerNodeComponent',
        },
        {
          id: 'chk-flow-8-dedup',
          label: 'Use createInMemoryDeduplicationStore & executeIntegrationStep',
          file: 'src/app/order-crm.component.ts',
          mustMatch: 'executeIntegrationStep',
        },
        {
          id: 'chk-flow-8-mode',
          label: 'Render mode="crm-dedup" sandbox in app.component.html',
          file: 'src/app/app.component.html',
          mustMatch: 'mode="crm-dedup"',
        },
      ],
    },
    {
      id: 'flow-step-9',
      title: '9. Executable Code Nodes, Fixtures & Version Pinning',
      duration: '4 min',
      summary:
        'Attach versioned JS/TS modules with typed schemas, fixture tests, and sandbox limits (timeout, memory, no-network) to nodes—test with sample orders, pin v1.0.0, and reuse it in a second flow.',
      goal: 'Click "Run 3 Fixtures", then "Pin v1.0.0", then "Reuse in Flow B" in the Preview to verify deterministic reuse across two flows.',
      defaultPreviewTab: 'ui',
      activeFile: 'src/app/pricing-code.component.ts',
      terminalBoot: [
        '$ neural-flow --demo executable-code-nodes --v0.8.0',
        '✔ Module pricing-engine@1.0.0 loaded · limits: 50ms / 32MB / net:off',
        '✔ 3 sample order fixtures ready · Isolated host runner connected',
        'Tip: Click "Run 3 Fixtures" → "Pin v1.0.0" → "Reuse in Flow B" in the Preview!',
      ],
      files: [
        {
          path: 'README.md',
          language: 'markdown',
          content: `# Neural Flow · Example 9: Executable Code Nodes (\`v0.8.0\`)

Give workflow nodes **versioned JavaScript/TypeScript modules** with typed schemas, unit fixtures, and host-enforced sandbox limits:

## Try the v0.8.0 delivery scenario in the Preview
1. Click **Run 3 Fixtures**: tests \`pricing-engine@1.0.0\` independently against Standard, Enterprise (15% off), and EU Tax-Exempt sample orders (**3/3 PASS**).
2. Click **Pin v1.0.0**: marks \`pricing-engine@1.0.0\` immutable with a deterministic checksum so later drafts cannot mutate it.
3. Click **Reuse in Flow B**: switches to **Flow B (Monthly Subscription Renewal)** reusing the exact pinned \`pricing-engine@1.0.0\` module and computes the renewal total (\`$467.50\`).
4. Click **Inspect Fixtures**: inspect the full test report and sandbox limits (\`50ms · 32MB · net:off\`).`,
        },
        {
          path: 'src/app/pricing-code.component.ts',
          language: 'typescript',
          content: `import { Component } from '@angular/core';
import {
  NFlowComponent,
  NFlowCodeNodeComponent,
  createCodeModuleRegistry,
  createGuardedCodeRunner,
  runCodeModuleTests,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-pricing-code',
  standalone: true,
  imports: [NFlowComponent, NFlowCodeNodeComponent],
  templateUrl: './app.component.html',
})
export class PricingCodeComponent {
  readonly registry = createCodeModuleRegistry();
  readonly runTests = runCodeModuleTests;
  readonly runner = createGuardedCodeRunner({});
}`,
        },
        {
          path: 'src/app/app.component.html',
          language: 'html',
          content: `<n-flow-sandbox
  mode="code-node"
  edge-type="smoothstep"
  animation="pulse"
  title="v0.8.0 · Test Price Module, Pin v1.0.0 & Reuse in Flow B"
></n-flow-sandbox>`,
        },
        {
          path: 'src/styles.css',
          language: 'css',
          content: `@import '@neuralangular/angular-flow/styles';`,
        },
      ],
      solutionFiles: {
        'src/app/app.component.html': `<n-flow-sandbox
  mode="code-node"
  edge-type="smoothstep"
  animation="pulse"
  title="v0.8.0 · Test Price Module, Pin v1.0.0 & Reuse in Flow B"
></n-flow-sandbox>`,
      },
      checks: [
        {
          id: 'chk-flow-9-code',
          label: 'Import NFlowCodeNodeComponent & createCodeModuleRegistry',
          file: 'src/app/pricing-code.component.ts',
          mustMatch: 'NFlowCodeNodeComponent',
        },
        {
          id: 'chk-flow-9-runner',
          label: 'Use createGuardedCodeRunner & runCodeModuleTests',
          file: 'src/app/pricing-code.component.ts',
          mustMatch: 'createGuardedCodeRunner',
        },
        {
          id: 'chk-flow-9-mode',
          label: 'Render mode="code-node" sandbox in app.component.html',
          file: 'src/app/app.component.html',
          mustMatch: 'mode="code-node"',
        },
      ],
    },
  ],
};
