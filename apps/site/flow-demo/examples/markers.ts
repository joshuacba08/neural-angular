import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  type NFlowEdge,
  type NFlowMarkerType,
  type NFlowNode,
  type NFlowStrokeDash,
} from '@neuralangular/angular-flow';

const ENDS: readonly NFlowMarkerType[] = [
  'arrow',
  'arrowclosed',
  'triangle',
  'diamond',
  'diamondopen',
  'circle',
  'circleopen',
  'square',
  'bar',
  'crowfoot',
];
const STROKES: readonly NFlowStrokeDash[] = [
  'solid',
  'dashed',
  'dotted',
  'dashdot',
  [16, 4],
];

@Component({
  selector: 'app-markers-flow',
  imports: [NFlowBackgroundComponent, NFlowComponent],
  template: `
    <n-flow [(nodes)]="nodes" [(edges)]="edges" fitViewOnInit>
      <n-flow-background />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarkersFlow {
  protected readonly nodes = signal<NFlowNode[]>(
    ENDS.flatMap((end, i) => {
      const row = Math.floor(i / 2);
      const x = i % 2 === 0 ? 0 : 430;
      const y = row * 72;
      const stroke = STROKES[row];
      return [
        box(`from-${end}`, typeof stroke === 'string' ? stroke : '16, 4', x, y),
        box(`to-${end}`, end, x + 250, y),
      ];
    }),
  );
  protected readonly edges = signal<NFlowEdge[]>(
    ENDS.map((end, i) => ({
      id: end,
      source: `from-${end}`,
      target: `to-${end}`,
      type: 'straight',
      markerEnd: { type: end, width: 20, height: 20 },
      strokeDash: STROKES[Math.floor(i / 2)],
    })),
  );
}

function box(id: string, label: string, x: number, y: number): NFlowNode {
  return {
    id,
    type: 'shape',
    position: { x, y },
    width: 120,
    height: 44,
    data: { title: label },
  };
}
