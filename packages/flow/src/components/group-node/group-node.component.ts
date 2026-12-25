import { ChangeDetectionStrategy, Component, computed } from '@angular/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { injectNFlow } from '../../store/flow.store.js';
import { injectNFlowNode } from '../../tokens.js';
import { NFlowNodeResizerComponent } from '../node-resizer/node-resizer.component.js';

export interface NFlowGroupNodeData extends Record<string, unknown> {
  label?: string;
  subtitle?: string;
  color?: string;
}

/** Renders a parent node with a control for collapsing or expanding its children. */
@Component({
  selector: 'n-flow-group-node',
  standalone: true,
  imports: [NFlowNodeResizerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!isCollapsed()) {
      <n-flow-node-resizer [minWidth]="260" [minHeight]="160" />
    }

    <div
      class="nf-group-node"
      [class.nf-group-node--selected]="ctx.selected()"
      [class.nf-group-node--collapsed]="isCollapsed()"
      [style.--nf-group-accent]="ctx.data().color ?? null"
    >
      <div class="nf-group-node__header">
        <button
          type="button"
          class="nf-group-node__toggle"
          data-nf-nodrag="true"
          [attr.aria-expanded]="!isCollapsed()"
          [attr.aria-label]="
            (isCollapsed() ? t.expandGroup : t.collapseGroup) +
            ': ' +
            (ctx.data().label ?? t.group)
          "
          (click)="toggleCollapse($event)"
        >
          <svg
            viewBox="0 0 16 16"
            width="12"
            height="12"
            aria-hidden="true"
            [style.transform]="isCollapsed() ? 'rotate(-90deg)' : 'rotate(0deg)'"
          >
            <path
              d="M4 6l4 4 4-4"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>

        <div class="nf-group-node__titles">
          <strong class="nf-group-node__title">
            {{ ctx.data().label ?? t.group }}
          </strong>
          @if (ctx.data().subtitle && !isCollapsed()) {
            <span class="nf-group-node__subtitle">{{ ctx.data().subtitle }}</span>
          }
        </div>

        <span class="nf-group-node__count">
          {{ t.nodeCount(childCount()) }}
        </span>
      </div>
    </div>
  `,
})
export class NFlowGroupNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowGroupNodeData>();
  private readonly store = injectNFlow();
  protected readonly t = injectNFlowMessages();

  protected readonly isCollapsed = computed(() =>
    Boolean(this.ctx.node().collapsed),
  );

  protected readonly childCount = computed(() => {
    const id = this.ctx.id;
    return this.store.nodes().filter((n) => n.parentId === id).length;
  });

  protected toggleCollapse(event: MouseEvent): void {
    event.stopPropagation();
    this.store.toggleGroupCollapse(this.ctx.id);
  }
}
