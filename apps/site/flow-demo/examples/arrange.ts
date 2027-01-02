import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import { NButton } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-arrange-flow',
  imports: [NButton, NFlowBackgroundComponent, NFlowComponent],
  template: `
    <div class="bar">
      <n-button size="sm" variant="outline" (click)="flow.alignSelected('top')">
        Align top
      </n-button>
      <n-button
        size="sm"
        variant="outline"
        (click)="flow.alignSelected('middle')"
      >
        Align middle
      </n-button>
      <n-button
        size="sm"
        variant="outline"
        (click)="flow.distributeSelected('horizontal')"
      >
        Same gap
      </n-button>
      <n-button
        size="sm"
        variant="outline"
        (click)="flow.reorderSelected('front')"
      >
        Bring to front
      </n-button>
      <n-button size="sm" variant="outline" (click)="flow.undo()">
        Undo
      </n-button>
    </div>
    <n-flow #flow [(nodes)]="nodes" fitViewOnInit>
      <n-flow-background />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArrangeFlow {
  protected readonly nodes = signal<NFlowNode[]>([
    at('draft', 'Draft', 0, 40),
    at('review', 'Review', 150, 70),
    at('approve', 'Approve', 480, 0),
    at('publish', 'Publish', 760, 110),
  ]);
}

function at(id: string, label: string, x: number, y: number): NFlowNode {
  return { id, position: { x, y }, data: { label }, selected: true };
}
