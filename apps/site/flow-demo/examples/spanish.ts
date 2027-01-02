import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowContextMenuComponent,
  NFlowControlsComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

/** The app has `provideNFlowMessages(N_FLOW_MESSAGES_ES)` in its providers. */
@Component({
  selector: 'app-spanish-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowContextMenuComponent,
    NFlowControlsComponent,
  ],
  template: `
    <n-flow
      ariaLabel="Proceso de compra"
      [(nodes)]="nodes"
      [(edges)]="edges"
      fitViewOnInit
    >
      <n-flow-background />
      <n-flow-controls />
      <n-flow-context-menu />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpanishFlow {
  protected readonly nodes = signal<NFlowNode[]>([
    { id: 'pedido', position: { x: 0, y: 0 }, data: { label: 'Pedido' } },
    { id: 'pago', position: { x: 300, y: 0 }, data: { label: 'Pago' } },
    { id: 'envio', position: { x: 600, y: 0 }, data: { label: 'Envío' } },
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'pedido-pago', source: 'pedido', target: 'pago' },
    { id: 'pago-envio', source: 'pago', target: 'envio' },
  ]);
}
