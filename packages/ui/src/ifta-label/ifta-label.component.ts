import {
  booleanAttribute,
  Component,
  input,
} from '@angular/core';

/** Keeps the label inside the top edge of the field at all times. */
@Component({
  selector: 'n-ifta-label',
  standalone: true,
  template: `
    <div
      class="n-ifta-label"
      [class.n-ifta-label--invalid]="invalid()"
      [class.n-ifta-label--disabled]="disabled()"
    >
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

      .n-ifta-label {
        position: relative;
        width: 100%;
      }

      :host ::ng-deep input,
      :host ::ng-deep textarea,
      :host ::ng-deep select {
        width: 100%;
        min-width: 0;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        font-size: var(--n-font-size-14, 0.875rem);
        outline: none;
        padding: 24px 14px 8px !important;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      :host ::ng-deep input,
      :host ::ng-deep select {
        min-height: 54px;
      }

      :host ::ng-deep textarea {
        min-height: 96px;
        resize: vertical;
      }

      :host ::ng-deep input::placeholder,
      :host ::ng-deep textarea::placeholder {
        color: var(--n-field-placeholder);
      }

      @media (hover: hover) {
        :host ::ng-deep input:hover:not(:disabled),
        :host ::ng-deep textarea:hover:not(:disabled),
        :host ::ng-deep select:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      :host ::ng-deep input:focus-visible,
      :host ::ng-deep textarea:focus-visible,
      :host ::ng-deep select:focus-visible {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      :host ::ng-deep label {
        position: absolute;
        inset-inline-start: 14px;
        top: 9px;
        font-size: var(--n-font-size-11);
        font-weight: var(--n-font-weight-semibold, 600);
        letter-spacing: 0.02em;
        color: var(--n-text-2);
        pointer-events: none;
        line-height: 1.1;
        z-index: 1;
        transition: color var(--n-transition-fast);
      }

      .n-ifta-label:focus-within ::ng-deep label {
        color: var(--n-color-primary-bright);
      }

      .n-ifta-label--invalid ::ng-deep input,
      .n-ifta-label--invalid ::ng-deep textarea,
      .n-ifta-label--invalid ::ng-deep select {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      .n-ifta-label--invalid ::ng-deep label {
        color: var(--n-color-danger);
      }

      .n-ifta-label--disabled {
        opacity: 0.58;
      }

      .n-ifta-label--disabled ::ng-deep input,
      .n-ifta-label--disabled ::ng-deep textarea,
      .n-ifta-label--disabled ::ng-deep select {
        cursor: not-allowed;
      }
    `,
  ],
})
export class NIftaLabel {
  /** Applies danger border and label color tokens. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Applies muted disabled appearance. */
  readonly disabled = input(false, { transform: booleanAttribute });
}
