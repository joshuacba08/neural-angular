import {
  ChangeDetectionStrategy,
  Component,
  computed,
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
  type NFlowDefaultEdgeOptions,
  type NFlowEdge,
  type NFlowEdgeAnimation,
  type NFlowEdgeType,
  type NFlowNode,
  type NFlowNodeTypes,
} from '@neural/angular-flow';
import { NBadge, NButton, NIcon } from '@neural/angular-ui';

import {
  WorkflowNodeComponent,
  type WorkflowNodeData,
} from './workflow-node.component';

function createInitialNodes(): NFlowNode<WorkflowNodeData>[] {
  return [
    {
      id: 'trigger',
      type: 'workflow',
      position: { x: 40, y: 185 },
      data: {
        title: 'User Prompt',
        subtitle: 'Webhook / Chat ingress',
        kind: 'trigger',
        icon: 'sparkles',
        badge: 'Trigger',
        status: 'online',
        latency: '12ms',
      },
    },
    {
      id: 'router',
      type: 'workflow',
      position: { x: 350, y: 155 },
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
      },
    },
    {
      id: 'rag-node',
      type: 'workflow',
      position: { x: 690, y: 60 },
      data: {
        title: 'Vector Retriever',
        subtitle: 'Top-8 semantic chunks',
        kind: 'agent',
        icon: 'database',
        badge: 'RAG',
        status: 'online',
        latency: '115ms',
      },
    },
    {
      id: 'tool-node',
      type: 'workflow',
      position: { x: 690, y: 270 },
      data: {
        title: 'API Tool Runner',
        subtitle: 'Sandboxed function call',
        kind: 'tool',
        icon: 'terminal',
        badge: 'Tool',
        status: 'busy',
        latency: '240ms',
      },
    },
    {
      id: 'synth',
      type: 'workflow',
      position: { x: 1020, y: 185 },
      data: {
        title: 'Response Synthesizer',
        subtitle: 'Stream final verified answer',
        kind: 'output',
        icon: 'cpu',
        badge: 'Output',
        status: 'online',
        latency: '310ms',
      },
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

  readonly nodeTypes: NFlowNodeTypes = {
    workflow: WorkflowNodeComponent,
  };

  readonly nodes = signal<NFlowNode[]>(createInitialNodes());
  readonly edges = signal<NFlowEdge[]>(createInitialEdges());

  readonly edgeType = signal<NFlowEdgeType>('smoothstep');
  readonly animation = signal<NFlowEdgeAnimation>('both');
  readonly bgVariant = signal<NFlowBackgroundVariant>('dots');
  readonly snapToGrid = signal(false);
  readonly showSnapshot = signal(false);
  readonly lastEvent = signal(
    'Arrastra desde cualquier puerto para probar la imantación magnética.',
  );

  readonly edgeTypes: readonly NFlowEdgeType[] = [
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
