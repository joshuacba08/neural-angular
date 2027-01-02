import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowContextMenuComponent,
  NFlowControlsComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import { N_FLOW_LAYOUTS } from '@neuralangular/angular-flow/layouts';

/** Each one with its parent. */
const AREAS = {
  Museum: null,
  Visits: 'Museum',
  Tickets: 'Visits',
  Guides: 'Visits',
  Schools: 'Visits',
  Collection: 'Museum',
  Loans: 'Collection',
  Repairs: 'Collection',
  Laboratory: 'Repairs',
  Storage: 'Collection',
  Building: 'Museum',
  Security: 'Building',
  Cleaning: 'Building',
  Shop: 'Museum',
};

@Component({
  selector: 'app-layouts-flow',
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
      [layouts]="layouts"
      fitViewOnInit
    >
      <n-flow-background />
      <n-flow-controls />
      <n-flow-context-menu />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutsFlow {
  protected readonly layouts = N_FLOW_LAYOUTS;

  protected readonly nodes = signal<NFlowNode[]>(
    Object.keys(AREAS).map((id, i) => ({
      id,
      position: { x: ((i * 5) % 7) * 170, y: (i % 4) * 110 },
      data: { label: id },
    })),
  );

  protected readonly edges = signal<NFlowEdge[]>(
    Object.entries(AREAS).flatMap(([id, parent]) =>
      parent ? [{ id, source: parent, target: id }] : [],
    ),
  );
}
