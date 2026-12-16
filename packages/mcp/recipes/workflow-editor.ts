import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowControlsComponent,
  NFlowHandleComponent,
  NFlowMiniMapComponent,
  NFlowNodeTemplateDirective,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-workflow-editor',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowControlsComponent,
    NFlowHandleComponent,
    NFlowMiniMapComponent,
    NFlowNodeTemplateDirective,
  ],
  template: `
    <n-flow
      ariaLabel="Support workflow"
      [(nodes)]="nodes"
      [(edges)]="edges"
      [autoConnect]="true"
      [fitViewOnInit]="true"
      [snapToGrid]="true"
    >
      <ng-template nFlowNodeTemplate="agent" let-node let-data="data">
        <article class="agent">
          <n-flow-handle type="target" position="left" />
          <strong>{{ data['label'] }}</strong>
          <small>{{ data['model'] }}</small>
          <n-flow-handle id="answer" type="source" position="right" />
          <n-flow-handle id="handoff" type="source" position="bottom" />
        </article>
      </ng-template>
      <n-flow-background variant="dots" />
      <n-flow-controls position="bottom-left" [showHistory]="true" />
      <n-flow-minimap />
    </n-flow>
  `,
  styles: `
    /* The canvas fills its parent, so the parent needs a height. */
    :host {
      display: block;
      height: 32rem;
    }

    .agent {
      display: grid;
      gap: 0.25rem;
      min-width: 12rem;
      padding: 0.75rem 1rem;
      border: 1px solid var(--nf-border-strong);
      border-radius: var(--nf-radius);
      background: var(--nf-surface);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkflowEditor {
  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'question',
      type: 'input',
      position: { x: 0, y: 80 },
      data: { label: 'Customer question' },
    },
    {
      id: 'agent',
      type: 'agent',
      position: { x: 280, y: 60 },
      data: { label: 'Support agent', model: 'Your model' },
    },
    {
      id: 'reply',
      type: 'output',
      position: { x: 600, y: 80 },
      data: { label: 'Reply' },
    },
    {
      id: 'person',
      type: 'output',
      position: { x: 600, y: 260 },
      data: { label: 'Person on call' },
    },
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'question-agent', source: 'question', target: 'agent' },
    {
      id: 'agent-reply',
      source: 'agent',
      sourceHandle: 'answer',
      target: 'reply',
    },
    {
      id: 'agent-person',
      source: 'agent',
      sourceHandle: 'handoff',
      target: 'person',
      type: 'smoothstep',
    },
  ]);
}
