import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  N_FLOW_SHAPES,
  NFlowBackgroundComponent,
  NFlowComponent,
  type NFlowNode,
} from '@neuralangular/angular-flow';

const COLORS = ['#659bff', '#14b8a6', '#a855f7', '#f97316'];

@Component({
  selector: 'app-shapes-flow',
  imports: [NFlowBackgroundComponent, NFlowComponent],
  template: `
    <n-flow [(nodes)]="nodes" fitViewOnInit>
      <n-flow-background />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShapesFlow {
  protected readonly nodes = signal<NFlowNode[]>(
    N_FLOW_SHAPES.map(({ name }, i) => ({
      id: name,
      type: 'shape',
      position: { x: (i % 4) * 210, y: Math.floor(i / 4) * 140 },
      width: 150,
      height: 100,
      data: { title: name },
      appearance: {
        shape: name,
        color: COLORS[i % 4],
        // The text is black or white, the one that can be read on the fill.
        fill: i % 5 === 0 ? COLORS[i % 4] : undefined,
        strokeDash: i % 7 === 3 ? 'dashed' : 'solid',
      },
    })),
  );
}
