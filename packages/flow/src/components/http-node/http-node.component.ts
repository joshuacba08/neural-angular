import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import type { NFlowHttpIntegrationConfig } from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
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
        [label]="t.requestInput"
      />

      <header class="nf-http-node__head">
        <span class="nf-http-node__method" [attr.data-method]="data().method">
          {{ data().method || 'POST' }}
        </span>
        @if (data().credentialRef; as cred) {
          <span class="nf-http-node__cred" [title]="t.credentialHint">
            key: {{ cred.refName }}
          </span>
        }
      </header>

      <div class="nf-http-node__body">
        <strong class="nf-http-node__title">{{ data().name || ctx.id }}</strong>
        <code class="nf-http-node__url" [title]="data().url">{{
          data().url || t.notConfigured
        }}</code>

        <div class="nf-http-node__meta">
          @if (data().fieldMappings?.length; as count) {
            <span>{{ t.mappedFields(count) }}</span>
          }
          @if (data().retryPolicy; as retry) {
            <span>{{ t.retries(retry.maxAttempts) }}</span>
          }
          @if (data().deduplicationKeyPath) {
            <span>{{ t.idempotent }}</span>
          }
        </div>
      </div>

      <n-flow-handle
        type="source"
        position="right"
        id="out"
        portType="json"
        [label]="t.responseOutput"
      />
    </div>
  `,
})
export class NFlowHttpNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowHttpIntegrationConfig>();
  protected readonly t = injectNFlowMessages();
  protected readonly data = computed(() => this.ctx.data());
}
