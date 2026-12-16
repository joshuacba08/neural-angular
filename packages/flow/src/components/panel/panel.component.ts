import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { NFlowPanelPosition } from '@neuralangular/angular-flow/core';

/** Anchors projected content to a corner or side of the viewport as the graph moves. */
@Component({
  selector: 'n-flow-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-panel',
    '[class]': '"nf-panel nf-panel--" + position()',
    'data-nf-nodrag': 'true',
    '(pointerdown)': '$event.stopPropagation()',
  },
  template: `<ng-content />`,
})
export class NFlowPanelComponent {
  /** Anchor point for this panel within the viewport. */
  readonly position = input<NFlowPanelPosition>('top-left');
}
