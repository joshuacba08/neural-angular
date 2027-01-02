import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowHandleComponent,
  NFlowNodeTemplateDirective,
  type NFlowConnection,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  selector: 'app-rules-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowHandleComponent,
    NFlowNodeTemplateDirective,
  ],
  template: `
    <div class="bar">
      <p role="status">{{ message() }}</p>
    </div>
    <n-flow
      [(nodes)]="nodes"
      [(edges)]="edges"
      [allowCycles]="false"
      [approveConnection]="askServer"
      fitViewOnInit
    >
      <n-flow-background />
      <ng-template nFlowNodeTemplate="step" let-node="node">
        <n-flow-handle type="target" position="left" />
        <div class="step">
          <strong>{{ node.data['label'] }}</strong>
          <small>{{ node.data['limit'] }} out at most</small>
        </div>
        <n-flow-handle
          type="source"
          position="right"
          [maxConnections]="node.data['limit']"
        />
      </ng-template>
    </n-flow>
  `,
  styles: `
    .step {
      display: grid;
      gap: 0.25rem;
      padding: 0.875rem 1.25rem;
      border: 1px solid var(--nf-border-strong);
      border-radius: var(--nf-radius);
      background: var(--nf-surface);
      color: var(--nf-text);
      white-space: nowrap;
    }

    small {
      color: var(--nf-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RulesFlow {
  protected readonly message = signal(
    'Connect the steps. The answer takes a second, and Archive always says no.',
  );
  protected readonly nodes = signal<NFlowNode[]>([
    step('request', 'Request', 2, 0, 90),
    step('review', 'Review', 1, 280, 0),
    step('sign', 'Sign', 1, 280, 180),
    step('archive', 'Archive', 1, 560, 90),
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'request-review', source: 'request', target: 'review' },
  ]);

  /** Your server would answer here. */
  protected readonly askServer = async ({
    source,
    target,
  }: NFlowConnection): Promise<boolean> => {
    this.message.set(`Asking if ${source} can go to ${target}…`);
    await new Promise((done) => setTimeout(done, 1000));
    const approved = target !== 'archive';
    this.message.set(
      approved
        ? `${source} goes to ${target}.`
        : `${source} cannot go to ${target}.`,
    );
    return approved;
  };
}

function step(
  id: string,
  label: string,
  limit: number,
  x: number,
  y: number,
): NFlowNode {
  return { id, type: 'step', position: { x, y }, data: { label, limit } };
}
