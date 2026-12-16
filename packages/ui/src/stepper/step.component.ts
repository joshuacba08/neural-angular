import { Component, input, TemplateRef, ViewChild } from '@angular/core';

/** One step of an `n-stepper`. Its content shows while the step is active. */
@Component({
  selector: 'n-step',
  standalone: true,
  template: `
    <ng-template #contentTemplate>
      <ng-content />
    </ng-template>
  `,
})
export class NStep {
  /** Name of the step. */
  readonly label = input.required<string>();
  /** Icon name while the step is upcoming. */
  readonly icon = input.required<string>(); // icon for upcoming/inactive state
  /** Icon name once the step is complete. */
  readonly completedIcon = input<string>('check');
  /** Icon name while the step is active. */
  readonly activeIcon = input<string>('sparkles');

  @ViewChild('contentTemplate', { static: true }) contentTemplate!: TemplateRef<any>;
}
