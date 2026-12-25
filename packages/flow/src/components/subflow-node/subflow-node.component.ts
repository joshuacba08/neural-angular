import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import type { NFlowSubflowInstanceData } from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { injectNFlow } from '../../store/flow.store.js';
import { injectNFlowNode } from '../../tokens.js';
import { NFlowHandleComponent } from '../handle/handle.component.js';

/**
 * Built-in reusable subflow instance node rendering named input/output handles,
 * internal node count, Reuse Copy, and Unpack controls.
 */
@Component({
  selector: 'n-flow-subflow-node',
  standalone: true,
  imports: [NFlowHandleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="nf-subflow-node"
      [class.nf-subflow-node--selected]="ctx.selected()"
    >
      <header class="nf-subflow-node__head">
        <div class="nf-subflow-node__title-wrap">
          <span class="nf-subflow-node__kicker">
            {{ t.reusableSubflow }}
            @if (data().instanceIndex) {
              #{{ data().instanceIndex }}
            }
          </span>
          <strong class="nf-subflow-node__title">{{ data().name }}</strong>
        </div>
        <span class="nf-subflow-node__count">
          {{ t.nodeCount(data().nodeCount) }}
        </span>
      </header>

      <div class="nf-subflow-node__ports">
        <div class="nf-subflow-node__col nf-subflow-node__col--in">
          @for (port of data().inputs; track port.id) {
            <div class="nf-subflow-node__port-row">
              <n-flow-handle
                type="target"
                position="left"
                [id]="port.id"
                [portType]="port.portType"
                [label]="t.inputPort(port.name)"
              />
              <span class="nf-subflow-node__port-name">{{ port.name }}</span>
            </div>
          }
        </div>

        <div class="nf-subflow-node__col nf-subflow-node__col--out">
          @for (port of data().outputs; track port.id) {
            <div class="nf-subflow-node__port-row nf-subflow-node__port-row--right">
              <span class="nf-subflow-node__port-name">{{ port.name }}</span>
              <n-flow-handle
                type="source"
                position="right"
                [id]="port.id"
                [portType]="port.portType"
                [label]="t.outputPort(port.name)"
              />
            </div>
          }
        </div>
      </div>

      <footer class="nf-subflow-node__foot" data-nf-nodrag="true">
        <button
          type="button"
          class="nf-subflow-node__btn"
          [disabled]="!store.interactive()"
          (click)="reuseCopy($event)"
          [title]="t.reuseCopyHint"
        >
          + {{ t.reuseCopy }}
        </button>
        <button
          type="button"
          class="nf-subflow-node__btn"
          [disabled]="!store.interactive()"
          (click)="unpack($event)"
          [title]="t.unpackHint"
        >
          {{ t.unpack }}
        </button>
      </footer>
    </div>
  `,
})
export class NFlowSubflowNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowSubflowInstanceData>();
  protected readonly store = injectNFlow();
  protected readonly t = injectNFlowMessages();

  protected readonly data = computed(() => this.ctx.data());

  protected reuseCopy(event: MouseEvent): void {
    event.stopPropagation();
    const pos = this.ctx.node().position;
    this.store.instantiateSavedSubflow(this.data().subflowId, {
      x: pos.x + 48,
      y: pos.y + 150,
    });
  }

  protected unpack(event: MouseEvent): void {
    event.stopPropagation();
    this.store.expandSubflowInstance(this.ctx.id);
  }
}
