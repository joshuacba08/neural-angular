import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import type { NFlowTriggerConfig } from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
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
          <span class="nf-trigger-node__dedup" [title]="t.deduplicationHint">
            dedup: {{ data().deduplicationKeyPath }}
          </span>
        }
      </header>

      <div class="nf-trigger-node__body">
        <strong class="nf-trigger-node__title">{{ data().name || ctx.id }}</strong>
        <code class="nf-trigger-node__endpoint">{{ endpointSummary() }}</code>
      </div>

      <n-flow-handle
        type="source"
        position="right"
        id="out"
        portType="json"
        [label]="t.triggerOutput"
      />
    </div>
  `,
})
export class NFlowTriggerNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowTriggerConfig>();
  protected readonly t = injectNFlowMessages();
  protected readonly data = computed(() => this.ctx.data());

  protected readonly kindLabel = computed(() => {
    const k = this.data().kind ?? 'webhook';
    return k.toUpperCase();
  });

  protected readonly endpointSummary = computed(() => {
    const d = this.data();
    if (d.kind === 'schedule') {
      return d.cron || this.t.notConfigured;
    }
    if (d.kind === 'event') {
      return d.eventName || this.t.notConfigured;
    }
    return d.path
      ? `${d.method ?? 'POST'} ${d.path}`
      : this.t.notConfigured;
  });
}
