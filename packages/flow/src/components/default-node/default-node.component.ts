import { ChangeDetectionStrategy, Component, computed } from '@angular/core';

import { injectNFlowNode } from '../../tokens.js';
import { NFlowHandleComponent } from '../handle/handle.component.js';

export interface NFlowDefaultNodeData extends Record<string, unknown> {
  label?: string;
  subtitle?: string;
  badge?: string;
}

/** Renders the built-in node when no custom renderer matches the node type. */
@Component({
  selector: 'n-flow-default-node',
  standalone: true,
  imports: [NFlowHandleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="nf-default-node"
      [class.nf-default-node--selected]="ctx.selected()"
      [class.nf-default-node--input]="nodeType() === 'input'"
      [class.nf-default-node--output]="nodeType() === 'output'"
    >
      @if (showTargetHandle()) {
        <n-flow-handle
          type="target"
          [position]="ctx.node().targetPosition ?? 'left'"
        />
      }

      <div class="nf-default-node__body">
        <div class="nf-default-node__header">
          <span class="nf-default-node__title">
            {{ ctx.data().label ?? ctx.id }}
          </span>
          @if (ctx.data().badge) {
            <span class="nf-default-node__badge">{{ ctx.data().badge }}</span>
          }
        </div>
        @if (ctx.data().subtitle) {
          <p class="nf-default-node__subtitle">{{ ctx.data().subtitle }}</p>
        }
      </div>

      @if (showSourceHandle()) {
        <n-flow-handle
          type="source"
          [position]="ctx.node().sourcePosition ?? 'right'"
        />
      }
    </div>
  `,
})
export class NFlowDefaultNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowDefaultNodeData>();

  protected readonly nodeType = computed(() => this.ctx.node().type ?? 'default');
  protected readonly showTargetHandle = computed(
    () => this.nodeType() !== 'input',
  );
  protected readonly showSourceHandle = computed(
    () => this.nodeType() !== 'output',
  );
}
