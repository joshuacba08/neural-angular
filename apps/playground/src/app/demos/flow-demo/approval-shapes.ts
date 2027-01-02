import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  injectNFlow,
  injectNFlowNode,
  NFlowShapeNodeComponent,
  type NFlowNode,
  type NFlowEdge,
  type NFlowShapeNodeData,
} from '@neural/angular-flow';

@Component({
  selector: 'app-approval-shape',
  standalone: true,
  imports: [NFlowShapeNodeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <n-flow-shape-node>
      @if (ctx.id === 'decision' && flow.interactive()) {
        <button type="button" (click)="decide('approve')">Aprobar</button>
        <button type="button" (click)="decide('revise')">Revisar</button>
      }
    </n-flow-shape-node>
  `,
  styles: `
    button {
      padding: 4px 7px;
      margin: 0 2px;
      border-radius: 10px;
      border: 1px solid var(--nf-border-strong);
      background: var(--nf-surface);
      color: var(--nf-text);
      cursor: pointer;
      font: 600 11px system-ui;
    }
    button:hover {
      border-color: var(--nf-primary-bright);
    }
  `,
})
export class ApprovalShape {
  protected readonly ctx = injectNFlowNode();
  protected readonly flow = injectNFlow();

  protected decide(branch: 'approve' | 'revise'): void {
    this.flow.recordHistorySnapshot();
    this.flow.updateNodeData(this.ctx.id, {
      badge: branch === 'approve' ? 'Aprobado' : 'En revisión',
    }, { history: false });
    this.flow.setEdges(
      this.flow
        .edges()
        .map((edge) =>
          edge.source === this.ctx.id
            ? {
                ...edge,
                animated: edge.sourceHandle === branch,
                strokeColor:
                  edge.sourceHandle === branch
                    ? branch === 'approve'
                      ? '#31c99a'
                      : '#f8a141'
                    : '#8892a5',
              }
            : edge,
        ),
    );
  }
}

export function approvalShapes(): {
  nodes: NFlowNode<NFlowShapeNodeData>[];
  edges: NFlowEdge[];
} {
  const input = { id: 'in', type: 'target' } as const;
  const output = { id: 'out', type: 'source' } as const;
  return {
    nodes: [
      {
        id: 'document',
        type: 'shape',
        position: { x: 0, y: 115 },
        width: 165,
        height: 150,
        shapePorts: [output],
        data: {
          title: 'Plan Q4',
          badge: 'PDF · v3',
          media: {
            kind: 'thumbnail',
            src: '/flow-report.svg',
            alt: 'Informe con ventas en aumento',
            fallback: 'PDF',
          },
        },
      },
      {
        id: 'reviewer',
        type: 'shape',
        position: { x: 225, y: 100 },
        width: 180,
        height: 180,
        appearance: { shape: 'circle', color: '#ae8aff' },
        data: {
          title: 'Ana López',
          badge: 'Responsable',
          media: {
            kind: 'avatar',
            src: '/flow-reviewer.svg',
            alt: 'Retrato de Ana López',
            fallback: 'AL',
          },
        },
      },
      {
        id: 'decision',
        type: 'shape',
        position: { x: 470, y: 70 },
        width: 290,
        height: 240,
        selected: true,
        appearance: { shape: 'rectangle', color: '#55bfff' },
        shapePorts: [
          input,
          { id: 'approve', type: 'source', label: 'Aprobar' },
          { id: 'revise', type: 'source', label: 'Revisar' },
        ],
        data: { title: '¿Publicar?', badge: 'Pendiente' },
      },
      {
        id: 'publish',
        type: 'shape',
        position: { x: 865, y: 30 },
        width: 180,
        height: 120,
        appearance: { shape: 'hexagon', color: '#31c99a' },
        shapePorts: [input],
        data: { title: 'Publicar', badge: 'Producción' },
      },
      {
        id: 'return',
        type: 'shape',
        position: { x: 865, y: 230 },
        width: 180,
        height: 120,
        appearance: { shape: 'hexagon', color: '#f8a141' },
        shapePorts: [input],
        data: { title: 'Devolver', badge: 'Edición' },
      },
    ],
    edges: [
      {
        id: 'send',
        source: 'document',
        target: 'reviewer',
        sourceHandle: 'out',
        targetHandle: 'in',
      },
      {
        id: 'review',
        source: 'reviewer',
        target: 'decision',
        sourceHandle: 'out',
        targetHandle: 'in',
      },
      {
        id: 'yes',
        source: 'decision',
        sourceHandle: 'approve',
        target: 'publish',
        targetHandle: 'in',
        label: 'Sí',
      },
      {
        id: 'no',
        source: 'decision',
        sourceHandle: 'revise',
        target: 'return',
        targetHandle: 'in',
        label: 'No',
      },
    ],
  };
}
