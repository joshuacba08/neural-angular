import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  type NFlowCommandChange,
  NFlowComponent,
  NFlowContextMenuComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-commands-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowContextMenuComponent,
  ],
  template: `
    <div class="bar">
      <p>
        Select a step and press <kbd>P</kbd> to approve it, or use its menu.
        <kbd>Ctrl</kbd> + <kbd>J</kbd> duplicates it.
      </p>
      <p role="status">{{ message() }}</p>
    </div>
    <n-flow
      [(nodes)]="nodes"
      [(edges)]="edges"
      [commands]="commands"
      fitViewOnInit
    >
      <n-flow-background />
      <n-flow-context-menu />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandsFlow {
  protected readonly message = signal('Nothing is approved yet.');
  protected readonly nodes = signal<NFlowNode[]>([
    { id: 'quote', position: { x: 0, y: 0 }, data: { label: 'Quote' } },
    { id: 'contract', position: { x: 320, y: 0 }, data: { label: 'Contract' } },
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'quote-contract', source: 'quote', target: 'contract' },
  ]);

  protected readonly commands: readonly NFlowCommandChange[] = [
    // A new one
    {
      id: 'approve',
      label: 'Approve',
      shortcut: 'P',
      menu: ['node'],
      section: 'review',
      enabled: (_, { node }) => !!node && node.status !== 'success',
      run: (store, { node }) => {
        store.setNodeStatus(node!.id, 'success');
        this.message.set(`${node!.data['label']} is approved.`);
      },
    },
    // Other keys for one that the flow has
    { id: 'duplicate', shortcut: 'Mod+J' },
    // One that this app does not want
    { id: 'auto-layout', remove: true },
  ];
}
