import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowContextMenuComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-route-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowContextMenuComponent,
  ],
  template: `
    <n-flow [(nodes)]="nodes" [(edges)]="edges" fitViewOnInit>
      <n-flow-background />
      <n-flow-context-menu />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RouteFlow {
  protected readonly nodes = signal<NFlowNode[]>([
    at('order', 'Order', 0, 0),
    at('stock', 'Stock', 480, 150),
    at('supplier', 'Supplier', 0, 300),
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    {
      id: 'order-stock',
      source: 'order',
      target: 'stock',
      type: 'smoothstep',
      markerEnd: 'arrowclosed',
      selected: true,
    },
    {
      id: 'supplier-stock',
      source: 'supplier',
      target: 'stock',
      type: 'bezier',
      markerEnd: 'arrowclosed',
      selected: true,
    },
  ]);
}

function at(id: string, label: string, x: number, y: number): NFlowNode {
  return { id, position: { x, y }, data: { label } };
}
