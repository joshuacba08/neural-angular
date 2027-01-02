import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-labels-flow',
  imports: [NFlowBackgroundComponent, NFlowComponent],
  template: `
    <n-flow [(nodes)]="nodes" [(edges)]="edges" fitViewOnInit>
      <n-flow-background />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabelsFlow {
  protected readonly nodes = signal<NFlowNode[]>([
    at('customer', 'Customer', 0, 0),
    at('order', 'Order', 500, 0),
    at('product', 'Product', 500, 200),
    at('supplier', 'Supplier', 0, 200),
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    {
      id: 'customer-order',
      source: 'customer',
      target: 'order',
      type: 'smoothstep',
      label: 'places',
      startLabel: '1',
      endLabel: '0..n',
      markerStart: 'bar',
      markerEnd: 'crowfoot',
    },
    {
      id: 'supplier-product',
      source: 'supplier',
      target: 'product',
      type: 'smoothstep',
      label: 'may offer',
      labelPosition: 0.3,
      startLabel: '0..n',
      endLabel: '0..n',
      markerStart: 'crowfoot',
      markerEnd: 'crowfoot',
      strokeDash: 'dashed',
    },
  ]);
}

function at(id: string, label: string, x: number, y: number): NFlowNode {
  return { id, position: { x, y }, data: { label } };
}
