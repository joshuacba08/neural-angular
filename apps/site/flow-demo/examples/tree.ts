import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowHandleComponent,
  NFlowNodeTemplateDirective,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-tree-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowHandleComponent,
    NFlowNodeTemplateDirective,
  ],
  template: `
    <n-flow
      [(nodes)]="nodes"
      [(edges)]="edges"
      [defaultEdgeOptions]="{ type: 'tree' }"
      fitViewOnInit
    >
      <n-flow-background />
      <ng-template nFlowNodeTemplate="person" let-node="node">
        <n-flow-handle type="target" position="top" />
        <div class="person">{{ node.data['label'] }}</div>
        <n-flow-handle type="source" position="bottom" />
      </ng-template>
    </n-flow>
  `,
  styles: `
    .person {
      inline-size: 130px;
      box-sizing: border-box;
      padding: 0.75rem;
      border: 1px solid var(--nf-border-strong);
      border-radius: var(--nf-radius);
      background: var(--nf-surface);
      color: var(--nf-text);
      text-align: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeFlow {
  protected readonly nodes = signal<NFlowNode[]>([
    person('director', 'Director', 260, 0),
    person('design', 'Design', 0, 150),
    person('product', 'Product', 260, 150),
    person('sales', 'Sales', 520, 190),
    person('brand', 'Brand', -80, 300),
    person('web', 'Web', 80, 300),
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    reportsTo('director', 'design'),
    reportsTo('director', 'product'),
    reportsTo('director', 'sales'),
    reportsTo('design', 'brand'),
    reportsTo('design', 'web'),
  ]);
}

function person(id: string, label: string, x: number, y: number): NFlowNode {
  return { id, type: 'person', position: { x, y }, data: { label } };
}

function reportsTo(source: string, target: string): NFlowEdge {
  return { id: `${source}-${target}`, source, target };
}
