import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowControlsComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import {
  N_FLOW_RECORD_TYPES,
  N_FLOW_RELATIONS,
} from '@neuralangular/angular-flow/notations';

@Component({
  selector: 'app-tables-flow',
  imports: [NFlowBackgroundComponent, NFlowComponent, NFlowControlsComponent],
  template: `
    <n-flow
      [(nodes)]="nodes"
      [(edges)]="edges"
      [nodeTypes]="types"
      [defaultEdgeOptions]="newEdge"
      [isValidConnection]="sameType"
      fitViewOnInit
    >
      <n-flow-background />
      <n-flow-controls />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TablesFlow {
  protected readonly types = N_FLOW_RECORD_TYPES;
  protected readonly newEdge = N_FLOW_RELATIONS['one-to-many'];

  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'customer',
      type: 'entity',
      position: { x: 0, y: 40 },
      data: { title: 'customer' },
      record: {
        fields: [
          { id: 'id', name: 'id', type: 'uuid', key: 'primary' },
          { id: 'name', name: 'name', type: 'text' },
          { id: 'email', name: 'email', type: 'text' },
          { id: 'phone', name: 'phone', type: 'text', optional: true },
        ],
      },
    },
    {
      id: 'order',
      type: 'entity',
      position: { x: 300, y: 0 },
      data: { title: 'order' },
      record: {
        fields: [
          { id: 'id', name: 'id', type: 'uuid', key: 'primary' },
          { id: 'customer', name: 'customer_id', type: 'uuid', key: 'foreign' },
          { id: 'date', name: 'ordered_at', type: 'date' },
          { id: 'paid', name: 'paid_at', type: 'date', optional: true },
        ],
      },
    },
    {
      id: 'line',
      type: 'entity',
      position: { x: 620, y: 110 },
      data: { title: 'order_line' },
      record: {
        fields: [
          { id: 'order', name: 'order_id', type: 'uuid', key: 'both' },
          { id: 'product', name: 'product_id', type: 'uuid', key: 'both' },
          { id: 'amount', name: 'amount', type: 'int' },
        ],
      },
    },
    {
      id: 'product',
      type: 'entity',
      position: { x: 300, y: 230 },
      data: { title: 'product' },
      record: {
        fields: [
          { id: 'id', name: 'id', type: 'uuid', key: 'primary' },
          { id: 'name', name: 'name', type: 'text' },
          { id: 'price', name: 'price', type: 'decimal' },
        ],
      },
    },
  ]);

  protected readonly edges = signal<NFlowEdge[]>([
    {
      id: 'customer-order',
      source: 'customer',
      sourceHandle: 'id',
      target: 'order',
      targetHandle: 'customer',
      ...N_FLOW_RELATIONS['one-to-many'],
    },
    {
      id: 'order-line',
      source: 'order',
      sourceHandle: 'id',
      target: 'line',
      targetHandle: 'order',
      ...N_FLOW_RELATIONS['one-to-many'],
      markerEnd: 'oneormany',
    },
    {
      id: 'product-line',
      source: 'product',
      sourceHandle: 'id',
      target: 'line',
      targetHandle: 'product',
      ...N_FLOW_RELATIONS['one-to-many'],
    },
  ]);

  /** A foreign key has the type of the field that it points to. */
  protected readonly sameType = (connection: {
    source: string;
    target: string;
    sourceHandle?: string | null;
    targetHandle?: string | null;
  }): boolean => {
    const typeOf = (node: string, field?: string | null) =>
      this.nodes()
        .find(({ id }) => id === node)
        ?.record?.fields.find(({ id }) => id === field)?.type;
    const type = typeOf(connection.source, connection.sourceHandle);
    return !!type && type === typeOf(connection.target, connection.targetHandle);
  };
}
