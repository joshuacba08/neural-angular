import { booleanAttribute, Component, input } from '@angular/core';

/** Makes the Neural form controls inside it fill the available width. */
@Component({
  selector: 'n-fluid',
  standalone: true,
  template: `
    <div class="n-fluid" [class.n-fluid--active]="fluid()">
      <ng-content />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-fluid--active {
        display: grid;
        gap: var(--n-space-3);
        width: 100%;
      }

      .n-fluid--active ::ng-deep n-input,
      .n-fluid--active ::ng-deep n-select,
      .n-fluid--active ::ng-deep n-textarea,
      .n-fluid--active ::ng-deep n-input-number,
      .n-fluid--active ::ng-deep n-password,
      .n-fluid--active ::ng-deep n-datepicker,
      .n-fluid--active ::ng-deep n-autocomplete,
      .n-fluid--active ::ng-deep n-multi-select,
      .n-fluid--active ::ng-deep n-login-button,
      .n-fluid--active ::ng-deep n-button {
        display: block;
        width: 100%;
      }

      /* The button keeps its own layout, with its icon beside the text. */
      .n-fluid--active ::ng-deep n-button > .n-button {
        width: 100%;
      }
    `,
  ],
})
export class NFluid {
  /** Turns the full width on or off. */
  readonly fluid = input(true, { transform: booleanAttribute });
}
