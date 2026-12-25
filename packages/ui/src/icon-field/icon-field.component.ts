import { Component, computed, contentChildren } from '@angular/core';

import { NInputIcon } from './input-icon.directive.js';

/** Places icons marked with `nInputIcon` inside a text field. */
@Component({
  selector: 'n-icon-field',
  standalone: true,
  template: `
    <div
      class="n-icon-field"
      [class.n-icon-field--prefix]="hasPrefix()"
      [class.n-icon-field--suffix]="hasSuffix()"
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

      .n-icon-field {
        position: relative;
        width: 100%;
      }

      :host ::ng-deep input {
        width: 100%;
        min-width: 0;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        letter-spacing: 0;
        outline: none;
        height: 44px;
        padding: 0 14px;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      :host ::ng-deep input::placeholder {
        color: var(--n-field-placeholder);
      }

      :host ::ng-deep input:disabled {
        cursor: not-allowed;
        opacity: 0.58;
      }

      :host ::ng-deep input[aria-invalid='true'] {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      @media (hover: hover) {
        :host ::ng-deep input:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      :host ::ng-deep input:focus-visible {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      :host ::ng-deep [nInputIcon] {
        position: absolute;
        inset-inline-start: 13px;
        top: 50%;
        transform: translateY(-50%);
        pointer-events: none;
        color: var(--n-text-2);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      :host ::ng-deep [nInputIcon].n-input-icon--suffix {
        inset-inline: auto 13px;
      }

      :host ::ng-deep button[nInputIcon] {
        inset-inline-start: 6px;
        width: max(28px, var(--n-touch-target, 0px));
        height: max(28px, var(--n-touch-target, 0px));
        padding: 0;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        cursor: pointer;
        pointer-events: auto;
      }

      :host ::ng-deep button[nInputIcon].n-input-icon--suffix {
        inset-inline: auto 6px;
      }

      :host ::ng-deep button[nInputIcon]:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      @media (hover: hover) {
        :host ::ng-deep button[nInputIcon]:hover {
          color: var(--n-text-1);
        }
      }

      .n-icon-field--prefix ::ng-deep input {
        padding-inline-start: 38px !important;
      }

      .n-icon-field--suffix ::ng-deep input {
        padding-inline-end: 38px !important;
      }
    `,
  ],
})
export class NIconField {
  private readonly icons = contentChildren(NInputIcon, { descendants: true });

  protected readonly hasPrefix = computed(() =>
    this.icons().some((icon) => icon.position() === 'prefix'),
  );
  protected readonly hasSuffix = computed(() =>
    this.icons().some((icon) => icon.position() === 'suffix'),
  );
}
