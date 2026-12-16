import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import type { NFlowSubflowInstanceData } from '@neuralangular/angular-flow/core';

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
            REUSABLE SUBFLOW
            @if (data().instanceIndex) {
              #{{ data().instanceIndex }}
            }
          </span>
          <strong class="nf-subflow-node__title">{{ data().name }}</strong>
        </div>
        <span class="nf-subflow-node__count">
          {{ data().nodeCount }} nodes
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
                [ariaLabel]="'Input ' + port.name"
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
                [ariaLabel]="'Output ' + port.name"
              />
            </div>
          }
        </div>
      </div>

      <footer class="nf-subflow-node__foot" data-nf-nodrag="true">
        <button
          type="button"
          class="nf-subflow-node__btn"
          (click)="reuseCopy($event)"
          title="Instantiate another copy of this reusable subflow"
        >
          + Reuse Copy
        </button>
        <button
          type="button"
          class="nf-subflow-node__btn"
          (click)="unpack($event)"
          title="Expand subflow instance back into inline nodes"
        >
          Unpack
        </button>
      </footer>
    </div>
  `,
})
export class NFlowSubflowNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowSubflowInstanceData>();
  private readonly store = injectNFlow();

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
