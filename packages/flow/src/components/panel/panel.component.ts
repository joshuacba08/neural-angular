import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { NFlowPanelPosition } from '@neuralangular/angular-flow/core';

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
  readonly position = input<NFlowPanelPosition>('top-left');
}
