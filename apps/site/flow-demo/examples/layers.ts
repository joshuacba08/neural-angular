import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowContextMenuComponent,
  NFlowLayersComponent,
  type NFlowEdge,
  type NFlowLayer,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-layers-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowContextMenuComponent,
    NFlowLayersComponent,
  ],
  template: `
    <n-flow
      [(nodes)]="nodes"
      [(edges)]="edges"
      [(layers)]="layers"
      fitViewOnInit
    >
      <n-flow-background />
      <n-flow-layers />
      <n-flow-context-menu />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayersFlow {
  // From the back to the front.
  protected readonly layers = signal<NFlowLayer[]>([
    { id: 'network', label: 'Network', locked: true },
    { id: 'services', label: 'Services' },
    { id: 'notes', label: 'Notes' },
  ]);

  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'vpc',
      type: 'group',
      layer: 'network',
      position: { x: 0, y: 0 },
      width: 540,
      height: 260,
      data: { label: 'Private network' },
    },
    shape('web', 'Web', 'services', 40, 100, 'rounded'),
    shape('api', 'API', 'services', 210, 100, 'hexagon'),
    shape('data', 'Orders', 'services', 380, 100, 'cylinder'),
    shape('todo', 'Add a cache here', 'notes', 290, 40, 'note'),
  ]);

  // An edge is in the layer of its two nodes.
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'web-api', source: 'web', target: 'api' },
    { id: 'api-data', source: 'api', target: 'data' },
  ]);
}

function shape(
  id: string,
  title: string,
  layer: string,
  x: number,
  y: number,
  name: string,
): NFlowNode {
  return {
    id,
    type: 'shape',
    layer,
    position: { x, y },
    width: 120,
    height: 80,
    data: { title },
    appearance: { shape: name, color: name === 'note' ? '#eab308' : undefined },
  };
}
