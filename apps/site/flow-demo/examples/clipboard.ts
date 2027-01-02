import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowContextMenuComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-two-flows',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowContextMenuComponent,
  ],
  template: `
    <div class="bar">
      <p>
        Click the first canvas and press <kbd>Ctrl</kbd> + <kbd>A</kbd> and
        <kbd>Ctrl</kbd> + <kbd>C</kbd>. Then click the second one and press
        <kbd>Ctrl</kbd> + <kbd>V</kbd>.
      </p>
    </div>
    <div class="pair">
      <n-flow
        ariaLabel="First canvas"
        [(nodes)]="nodes"
        [(edges)]="edges"
        fitViewOnInit
      >
        <n-flow-background />
        <n-flow-context-menu />
      </n-flow>
      <n-flow
        ariaLabel="Second canvas"
        [(nodes)]="otherNodes"
        [(edges)]="otherEdges"
      >
        <n-flow-background />
        <n-flow-context-menu />
      </n-flow>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TwoFlows {
  protected readonly nodes = signal<NFlowNode[]>([
    { id: 'form', position: { x: 0, y: 0 }, data: { label: 'Form' } },
    { id: 'email', position: { x: 90, y: 150 }, data: { label: 'Email' } },
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'form-email', source: 'form', target: 'email' },
  ]);
  protected readonly otherNodes = signal<NFlowNode[]>([]);
  protected readonly otherEdges = signal<NFlowEdge[]>([]);
}
