import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import type { NFlowPosition } from '@neuralangular/angular-flow/core';

import { N_FLOW_NODE_CONTEXT } from '../../tokens.js';

export type NFlowToolbarAlign = 'start' | 'center' | 'end';

/** Positions projected actions alongside the surrounding node. */
@Component({
  selector: 'n-flow-node-toolbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-node-toolbar',
    '[class]': 'hostClass()',
    '[style.--nf-toolbar-offset.px]': 'offset()',
    'data-nf-nodrag': 'true',
    role: 'toolbar',
    '(pointerdown)': '$event.stopPropagation()',
  },
  template: `
    @if (visible()) {
      <div class="nf-node-toolbar__inner">
        <ng-content />
      </div>
    }
  `,
})
export class NFlowNodeToolbarComponent {
  private readonly nodeCtx = inject(N_FLOW_NODE_CONTEXT, { optional: true });

  /** Side of the node on which to display the toolbar. */
  readonly position = input<NFlowPosition>('top');
  /** Aligns the toolbar along the chosen side of the node. */
  readonly align = input<NFlowToolbarAlign>('center');
  /** Gap between the toolbar and its node in pixels. */
  readonly offset = input(10, { transform: numberAttribute });
  /** Overrides visibility. When omitted, visibility follows node selection. */
  readonly isVisible = input<boolean | undefined>(undefined);

  protected readonly visible = computed(() => {
    const explicit = this.isVisible();
    return explicit !== undefined ? explicit : Boolean(this.nodeCtx?.selected());
  });

  protected readonly hostClass = computed(
    () =>
      `nf-node-toolbar nf-node-toolbar--${this.position()} nf-node-toolbar--align-${this.align()}`,
  );
}
