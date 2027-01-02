import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowPaletteComponent,
  type NFlowEdge,
  type NFlowNode,
  type NFlowShapeDefinition,
} from '@neuralangular/angular-flow';

/** Closed outlines of SVG in an area of 100 by 100, which stretch with the node. */
const SYMBOLS: readonly NFlowShapeDefinition[] = [
  {
    name: 'valve',
    label: 'Valve',
    category: 'Plant',
    path: 'M0 15L50 50L100 15V85L50 50L0 85Z',
    size: { width: 100, height: 70 },
    textCenter: 1.25,
  },
  {
    name: 'tank',
    label: 'Tank',
    category: 'Plant',
    path: 'M0 20Q50 -10 100 20V80Q50 110 0 80Z',
    details: 'M0 20H100M0 80H100',
    size: { width: 110, height: 140 },
  },
  {
    name: 'pump',
    label: 'Pump',
    category: 'Plant',
    path: 'M50 5a45 45 0 1 1 0 90a45 45 0 1 1 0 -90Z',
    details: 'M50 5L95 50L50 95',
    size: { width: 90, height: 90 },
    keepAspectRatio: true,
    // The water goes out through the top.
    ports: [
      { id: 'in', type: 'target', position: 'left' },
      { id: 'out', type: 'source', position: 'top' },
    ],
  },
];

@Component({
  selector: 'app-symbols-flow',
  imports: [NFlowBackgroundComponent, NFlowComponent, NFlowPaletteComponent],
  template: `
    <n-flow [(nodes)]="nodes" [(edges)]="edges" [shapes]="symbols">
      <n-flow-background />
      <n-flow-palette />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SymbolsFlow {
  protected readonly symbols = SYMBOLS;
  protected readonly nodes = signal<NFlowNode[]>([
    symbol('tank', 'Water', 280, 220, 110, 140),
    symbol('valve', 'V-1', 450, 255, 100, 70),
    symbol('pump', 'P-1', 610, 245, 90, 90),
    symbol('tank', 'Boiler', 730, 60, 110, 140),
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'a', source: 'Water', target: 'V-1', type: 'step' },
    { id: 'b', source: 'V-1', target: 'P-1', type: 'step' },
    { id: 'c', source: 'P-1', target: 'Boiler', type: 'step' },
  ]);
}

function symbol(
  shape: string,
  title: string,
  x: number,
  y: number,
  width: number,
  height: number,
): NFlowNode {
  return {
    id: title,
    type: 'shape',
    position: { x, y },
    width,
    height,
    data: { title },
    appearance: { shape },
  };
}
