import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowControlsComponent,
  NFlowPaletteComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import {
  N_FLOW_BPMN_SHAPES,
  N_FLOW_RELATIONS,
  type NFlowBpmnShape,
} from '@neuralangular/angular-flow/notations';

const symbol = (
  id: string,
  shape: NFlowBpmnShape,
  title: string,
  [x, y, width, height]: readonly [number, number, number, number],
  color = '#659bff',
): NFlowNode => ({
  id,
  type: 'shape',
  parentId: 'pool',
  position: { x, y },
  width,
  height,
  data: { title },
  appearance: { shape, color },
});

@Component({
  selector: 'app-bpmn-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowControlsComponent,
    NFlowPaletteComponent,
  ],
  template: `
    <n-flow [(nodes)]="nodes" [(edges)]="edges" [shapes]="shapes" [defaultEdgeOptions]="{ type: 'smoothstep' }" fitViewOnInit>
      <n-flow-background />
      <n-flow-palette [collapsed]="true" />
      <n-flow-controls />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BpmnFlow {
  protected readonly shapes = N_FLOW_BPMN_SHAPES;

  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'pool',
      type: 'lanes',
      position: { x: 0, y: 0 },
      width: 900,
      data: { title: 'Refund' },
      lanes: {
        lanes: [
          { id: 'customer', label: 'Customer', size: 130 },
          { id: 'shop', label: 'Shop', size: 220 },
        ],
      },
    },
    symbol('ask', 'bpmn-start-message', 'Request', [70, 64, 48, 48], '#3fb27f'),
    symbol('review', 'bpmn-user-task', 'Review', [170, 200, 130, 70]),
    symbol('ok', 'bpmn-exclusive', 'Is it right?', [350, 207, 56, 56], '#e0a33a'),
    symbol('pay', 'bpmn-service-task', 'Pay it back', [470, 200, 140, 70]),
    symbol('tell', 'bpmn-send-task', 'Explain why', [470, 300, 140, 60]),
    symbol('paid', 'bpmn-end', 'Gets the money', [700, 64, 48, 48], '#e5646e'),
    symbol('no', 'bpmn-end', 'Closed', [700, 306, 48, 48], '#e5646e'),
    symbol('store', 'bpmn-store', 'Payments', [790, 200, 64, 56], '#9a8cff'),
  ]);

  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'e1', source: 'ask', target: 'review' },
    { id: 'e2', source: 'review', target: 'ok' },
    { id: 'e3', source: 'ok', sourceHandle: 'out', target: 'pay', startLabel: 'Yes' },
    { id: 'e4', source: 'ok', sourceHandle: 'bottom', target: 'tell', startLabel: 'No' },
    { id: 'e5', source: 'pay', target: 'paid' },
    { id: 'e6', source: 'tell', target: 'no' },
    { id: 'e7', source: 'pay', target: 'store', ...N_FLOW_RELATIONS.dependency },
  ]);
}
