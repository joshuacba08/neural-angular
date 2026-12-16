import { booleanAttribute, Component, input } from '@angular/core';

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
      .n-fluid--active ::ng-deep n-button,
      .n-fluid--active ::ng-deep n-button > button {
        display: block;
        width: 100%;
      }
    `,
  ],
})
export class NFluid {
  readonly fluid = input(true, { transform: booleanAttribute });
}

export { NFluid as NFluidComponent };
