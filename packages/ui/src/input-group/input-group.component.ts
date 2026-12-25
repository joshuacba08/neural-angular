import { Component } from '@angular/core';

/** Joins fields, addons and buttons into one control. */
@Component({
  selector: 'n-input-group',
  standalone: true,
  template: `
    <div class="n-input-group">
      <ng-content />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-input-group {
        display: flex;
        align-items: stretch;
        width: 100%;
      }

      /* The borders of two neighbours share the same pixel. */
      :host ::ng-deep .n-input-group > * {
        position: relative;
        margin: 0;
      }

      :host ::ng-deep .n-input-group > * + * {
        margin-inline-start: -1px;
      }

      /* Keeps the whole focus ring above the neighbours. */
      :host ::ng-deep .n-input-group > *:focus-within {
        z-index: 1;
      }

      /* The fields take the free space; addons and buttons keep their width. */
      :host
        ::ng-deep
        .n-input-group
        > :is(
          input,
          select,
          n-input,
          n-input-number,
          n-password,
          n-select,
          n-autocomplete,
          n-cascade-select,
          n-tree-select,
          n-datepicker
        ) {
        flex: 1;
        width: auto;
        min-width: 0;
      }

      :host ::ng-deep .n-input-group > :is(input, select, button),
      :host
        ::ng-deep
        .n-input-group
        > *
        :is(
          .n-field__control,
          .n-number__wrap,
          .n-password__control,
          .n-select-field__control,
          .n-cascade__trigger,
          .n-tree-select__trigger,
          .n-datepicker__trigger,
          .nn-input,
          .n-button,
          .n-input-group-addon
        ) {
        box-sizing: border-box;
        height: 44px;
        border-radius: 0 !important;
      }

      /* This one grows with its chips. */
      :host ::ng-deep .n-input-group > * .n-tree-select__trigger {
        height: auto;
        min-height: 44px;
      }

      :host ::ng-deep .n-input-group > *:first-child:is(input, select, button),
      :host
        ::ng-deep
        .n-input-group
        > *:first-child
        :is(
          .n-field__control,
          .n-number__wrap,
          .n-password__control,
          .n-select-field__control,
          .n-cascade__trigger,
          .n-tree-select__trigger,
          .n-datepicker__trigger,
          .nn-input,
          .n-button,
          .n-input-group-addon
        ) {
        border-start-start-radius: var(--n-radius-md) !important;
        border-end-start-radius: var(--n-radius-md) !important;
      }

      :host ::ng-deep .n-input-group > *:last-child:is(input, select, button),
      :host
        ::ng-deep
        .n-input-group
        > *:last-child
        :is(
          .n-field__control,
          .n-number__wrap,
          .n-password__control,
          .n-select-field__control,
          .n-cascade__trigger,
          .n-tree-select__trigger,
          .n-datepicker__trigger,
          .nn-input,
          .n-button,
          .n-input-group-addon
        ) {
        border-start-end-radius: var(--n-radius-md) !important;
        border-end-end-radius: var(--n-radius-md) !important;
      }
    `,
  ],
})
export class NInputGroup {}
