import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import type { NFlowCodeNodeData } from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { injectNFlowNode } from '../../tokens.js';
import { NFlowHandleComponent } from '../handle/handle.component.js';

/**
 * Built-in executable code node displaying JS/TS language badge, module version,
 * pinned lock indicator, sandbox limits, typed input/output handles, and fixture test results.
 */
@Component({
  selector: 'n-flow-code-node',
  standalone: true,
  imports: [NFlowHandleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="nf-code-node"
      [class.nf-code-node--selected]="ctx.selected()"
      [class.nf-code-node--pinned]="!!data().pinnedVersion"
    >
      <header class="nf-code-node__head">
        <div class="nf-code-node__head-left">
          <span class="nf-code-node__lang">
            {{ data().language === 'javascript' ? 'JS' : 'TS' }}
          </span>
          <span class="nf-code-node__ver">
            v{{ data().pinnedVersion || data().version }}
          </span>
          @if (data().pinnedVersion) {
            <span class="nf-code-node__pin-tag" [title]="t.pinnedModuleHint">
              {{ t.pinned }}
            </span>
          }
        </div>

        @if (data().lastTestSummary; as tests) {
          <span
            class="nf-code-node__tests"
            [class.nf-code-node__tests--pass]="tests.passed === tests.total"
            [class.nf-code-node__tests--fail]="tests.passed < tests.total"
          >
            {{ t.testsPassed(tests.passed, tests.total) }}
          </span>
        }
      </header>

      <div class="nf-code-node__body">
        <strong class="nf-code-node__title">{{ data().name }}</strong>
        <code class="nf-code-node__mod">{{ data().moduleId }}</code>
      </div>

      <div class="nf-code-node__ports">
        <div class="nf-code-node__col">
          @for (field of data().inputs; track field.name) {
            <div class="nf-code-node__port-row">
              <n-flow-handle
                type="target"
                position="left"
                [id]="field.name"
                [portType]="field.type"
                [label]="t.inputPort(field.name)"
              />
              <span class="nf-code-node__port-name">{{ field.name }}</span>
              <span class="nf-code-node__port-type">:{{ field.type }}</span>
            </div>
          }
        </div>

        <div class="nf-code-node__col nf-code-node__col--out">
          @for (field of data().outputs; track field.name) {
            <div class="nf-code-node__port-row nf-code-node__port-row--right">
              <span class="nf-code-node__port-name">{{ field.name }}</span>
              <span class="nf-code-node__port-type">:{{ field.type }}</span>
              <n-flow-handle
                type="source"
                position="right"
                [id]="field.name"
                [portType]="field.type"
                [label]="t.outputPort(field.name)"
              />
            </div>
          }
        </div>
      </div>

      @if (data().limits; as lim) {
        <footer class="nf-code-node__foot">
          <span>{{ lim.timeoutMs }}ms</span>
          <span>{{ lim.maxMemoryMb }}MB</span>
          <span>{{ lim.allowNetwork ? t.networkAllowed : t.networkBlocked }}</span>
        </footer>
      }
    </div>
  `,
})
export class NFlowCodeNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowCodeNodeData>();
  protected readonly t = injectNFlowMessages();
  protected readonly data = computed(() => this.ctx.data());
}
