import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowComponent,
  NFlowControlsComponent,
  generateStressGraph,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import { createWorkerLayout } from '@neuralangular/angular-flow/layouts';
import { NButton } from '@neuralangular/angular-ui';

// layout.worker.ts only has these two lines:
//   import { runLayoutWorker } from '@neuralangular/angular-flow/layouts';
//   runLayoutWorker();
const forces = createWorkerLayout(
  'force',
  () => new Worker(new URL('./layout.worker', import.meta.url), { type: 'module' }),
);

@Component({
  selector: 'app-worker-flow',
  imports: [NButton, NFlowComponent, NFlowControlsComponent],
  template: `
    <div class="bar">
      <n-button size="sm" (click)="flow.autoLayout({ layout: forces })">
        Arrange 1000 nodes
      </n-button>
      <p>You can move the canvas while it works. Escape cancels it.</p>
    </div>
    <n-flow
      #flow
      [(nodes)]="nodes"
      [(edges)]="edges"
      onlyRenderVisibleElements
      canvasEdgeLayer
      fitViewOnInit
      [minZoom]="0.02"
    >
      <n-flow-controls />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkerFlow {
  protected readonly forces = forces;
  private readonly graph = generateStressGraph(1000);
  protected readonly nodes = signal<NFlowNode[]>(this.graph.nodes);
  protected readonly edges = signal<NFlowEdge[]>(this.graph.edges);
}
