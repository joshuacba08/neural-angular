import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowContextMenuComponent,
  NFlowControlsComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-menu-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowContextMenuComponent,
    NFlowControlsComponent,
  ],
  template: `
    <n-flow [(nodes)]="nodes" [(edges)]="edges" fitViewOnInit>
      <n-flow-background />
      <n-flow-controls />
      <n-flow-context-menu />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuFlow {
  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'order',
      type: 'input',
      position: { x: 0, y: 90 },
      data: { label: 'New order' },
    },
    { id: 'stock', position: { x: 300, y: 0 }, data: { label: 'Check stock' } },
    { id: 'pay', position: { x: 300, y: 180 }, data: { label: 'Charge card' } },
    {
      id: 'ship',
      type: 'output',
      position: { x: 600, y: 90 },
      data: { label: 'Ship' },
    },
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'order-stock', source: 'order', target: 'stock' },
    { id: 'order-pay', source: 'order', target: 'pay' },
    { id: 'stock-ship', source: 'stock', target: 'ship', label: 'in stock' },
    { id: 'pay-ship', source: 'pay', target: 'ship', label: 'paid' },
  ]);
}
