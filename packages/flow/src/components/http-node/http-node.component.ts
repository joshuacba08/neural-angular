import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import type { NFlowHttpIntegrationConfig } from '@neuralangular/angular-flow/core';

import { injectNFlowNode } from '../../tokens.js';
import { NFlowHandleComponent } from '../handle/handle.component.js';

/**
 * Built-in HTTP API integration node displaying method, URL, named credential reference,
 * field mapping summary, retry policy, and deduplication metadata.
 */
@Component({
  selector: 'n-flow-http-node',
  standalone: true,
  imports: [NFlowHandleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="nf-http-node"
      [class.nf-http-node--selected]="ctx.selected()"
    >
      <n-flow-handle
        type="target"
        position="left"
        id="in"
        portType="json"
        ariaLabel="Integration payload input"
      />

      <header class="nf-http-node__head">
        <span class="nf-http-node__method" [attr.data-method]="data().method">
          {{ data().method || 'POST' }}
        </span>
        @if (data().credentialRef; as cred) {
          <span class="nf-http-node__cred" title="Named secret resolved by host application">
            key: {{ cred.refName }}
          </span>
        }
      </header>

      <div class="nf-http-node__body">
        <strong class="nf-http-node__title">{{ data().name }}</strong>
        <code class="nf-http-node__url">{{ data().url }}</code>

        <div class="nf-http-node__meta">
          <span>{{ (data().fieldMappings || []).length }} mapped field(s)</span>
          @if (data().retryPolicy; as retry) {
            <span>retry &times;{{ retry.maxAttempts }}</span>
          }
          @if (data().deduplicationKeyPath) {
            <span>idempotent</span>
          }
        </div>
      </div>

      <n-flow-handle
        type="source"
        position="right"
        id="out"
        portType="json"
        ariaLabel="HTTP response output"
      />
    </div>
  `,
})
export class NFlowHttpNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowHttpIntegrationConfig>();
  protected readonly data = computed(() => this.ctx.data());
}
