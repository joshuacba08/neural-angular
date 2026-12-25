import { Component } from '@angular/core';

/**
 * Wraps a native `input` or `textarea` and its label so that the label moves up
 * on focus or when the field has a value. The label goes after the field, which
 * needs a `placeholder`: a space is enough.
 */
@Component({
  selector: 'n-float-label',
  standalone: true,
  template: `
    <div class="n-float-label">
      <ng-content />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        position: relative;
        width: 100%;
      }

      .n-float-label {
        position: relative;
        width: 100%;
      }

      :host ::ng-deep input,
      :host ::ng-deep textarea {
        width: 100%;
        min-width: 0;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        letter-spacing: 0;
        outline: none;
        padding: 20px 14px 6px !important;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      :host ::ng-deep input {
        height: 44px;
      }

      :host ::ng-deep textarea {
        display: block;
        min-height: 96px;
        padding-top: 24px !important;
        resize: vertical;
      }

      /* The label is in the place of the placeholder until the field has the focus. */
      :host ::ng-deep :is(input, textarea)::placeholder {
        color: var(--n-field-placeholder);
      }

      :host ::ng-deep :is(input, textarea):not(:focus)::placeholder {
        color: transparent;
      }

      :host ::ng-deep :is(input, textarea):disabled,
      :host ::ng-deep :is(input, textarea):disabled ~ label {
        cursor: not-allowed;
        opacity: 0.58;
      }

      :host ::ng-deep :is(input, textarea)[aria-invalid='true'] {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      @media (hover: hover) {
        :host ::ng-deep :is(input, textarea):hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      :host ::ng-deep :is(input, textarea):focus-visible {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      :host ::ng-deep label {
        position: absolute;
        inset-inline-start: 14px;
        top: 15px;
        font-size: var(--n-font-size-14);
        color: var(--n-text-2);
        transition:
          top var(--n-transition-base),
          font-size var(--n-transition-base),
          color var(--n-transition-base);
        pointer-events: none;
        line-height: 1;
      }

      :host ::ng-deep :is(input, textarea):focus ~ label,
      :host ::ng-deep :is(input, textarea):not(:placeholder-shown) ~ label {
        top: 7px;
        font-size: var(--n-font-size-11);
      }

      /* Apart, because a browser without :autofill drops the whole rule. */
      :host ::ng-deep :is(input, textarea):autofill ~ label {
        top: 7px;
        font-size: var(--n-font-size-11);
      }

      :host ::ng-deep :is(input, textarea):focus ~ label {
        color: var(--n-color-primary-bright);
      }

      :host ::ng-deep :is(input, textarea)[aria-invalid='true'] ~ label {
        color: var(--n-color-danger);
      }

      @media (prefers-reduced-motion: reduce) {
        :host ::ng-deep label {
          transition: none;
        }
      }
    `,
  ],
})
export class NFloatLabel {}
