import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowContextMenuComponent,
  NFlowControlsComponent,
  type NFlowBuiltInShape,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

const step = (
  id: string,
  title: string,
  x: number,
  y: number,
  shape: NFlowBuiltInShape = 'rounded',
): NFlowNode => ({
  id,
  type: 'shape',
  parentId: 'order',
  position: { x, y },
  width: 150,
  height: 60,
  data: { title },
  appearance: { shape },
});

@Component({
  selector: 'app-lanes-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowContextMenuComponent,
    NFlowControlsComponent,
  ],
  template: `
    <n-flow
      [(nodes)]="nodes"
      [(edges)]="edges"
      [defaultEdgeOptions]="{ type: 'smart', markerEnd: 'arrowclosed' }"
      fitViewOnInit
    >
      <n-flow-background />
      <n-flow-controls />
      <n-flow-context-menu />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanesFlow {
  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'order',
      type: 'lanes',
      position: { x: 0, y: 0 },
      data: { title: 'An order' },
      lanes: {
        lanes: [
          { id: 'customer', label: 'Customer', size: 110, color: '#659bff' },
          { id: 'sales', label: 'Sales', size: 110, color: '#14b8a6' },
          { id: 'warehouse', label: 'Warehouse', size: 110, color: '#f97316' },
        ],
        phases: [
          { id: 'request', label: 'Request', size: 220 },
          { id: 'review', label: 'Review', size: 220 },
          { id: 'delivery', label: 'Delivery', size: 220 },
        ],
      },
    },
    // The position counts from the corner of the lanes.
    step('ask', 'Places the order', 80, 91, 'pill'),
    step('check', 'Checks the stock', 300, 201),
    step('approve', 'Approved?', 300, 311, 'diamond'),
    step('pack', 'Packs it', 520, 311),
    step('receive', 'Receives it', 520, 91, 'pill'),
  ]);

  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'e1', source: 'ask', target: 'check' },
    { id: 'e2', source: 'check', target: 'approve' },
    { id: 'e3', source: 'approve', target: 'pack', label: 'yes' },
    { id: 'e4', source: 'pack', target: 'receive' },
  ]);
}
