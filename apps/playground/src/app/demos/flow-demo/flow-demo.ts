import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowControlsComponent,
  NFlowExecutionBarComponent,
  NFlowMiniMapComponent,
  NFlowPanelComponent,
  NFlowPayloadInspectorComponent,
  NFlowQuickAddComponent,
  createInMemoryCollabBus,
  generateStressGraph,
  isSameConnection,
  type NFlowBackgroundVariant,
  type NFlowConnection,
  type NFlowConnectionDropEvent,
  type NFlowDefaultEdgeOptions,
  type NFlowEdge,
  type NFlowEdgeAnimation,
  type NFlowEdgeType,
  type NFlowExecutionEvent,
  type NFlowLayoutDirection,
  type NFlowNode,
  type NFlowNodeTypes,
  type NFlowQuickAddItem,
  type NFlowSnapshot,
} from '@neural/angular-flow';
import { NBadge, NButton, NIcon } from '@neural/angular-ui';

import {
  WorkflowNodeComponent,
  type WorkflowNodeData,
} from './workflow-node.component';

function createInitialNodes(): NFlowNode[] {
  return [
    {
      id: 'trigger',
      type: 'workflow',
      position: { x: 40, y: 195 },
      data: {
        title: 'User Prompt',
        subtitle: 'Webhook / Chat ingress',
        kind: 'trigger',
        icon: 'sparkles',
        badge: 'Trigger',
        status: 'online',
        latency: '12ms',
      } satisfies WorkflowNodeData,
    },
    {
      id: 'router',
      type: 'workflow',
      position: { x: 340, y: 165 },
      data: {
        title: 'Intent Router',
        subtitle: 'Classify & route branch',
        kind: 'router',
        icon: 'git-branch',
        badge: 'Router',
        status: 'online',
        latency: '48ms',
        outputs: [
          { id: 'rag', label: 'Knowledge RAG' },
          { id: 'tools', label: 'Tool Execution' },
        ],
      } satisfies WorkflowNodeData,
    },
    {
      id: 'exec-group',
      type: 'group',
      position: { x: 650, y: 24 },
      width: 304,
      height: 392,
      data: {
        label: 'Parallel Execution Subflow',
        subtitle: 'Collapsible group · auto-expands',
        color: '#7b5cf6',
      },
    },
    {
      id: 'rag-node',
      type: 'workflow',
      parentId: 'exec-group',
      extent: 'parent',
      expandParent: true,
      position: { x: 26, y: 74 },
      data: {
        title: 'Vector Retriever',
        subtitle: 'Top-8 semantic chunks',
        kind: 'agent',
        icon: 'database',
        badge: 'RAG',
        status: 'online',
        latency: '115ms',
      } satisfies WorkflowNodeData,
    },
    {
      id: 'tool-node',
      type: 'workflow',
      parentId: 'exec-group',
      extent: 'parent',
      expandParent: true,
      position: { x: 26, y: 236 },
      data: {
        title: 'API Tool Runner',
        subtitle: 'Sandboxed function call',
        kind: 'tool',
        icon: 'terminal',
        badge: 'Tool',
        status: 'busy',
        latency: '240ms',
      } satisfies WorkflowNodeData,
    },
    {
      id: 'synth',
      type: 'workflow',
      position: { x: 1020, y: 195 },
      data: {
        title: 'Response Synthesizer',
        subtitle: 'Stream final verified answer',
        kind: 'output',
        icon: 'cpu',
        badge: 'Output',
        status: 'online',
        latency: '310ms',
      } satisfies WorkflowNodeData,
    },
  ];
}

function createInitialEdges(): NFlowEdge[] {
  return [
    {
      id: 'e-trigger-router',
      source: 'trigger',
      sourceHandle: 'out',
      target: 'router',
      targetHandle: 'in',
      label: 'prompt',
    },
    {
      id: 'e-router-rag',
      source: 'router',
      sourceHandle: 'rag',
      target: 'rag-node',
      targetHandle: 'in',
      label: 'semantic',
      pulseColor: '#7b5cf6',
    },
    {
      id: 'e-router-tool',
      source: 'router',
      sourceHandle: 'tools',
      target: 'tool-node',
      targetHandle: 'in',
      label: 'action',
      pulseColor: '#fbbc05',
    },
    {
      id: 'e-rag-synth',
      source: 'rag-node',
      sourceHandle: 'out',
      target: 'synth',
      targetHandle: 'in',
      label: 'context',
      pulseColor: '#34a853',
    },
    {
      id: 'e-tool-synth',
      source: 'tool-node',
      sourceHandle: 'out',
      target: 'synth',
      targetHandle: 'in',
      label: 'result',
      pulseColor: '#34a853',
    },
  ];
}

@Component({
  selector: 'app-flow-demo',
  standalone: true,
  imports: [
    NFlowComponent,
    NFlowBackgroundComponent,
    NFlowControlsComponent,
    NFlowExecutionBarComponent,
    NFlowMiniMapComponent,
    NFlowPanelComponent,
    NFlowPayloadInspectorComponent,
    NFlowQuickAddComponent,
    NBadge,
    NButton,
    NIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './flow-demo.html',
  styleUrl: './flow-demo.css',
})
export class FlowDemo {
  private readonly flowRef = viewChild(NFlowComponent);
  private readonly destroyRef = inject(DestroyRef);

  readonly nodeTypes: NFlowNodeTypes = {
    workflow: WorkflowNodeComponent,
  };

  readonly nodes = signal<NFlowNode[]>(createInitialNodes());
  readonly edges = signal<NFlowEdge[]>(createInitialEdges());

  readonly edgeType = signal<NFlowEdgeType>('smart');
  readonly animation = signal<NFlowEdgeAnimation>('both');
  readonly bgVariant = signal<NFlowBackgroundVariant>('dots');
  readonly snapToGrid = signal(false);
  readonly helperLines = signal(true);
  readonly proximityConnect = signal(true);
  readonly onlyRenderVisible = signal(true);
  readonly lodEnabled = signal(true);
  readonly canvasEdgeLayer = signal(false);
  readonly activePreset = signal<'workflow' | 'approval' | '500' | '1500' | '5000'>('workflow');
  readonly isSimulating = signal(false);
  readonly diffActive = signal(false);
  readonly collabActive = signal(false);
  readonly exportTab = signal<'none' | 'mermaid' | 'svg' | 'schema'>('none');
  readonly showSnapshot = signal(false);
  readonly dropMenu = signal<{
    event: NFlowConnectionDropEvent;
    x: number;
    y: number;
  } | null>(null);
  readonly lastEvent = signal(
    'v0.6.0: prueba el preset "Approval Subflow" para insertar en cable, borrar reconectando vecinos, fijar nodos y extraer/reusar subflows con Undo en 1 paso.',
  );

  readonly quickAddCatalog: readonly NFlowQuickAddItem[] = [
    {
      id: 'agent',
      type: 'workflow',
      label: 'AI Agent',
      subtitle: 'LLM reasoning & synthesis step',
      category: 'AI',
      badge: 'Agent',
      defaultData: {
        title: 'AI Agent',
        subtitle: 'LLM reasoning step',
        kind: 'agent',
        icon: 'sparkles',
        badge: 'Agent',
        status: 'online',
        latency: '85ms',
      } satisfies WorkflowNodeData,
    },
    {
      id: 'tool',
      type: 'workflow',
      label: 'API Tool Runner',
      subtitle: 'Sandboxed external function call',
      category: 'Tools',
      badge: 'Tool',
      defaultData: {
        title: 'API Tool Runner',
        subtitle: 'Sandboxed function call',
        kind: 'tool',
        icon: 'terminal',
        badge: 'Tool',
        status: 'online',
        latency: '140ms',
      } satisfies WorkflowNodeData,
    },
    {
      id: 'router',
      type: 'workflow',
      label: 'Intent Router',
      subtitle: 'Conditional multi-branch router',
      category: 'Flow',
      badge: 'Router',
      defaultData: {
        title: 'Intent Router',
        subtitle: 'Classify & route branch',
        kind: 'router',
        icon: 'git-branch',
        badge: 'Router',
        status: 'online',
        latency: '42ms',
      } satisfies WorkflowNodeData,
    },
    {
      id: 'output',
      type: 'workflow',
      label: 'Response Synthesizer',
      subtitle: 'Verified streaming output sink',
      category: 'Output',
      badge: 'Output',
      defaultData: {
        title: 'Response Synthesizer',
        subtitle: 'Final response sink',
        kind: 'output',
        icon: 'cpu',
        badge: 'Output',
        status: 'online',
        latency: '220ms',
      } satisfies WorkflowNodeData,
    },
  ];

  private collabTimer: ReturnType<typeof setInterval> | null = null;

  readonly exportedText = computed(() => {
    const tab = this.exportTab();
    const flow = this.flowRef();
    if (tab === 'none' || !flow) {
      return '';
    }
    this.nodes();
    this.edges();
    if (tab === 'mermaid') {
      return flow.exportMermaid({ direction: 'LR' });
    }
    if (tab === 'svg') {
      return flow.exportSvg({ theme: 'dark' });
    }
    return JSON.stringify(flow.exportJsonSchema(), null, 2);
  });

  private baselineSnapshot: Pick<NFlowSnapshot, 'nodes' | 'edges'> = {
    nodes: createInitialNodes(),
    edges: createInitialEdges(),
  };

  readonly diffSummary = computed(
    () => this.flowRef()?.graphDiff()?.summary ?? null,
  );

  readonly presets = [
    { id: 'workflow', label: 'AI Workflow' },
    { id: 'approval', label: 'Approval Subflow' },
    { id: '500', label: '500 Nodes' },
    { id: '1500', label: '1.5k Nodes' },
    { id: '5000', label: '5k Nodes' },
  ] as const;

  readonly savedSubflows = computed(
    () => this.flowRef()?.savedSubflows() ?? [],
  );

  readonly perfStats = computed(
    () =>
      this.flowRef()?.performanceStats() ?? {
        totalNodes: this.nodes().length,
        renderedNodes: this.nodes().length,
        culledNodes: 0,
        totalEdges: this.edges().length,
        renderedEdges: this.edges().length,
        lodLevel: 'full' as const,
        edgeRenderer: this.canvasEdgeLayer() ? ('canvas' as const) : ('svg' as const),
      },
  );

  readonly edgeTypes: readonly NFlowEdgeType[] = [
    'smart',
    'bezier',
    'smoothstep',
    'step',
    'straight',
    'simplebezier',
  ];

  readonly animations: readonly NFlowEdgeAnimation[] = [
    'none',
    'dash',
    'pulse',
    'both',
  ];

  readonly bgVariants: readonly NFlowBackgroundVariant[] = [
    'dots',
    'lines',
    'cross',
  ];

  readonly defaultEdgeOptions = computed<NFlowDefaultEdgeOptions>(() => ({
    type: this.edgeType(),
    animation: this.animation(),
    markerEnd: 'arrowclosed',
    pulseDuration: 2.1,
  }));

  readonly selectedCount = computed(
    () =>
      this.nodes().filter((n) => n.selected).length +
      this.edges().filter((e) => e.selected).length,
  );

  readonly snapshotJson = computed(() => {
    if (!this.showSnapshot()) {
      return '';
    }
    const snap = this.flowRef()?.toObject() ?? {
      nodes: this.nodes(),
      edges: this.edges(),
      viewport: { x: 0, y: 0, zoom: 1 },
    };
    return JSON.stringify(snap, null, 2);
  });

  private addedCounter = 1;

  readonly validateConnection = (connection: NFlowConnection): boolean => {
    if (connection.source === connection.target) {
      return false;
    }
    return !this.edges().some((edge) => isSameConnection(edge, connection));
  };

  readonly minimapNodeColor = (node: NFlowNode): string => {
    const data = node.data as WorkflowNodeData | undefined;
    switch (data?.kind) {
      case 'trigger':
        return '#4285f4';
      case 'router':
        return '#7b5cf6';
      case 'agent':
        return '#d946ef';
      case 'tool':
        return '#fbbc05';
      case 'output':
        return '#34a853';
      default:
        return '#669df6';
    }
  };

  onConnect(connection: NFlowConnection): void {
    this.lastEvent.set(
      `Conectado ${connection.source} (${connection.sourceHandle ?? 'default'}) -> ${connection.target} (${connection.targetHandle ?? 'default'})`,
    );
  }

  onEdgeReconnect(event: {
    oldEdge: NFlowEdge;
    newConnection: NFlowConnection;
  }): void {
    this.lastEvent.set(
      `Edge ${event.oldEdge.id} reconectado -> ${event.newConnection.source} a ${event.newConnection.target}`,
    );
  }

  autoLayout(direction: NFlowLayoutDirection): void {
    this.flowRef()?.autoLayout({ direction });
    this.lastEvent.set(`Auto-Layout aplicado en dirección ${direction}.`);
  }

  toggleHelperLines(): void {
    this.helperLines.update((value) => !value);
  }

  toggleProximityConnect(): void {
    this.proximityConnect.update((value) => !value);
  }

  toggleCulling(): void {
    this.onlyRenderVisible.update((value) => !value);
  }

  toggleLod(): void {
    this.lodEnabled.update((value) => !value);
  }

  toggleCanvasEdges(): void {
    this.canvasEdgeLayer.update((value) => !value);
  }

  loadPreset(preset: 'workflow' | 'approval' | '500' | '1500' | '5000'): void {
    this.activePreset.set(preset);
    this.dropMenu.set(null);
    this.diffActive.set(false);
    this.flowRef()?.clearExecution();
    this.flowRef()?.clearGraphDiff();

    if (preset === 'approval') {
      this.edgeType.set('smoothstep');
      this.animation.set('pulse');
      this.canvasEdgeLayer.set(false);
      const approvalNodes: NFlowNode[] = [
        {
          id: 'req',
          type: 'workflow',
          pinned: true,
          position: { x: 40, y: 150 },
          data: {
            title: 'Purchase Request',
            subtitle: 'Pinned ingress anchor',
            kind: 'trigger',
            icon: 'sparkles',
            badge: 'Trigger',
            status: 'online',
            latency: '10ms',
          } satisfies WorkflowNodeData,
        },
        {
          id: 'policy',
          type: 'workflow',
          selected: true,
          position: { x: 310, y: 110 },
          data: {
            title: 'Policy Check',
            subtitle: 'Budget & compliance rule',
            kind: 'agent',
            icon: 'shield',
            badge: 'Approval',
            status: 'online',
            latency: '44ms',
          } satisfies WorkflowNodeData,
        },
        {
          id: 'manager',
          type: 'workflow',
          selected: true,
          position: { x: 580, y: 195 },
          data: {
            title: 'Manager Sign-off',
            subtitle: 'Human-in-the-loop gate',
            kind: 'router',
            icon: 'git-branch',
            badge: 'Approval',
            status: 'online',
            latency: '120ms',
          } satisfies WorkflowNodeData,
        },
        {
          id: 'audit',
          type: 'workflow',
          selected: true,
          position: { x: 850, y: 120 },
          data: {
            title: 'Audit Trail',
            subtitle: 'Signed compliance record',
            kind: 'tool',
            icon: 'terminal',
            badge: 'Approval',
            status: 'online',
            latency: '32ms',
          } satisfies WorkflowNodeData,
        },
        {
          id: 'fulfill',
          type: 'workflow',
          position: { x: 1120, y: 150 },
          data: {
            title: 'Fulfill Order',
            subtitle: 'Execute approved order',
            kind: 'output',
            icon: 'cpu',
            badge: 'Output',
            status: 'online',
            latency: '85ms',
          } satisfies WorkflowNodeData,
        },
      ];
      const approvalEdges: NFlowEdge[] = [
        { id: 'e-req-policy', source: 'req', sourceHandle: 'out', target: 'policy', targetHandle: 'in', label: 'request' },
        { id: 'e-policy-mgr', source: 'policy', sourceHandle: 'out', target: 'manager', targetHandle: 'in', label: 'compliant' },
        { id: 'e-mgr-audit', source: 'manager', sourceHandle: 'out', target: 'audit', targetHandle: 'in', label: 'approved' },
        { id: 'e-audit-fulfill', source: 'audit', sourceHandle: 'out', target: 'fulfill', targetHandle: 'in', label: 'cleared' },
      ];
      this.baselineSnapshot = { nodes: approvalNodes, edges: approvalEdges };
      this.nodes.set(approvalNodes);
      this.edges.set(approvalEdges);
      this.lastEvent.set(
        'Preset Approval Branch cargado: [Policy Check, Manager Sign-off, Audit Trail] preseleccionados. Pulsa "Extract Subflow", "Reuse x2" y "Undo (1 Step)".',
      );
      queueMicrotask(() => this.flowRef()?.fitView());
      return;
    }

    if (preset === 'workflow') {
      this.edgeType.set('smart');
      this.animation.set('both');
      this.canvasEdgeLayer.set(false);
      const initialNodes = createInitialNodes();
      const initialEdges = createInitialEdges();
      this.baselineSnapshot = { nodes: initialNodes, edges: initialEdges };
      this.nodes.set(initialNodes);
      this.edges.set(initialEdges);
      this.lastEvent.set('Cargado preset AI Workflow con subflow colapsable, ruteo smart y trazas v0.4.0.');
      queueMicrotask(() => this.flowRef()?.fitView());
      return;
    }

    const count = Number(preset);
    const graph = generateStressGraph(count);
    this.edgeType.set('bezier');
    this.animation.set('none');
    this.onlyRenderVisible.set(true);
    this.lodEnabled.set(true);
    this.canvasEdgeLayer.set(true);
    this.nodes.set(graph.nodes);
    this.edges.set(graph.edges);
    this.lastEvent.set(
      `Benchmark High-Scale: ${graph.nodes.length} nodos y ${graph.edges.length} edges cargados con Quadtree Culling + LOD + Canvas 2D.`,
    );
    queueMicrotask(() =>
      this.flowRef()?.setViewport({ x: 40, y: 40, zoom: 0.72 }),
    );
  }

  groupSelected(): void {
    const group = this.flowRef()?.groupSelectedNodes({
      label: `Subflow #${this.addedCounter++}`,
    });
    if (group) {
      this.lastEvent.set(`Subflow "${group.id}" creado con los nodos seleccionados.`);
    } else {
      this.lastEvent.set('Selecciona 1 o más nodos raíz (Shift+Drag) para agruparlos.');
    }
  }

  onConnectDropOnPane(event: NFlowConnectionDropEvent): void {
    const origin = this.flowRef()?.store.containerOrigin() ?? { x: 0, y: 0 };
    this.dropMenu.set({
      event,
      x: Math.max(12, event.screenPosition.x - origin.x),
      y: Math.max(12, event.screenPosition.y - origin.y),
    });
  }

  createNodeFromDrop(kind: 'agent' | 'tool' | 'router' | 'output'): void {
    const pending = this.dropMenu();
    this.dropMenu.set(null);
    const flow = this.flowRef();
    if (!pending || !flow) {
      return;
    }

    const idx = this.addedCounter++;
    const id = `${kind}-${idx}`;
    const metaMap = {
      agent: { title: `AI Agent #${idx}`, subtitle: 'LLM reasoning step', icon: 'sparkles', badge: 'Agent' },
      tool: { title: `Tool Call #${idx}`, subtitle: 'External API integration', icon: 'terminal', badge: 'Tool' },
      router: { title: `Router #${idx}`, subtitle: 'Conditional branch', icon: 'git-branch', badge: 'Router' },
      output: { title: `Output #${idx}`, subtitle: 'Final response sink', icon: 'cpu', badge: 'Output' },
    } as const;
    const meta = metaMap[kind];

    const newNode: NFlowNode<WorkflowNodeData> = {
      id,
      type: 'workflow',
      position: {
        x: Math.round(pending.event.flowPosition.x - 12),
        y: Math.round(pending.event.flowPosition.y - 44),
      },
      data: {
        ...meta,
        kind,
        status: 'online',
        latency: `${45 + idx * 10}ms`,
      },
    };

    flow.store.addNodes([newNode]);

    const connection: NFlowConnection =
      pending.event.fromHandleType === 'source'
        ? {
            source: pending.event.fromNodeId,
            sourceHandle: pending.event.fromHandleId,
            target: id,
            targetHandle: 'in',
          }
        : {
            source: id,
            sourceHandle: 'out',
            target: pending.event.fromNodeId,
            targetHandle: pending.event.fromHandleId,
          };

    flow.store.addEdges([connection], false);
    this.lastEvent.set(
      `Drop-to-Add: creado "${meta.title}" y conectado automáticamente.`,
    );
  }

  closeDropMenu(): void {
    this.dropMenu.set(null);
  }

  simulateRun(): void {
    const flow = this.flowRef();
    if (!flow || this.isSimulating()) {
      return;
    }
    if (this.activePreset() !== 'workflow') {
      this.loadPreset('workflow');
    }

    this.isSimulating.set(true);
    flow.clearGraphDiff();
    this.diffActive.set(false);

    const runId = `run-${Date.now()}`;
    flow.startExecutionTrace(runId, 'AI Pipeline Trace');

    const now = Date.now();
    const script: Omit<NFlowExecutionEvent, 'id' | 'timestamp'>[] = [
      { kind: 'run-start', label: 'Pipeline triggered by user prompt' },
      {
        kind: 'node-status',
        nodeId: 'trigger',
        status: 'running',
        label: 'User Prompt · parsing ingress',
        inputPayload: { userId: 'u_92', prompt: 'Summarize Q4 latency regressions' },
      },
      {
        kind: 'node-status',
        nodeId: 'trigger',
        status: 'success',
        label: 'User Prompt · completed (14ms)',
        latencyMs: 14,
        tokens: 28,
        outputPayload: { normalizedPrompt: 'Summarize Q4 latency regressions', locale: 'es-ES' },
      },
      {
        kind: 'edge-transfer',
        edgeId: 'e-trigger-router',
        status: 'success',
        label: 'Prompt payload → Intent Router',
        payloadLabel: 'prompt (28t)',
        tokens: 28,
        latencyMs: 6,
        payload: { normalizedPrompt: 'Summarize Q4 latency regressions', priority: 'high' },
      },
      {
        kind: 'node-status',
        nodeId: 'router',
        status: 'running',
        label: 'Intent Router · classifying branches',
        inputPayload: { normalizedPrompt: 'Summarize Q4 latency regressions' },
      },
      {
        kind: 'node-status',
        nodeId: 'router',
        status: 'success',
        label: 'Intent Router · routed to RAG + Tool',
        latencyMs: 52,
        tokens: 146,
        costUsd: 0.00022,
        outputPayload: { branches: ['rag', 'tools'], confidence: 0.96 },
      },
      {
        kind: 'edge-transfer',
        edgeId: 'e-router-rag',
        status: 'success',
        label: 'Semantic query → Vector Retriever',
        payloadLabel: 'topK: 8 chunks',
        tokens: 64,
        latencyMs: 11,
        payload: { query: 'Q4 latency regressions p95', topK: 8, namespace: 'telemetry-v4' },
      },
      {
        kind: 'edge-transfer',
        edgeId: 'e-router-tool',
        status: 'success',
        label: 'Action request → API Tool Runner',
        payloadLabel: 'metrics.query()',
        tokens: 48,
        latencyMs: 9,
        payload: { fn: 'metrics.query', window: '90d', percentile: 'p95' },
      },
      {
        kind: 'node-status',
        nodeId: 'rag-node',
        status: 'running',
        label: 'Vector Retriever · searching embeddings',
      },
      {
        kind: 'node-status',
        nodeId: 'tool-node',
        status: 'running',
        label: 'API Tool Runner · fetching metrics',
      },
      {
        kind: 'node-status',
        nodeId: 'rag-node',
        status: 'success',
        label: 'Vector Retriever · 8 chunks retrieved',
        latencyMs: 118,
        tokens: 890,
        costUsd: 0.00045,
        outputPayload: { matches: 8, topScore: 0.93, sources: ['postmortem-q4.md', 'edge-cache.md'] },
      },
      {
        kind: 'node-status',
        nodeId: 'tool-node',
        status: 'success',
        label: 'API Tool Runner · p95 delta computed',
        latencyMs: 215,
        tokens: 312,
        costUsd: 0.00018,
        outputPayload: { p95BeforeMs: 142, p95AfterMs: 198, regressionPct: '+39.4%' },
      },
      {
        kind: 'edge-transfer',
        edgeId: 'e-rag-synth',
        status: 'success',
        label: 'Context chunks → Synthesizer',
        payloadLabel: '8 chunks (890t)',
        tokens: 890,
        latencyMs: 14,
        payload: { chunks: 8, citations: ['postmortem-q4.md', 'edge-cache.md'] },
      },
      {
        kind: 'edge-transfer',
        edgeId: 'e-tool-synth',
        status: 'success',
        label: 'Metrics result → Synthesizer',
        payloadLabel: 'p95: +39.4%',
        tokens: 312,
        latencyMs: 8,
        payload: { p95BeforeMs: 142, p95AfterMs: 198, delta: '+56ms' },
      },
      {
        kind: 'node-status',
        nodeId: 'synth',
        status: 'running',
        label: 'Response Synthesizer · streaming answer',
      },
      {
        kind: 'node-status',
        nodeId: 'synth',
        status: 'success',
        label: 'Response Synthesizer · verified output',
        latencyMs: 320,
        tokens: 1420,
        costUsd: 0.00215,
        outputPayload: {
          summary: 'Q4 p95 latency rose +39.4% (+56ms) due to cold edge cache misses.',
          grounded: true,
          citations: 2,
        },
      },
      {
        kind: 'run-complete',
        status: 'success',
        label: 'Pipeline completed · scrub timeline to replay',
      },
    ];

    this.lastEvent.set(
      'Ejecutando traza AI paso a paso... Haz clic en cualquier badge de nodo o edge para abrir el Payload Inspector.',
    );

    const timers: ReturnType<typeof setTimeout>[] = [];
    script.forEach((step, idx) => {
      const timer = setTimeout(() => {
        flow.recordExecutionEvent({
          ...step,
          id: `${runId}-evt-${idx}`,
          timestamp: now + idx * 240,
        });
        if (idx === script.length - 1) {
          this.isSimulating.set(false);
          this.lastEvent.set(
            'Traza completada: usa la barra inferior para Time-Travel Replay o haz clic en un edge {} para inspeccionar su payload.',
          );
        }
      }, idx * 220);
      timers.push(timer);
    });

    this.destroyRef.onDestroy(() => timers.forEach((t) => clearTimeout(t)));
  }

  toggleVisualDiff(): void {
    const flow = this.flowRef();
    if (!flow) {
      return;
    }
    if (this.diffActive()) {
      flow.clearGraphDiff();
      this.diffActive.set(false);
      this.lastEvent.set('Visual Graph Diff desactivado.');
      return;
    }
    const diff = flow.compareWithSnapshot(this.baselineSnapshot);
    this.diffActive.set(true);
    const s = diff.summary;
    this.lastEvent.set(
      s.hasChanges
        ? `Visual Diff activo: +${s.addedNodes} nodos, ~${s.modifiedNodes} modificados, -${s.removedNodes} eliminados, +${s.addedEdges} edges.`
        : 'Visual Diff activo: sin cambios respecto al snapshot base (mueve o añade un nodo y vuelve a comparar).',
    );
  }

  openQuickAddMenu(): void {
    this.flowRef()?.openQuickAdd();
  }

  onQuickAddSpawned(evt: { item: NFlowQuickAddItem; node: NFlowNode }): void {
    this.lastEvent.set(
      `Quick-Add: insertado "${evt.item.label}" (${evt.node.id}) con conexión automática si proviene de un wire drop.`,
    );
  }

  toggleCollabPeers(): void {
    const flow = this.flowRef();
    if (!flow) {
      return;
    }
    if (this.collabActive()) {
      if (this.collabTimer) {
        clearInterval(this.collabTimer);
        this.collabTimer = null;
      }
      flow.disconnectCollab();
      this.collabActive.set(false);
      this.lastEvent.set('Simulación Multiplayer desconectada.');
      return;
    }

    const bus = createInMemoryCollabBus();
    flow.connectCollab(bus.createAdapter('local'), {
      peerId: 'local',
      name: 'You',
      color: '#669df6',
    });
    this.collabActive.set(true);

    let tick = 0;
    const emitPeers = () => {
      tick++;
      bus.broadcast({
        type: 'peer-presence',
        timestamp: tick,
        peer: {
          peerId: 'peer-elena',
          name: 'Elena · Prompt Eng',
          color: '#34d399',
          cursor: {
            x: 340 + Math.cos(tick * 0.45) * 140,
            y: 190 + Math.sin(tick * 0.45) * 85,
          },
          selectedNodeIds: tick % 4 < 2 ? ['router'] : ['rag-node'],
          lastSeen: tick,
        },
      });
      bus.broadcast({
        type: 'peer-presence',
        timestamp: tick,
        peer: {
          peerId: 'peer-marco',
          name: 'Marco · Infra',
          color: '#f59e0b',
          cursor: {
            x: 780 + Math.sin(tick * 0.35) * 120,
            y: 230 + Math.cos(tick * 0.35) * 90,
          },
          selectedNodeIds: ['synth'],
          lastSeen: tick,
        },
      });
    };

    emitPeers();
    this.collabTimer = setInterval(emitPeers, 350);
    this.destroyRef.onDestroy(() => {
      if (this.collabTimer) {
        clearInterval(this.collabTimer);
        this.collabTimer = null;
      }
    });
    this.lastEvent.set(
      'Multiplayer activo: 2 colaboradores simulados con cursores y selección remota en vivo.',
    );
  }

  toggleExport(tab: 'mermaid' | 'svg' | 'schema'): void {
    this.exportTab.update((curr) => (curr === tab ? 'none' : tab));
  }

  reimportCurrentMermaid(): void {
    const flow = this.flowRef();
    if (!flow) {
      return;
    }
    const mermaid = flow.exportMermaid({ direction: 'LR' });
    const res = flow.importMermaid(mermaid);
    this.lastEvent.set(
      `Mermaid re-importado bidireccionalmente: ${res.nodes.length} nodos y ${res.edges.length} edges.`,
    );
    queueMicrotask(() => flow.fitView());
  }

  insertOnSelectedWire(): void {
    const flow = this.flowRef();
    if (!flow) return;
    const edge =
      this.edges().find((e) => e.selected) ?? this.edges()[0];
    if (!edge) return;
    const idx = this.addedCounter++;
    const inserted = flow.insertNodeOnEdge(
      edge.id,
      {
        id: `inline-${idx}`,
        type: 'workflow',
        position: { x: 0, y: 0 },
        data: {
          title: `Risk Check #${idx}`,
          subtitle: 'Inserted directly on wire',
          kind: 'agent',
          icon: 'shield',
          badge: 'Inline',
          status: 'online',
          latency: '29ms',
        } satisfies WorkflowNodeData,
      },
      { targetHandle: 'in', sourceHandle: 'out' },
    );
    if (inserted) {
      this.lastEvent.set(
        `Nodo "${inserted.id}" insertado directamente sobre el cable "${edge.id}" (A → X → B).`,
      );
    }
  }

  deleteAndHealSelected(): void {
    const flow = this.flowRef();
    if (!flow) return;
    const selected = this.nodes().filter((n) => n.selected);
    const targetIds =
      selected.length > 0
        ? selected.map((n) => n.id)
        : this.nodes().length > 2
          ? [this.nodes()[1].id]
          : [];
    if (targetIds.length === 0) return;
    const healed = flow.deleteNodesAndReconnect(targetIds);
    this.lastEvent.set(
      `Borrado con reconexión automática: ${targetIds.length} nodo(s) eliminado(s), ${healed.length} conexión(es) vecinas restauradas.`,
    );
  }

  togglePinSelected(): void {
    const flow = this.flowRef();
    if (!flow) return;
    const target = this.nodes().find((n) => n.selected) ?? this.nodes()[0];
    if (!target) return;
    const pinned = flow.togglePinNode(target.id);
    this.lastEvent.set(
      `Nodo "${target.id}" ${pinned ? 'fijado (Pinned)' : 'desfijado'}. Los nodos fijados no se mueven al reordenar ramas.`,
    );
  }

  rearrangeActiveBranch(): void {
    const flow = this.flowRef();
    if (!flow) return;
    const root = this.nodes().find((n) => n.selected)?.id ?? this.nodes()[0]?.id ?? null;
    flow.rearrangeBranch(root, { direction: 'LR', rankSep: 100, nodeSep: 72 });
    this.lastEvent.set(
      `Rama reordenada desde "${root ?? 'root'}" manteniendo intactos todos los nodos fijados (Pinned).`,
    );
  }

  extractApprovalBranch(): void {
    const flow = this.flowRef();
    if (!flow) return;
    const selectedIds = this.nodes()
      .filter((n) => n.selected && n.type !== 'group' && n.type !== 'subflow')
      .map((n) => n.id);
    const fallbackIds = ['policy', 'manager', 'audit'].filter((id) =>
      this.nodes().some((n) => n.id === id),
    );
    const ids = selectedIds.length > 0 ? selectedIds : fallbackIds;
    if (ids.length === 0) {
      this.loadPreset('approval');
      return;
    }
    const extracted = flow.extractSubflow({
      id: 'approval-gate',
      name: 'Approval Gate',
      description: 'Reusable approval branch with named ports',
      nodeIds: ids,
    });
    if (extracted) {
      this.lastEvent.set(
        `Subflow reusable "${extracted.definition.name}" extraído (${extracted.definition.inputs.length} input, ${extracted.definition.outputs.length} output). Puedes reusarlo o hacer Undo en 1 paso.`,
      );
    }
  }

  reuseApprovalTwice(): void {
    const flow = this.flowRef();
    if (!flow) return;
    const def = this.savedSubflows()[this.savedSubflows().length - 1];
    if (!def) {
      this.extractApprovalBranch();
    }
    const activeDef = flow.savedSubflows()[flow.savedSubflows().length - 1];
    if (!activeDef) return;
    const c1 = flow.instantiateSavedSubflow(activeDef.id, { x: 420, y: 310 });
    const c2 = flow.instantiateSavedSubflow(activeDef.id, { x: 740, y: 310 });
    if (c1 && c2) {
      this.lastEvent.set(
        `Subflow "${activeDef.name}" reutilizado 2 veces (${c1.id} y ${c2.id}) con puertos nombrados listos para conectar.`,
      );
    }
  }

  undoLastStep(): void {
    const ok = this.flowRef()?.undo();
    this.lastEvent.set(
      ok
        ? 'Undo aplicado en 1 paso (Ctrl+Z).'
        : 'No hay más pasos en el historial de Undo.',
    );
  }

  addAgentNode(): void {
    const idx = this.addedCounter++;
    const newNode: NFlowNode<WorkflowNodeData> = {
      id: `step-${idx}`,
      type: 'workflow',
      position: {
        x: 340 + ((idx * 44) % 260),
        y: 390 + ((idx * 28) % 120),
      },
      data: {
        title: `Guardrail #${idx}`,
        subtitle: 'PII & policy validator',
        kind: 'agent',
        icon: 'shield',
        badge: 'Agent',
        status: 'online',
        latency: `${35 + idx * 12}ms`,
      },
    };
    this.nodes.update((list) => [...list, newNode]);
    this.lastEvent.set(`Nodo "${newNode.data.title}" añadido al canvas.`);
  }

  fitView(): void {
    this.flowRef()?.fitView();
  }

  resetFlow(): void {
    const initialNodes = createInitialNodes();
    const initialEdges = createInitialEdges();
    this.baselineSnapshot = { nodes: initialNodes, edges: initialEdges };
    this.nodes.set(initialNodes);
    this.edges.set(initialEdges);
    this.diffActive.set(false);
    this.flowRef()?.clearExecution();
    this.flowRef()?.clearGraphDiff();
    this.lastEvent.set('Flujo restablecido a la plantilla inicial.');
    queueMicrotask(() => this.flowRef()?.fitView());
  }

  toggleSnapToGrid(): void {
    this.snapToGrid.update((value) => !value);
  }

  toggleSnapshot(): void {
    this.showSnapshot.update((value) => !value);
  }
}
