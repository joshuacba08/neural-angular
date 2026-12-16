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
  NFlowMiniMapComponent,
  NFlowPanelComponent,
  isSameConnection,
  type NFlowBackgroundVariant,
  type NFlowConnection,
  type NFlowConnectionDropEvent,
  type NFlowDefaultEdgeOptions,
  type NFlowEdge,
  type NFlowEdgeAnimation,
  type NFlowEdgeType,
  type NFlowLayoutDirection,
  type NFlowNode,
  type NFlowNodeTypes,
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
    NFlowMiniMapComponent,
    NFlowPanelComponent,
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
  readonly isSimulating = signal(false);
  readonly showSnapshot = signal(false);
  readonly dropMenu = signal<{
    event: NFlowConnectionDropEvent;
    x: number;
    y: number;
  } | null>(null);
  readonly lastEvent = signal(
    'v0.2.0: colapsa el subflow, prueba el ruteo smart (A*), doble clic en un edge para waypoints o suelta un cable en el vacío.',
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
    this.isSimulating.set(true);
    const orderedIds = this.nodes().map((n) => n.id);
    for (const id of orderedIds) {
      flow.store.setNodeStatus(id, 'queued');
    }
    this.lastEvent.set('Ejecutando simulación del workflow paso a paso...');

    const timers: ReturnType<typeof setTimeout>[] = [];
    orderedIds.forEach((id, idx) => {
      const startTimer = setTimeout(() => {
        flow.store.setNodeStatus(id, 'running');
      }, idx * 550);
      const doneTimer = setTimeout(() => {
        flow.store.setNodeStatus(id, 'success');
        if (idx === orderedIds.length - 1) {
          this.isSimulating.set(false);
          this.lastEvent.set('Simulación completada: todos los nodos ejecutados con éxito.');
        }
      }, idx * 550 + 480);
      timers.push(startTimer, doneTimer);
    });

    this.destroyRef.onDestroy(() => timers.forEach((t) => clearTimeout(t)));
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
    this.nodes.set(createInitialNodes());
    this.edges.set(createInitialEdges());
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
