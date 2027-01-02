import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowPaletteComponent,
  NFlowPropertiesComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-palette-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowPaletteComponent,
    NFlowPropertiesComponent,
  ],
  template: `
    <n-flow [(nodes)]="nodes" [(edges)]="edges">
      <n-flow-background />
      <n-flow-palette />
      <n-flow-properties />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaletteFlow {
  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'start',
      type: 'shape',
      position: { x: 266, y: 160 },
      width: 110,
      height: 56,
      data: { title: 'Start' },
      appearance: { shape: 'pill', color: '#22a06b' },
    },
    {
      id: 'check',
      type: 'shape',
      position: { x: 440, y: 128 },
      width: 140,
      height: 120,
      data: { title: 'In stock?' },
      appearance: { shape: 'diamond', color: '#f97316' },
    },
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'a', source: 'start', target: 'check', type: 'smoothstep' },
  ]);
}
