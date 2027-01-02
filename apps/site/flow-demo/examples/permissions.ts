import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowContextMenuComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-permissions-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowContextMenuComponent,
  ],
  template: `
    <n-flow [(nodes)]="nodes" [(edges)]="edges" fitViewOnInit>
      <n-flow-background />
      <n-flow-context-menu />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PermissionsFlow {
  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'start',
      type: 'input',
      position: { x: 0, y: 80 },
      data: { label: 'Start', subtitle: 'It cannot be deleted' },
      deletable: false,
    },
    {
      id: 'legal',
      position: { x: 300, y: 0 },
      data: { label: 'Legal check', subtitle: 'It cannot move or be deleted' },
      deletable: false,
      draggable: false,
    },
    {
      id: 'note',
      position: { x: 300, y: 170 },
      data: { label: 'Send a note', subtitle: 'You can change it' },
    },
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    {
      id: 'start-legal',
      source: 'start',
      target: 'legal',
      label: 'always',
      deletable: false,
    },
    { id: 'start-note', source: 'start', target: 'note', label: 'optional' },
  ]);
}
