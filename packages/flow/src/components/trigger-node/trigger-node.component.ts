import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import type { NFlowTriggerConfig } from '@neuralangular/angular-flow/core';

import { injectNFlowNode } from '../../tokens.js';
import { NFlowHandleComponent } from '../handle/handle.component.js';

/**
 * Built-in workflow trigger node supporting schedule, webhook, and event sources
 * with deduplication key display and sample payload metadata.
 */
@Component({
  selector: 'n-flow-trigger-node',
  standalone: true,
  imports: [NFlowHandleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="nf-trigger-node"
      [class.nf-trigger-node--selected]="ctx.selected()"
      [attr.data-kind]="data().kind"
    >
      <header class="nf-trigger-node__head">
        <span class="nf-trigger-node__kind">{{ kindLabel() }}</span>
        @if (data().deduplicationKeyPath) {
          <span class="nf-trigger-node__dedup" title="Idempotency deduplication key path">
            dedup: {{ data().deduplicationKeyPath }}
          </span>
        }
      </header>

      <div class="nf-trigger-node__body">
        <strong class="nf-trigger-node__title">{{ data().name }}</strong>
        <code class="nf-trigger-node__endpoint">{{ endpointSummary() }}</code>
      </div>

      <n-flow-handle
        type="source"
        position="right"
        id="out"
        portType="json"
        ariaLabel="Trigger event output"
      />
    </div>
  `,
})
export class NFlowTriggerNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowTriggerConfig>();
  protected readonly data = computed(() => this.ctx.data());

  protected readonly kindLabel = computed(() => {
    const k = this.data().kind ?? 'webhook';
    return k.toUpperCase();
  });

  protected readonly endpointSummary = computed(() => {
    const d = this.data();
    if (d.kind === 'schedule') {
      return d.cron || '*/15 * * * *';
    }
    if (d.kind === 'event') {
      return d.eventName || 'event.received';
    }
    return `${d.method ?? 'POST'} ${d.path ?? '/hooks/trigger'}`;
  });
}
