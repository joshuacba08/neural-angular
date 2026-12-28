import {
  booleanAttribute,
  Component,
  computed,
  forwardRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { NIcon } from '../icon/icon.component.js';
import { NAccordion } from './accordion.component.js';

let nextAccordionTabId = 0;

/** A collapsible section of an `n-accordion`. */
@Component({
  selector: 'n-accordion-tab',
  standalone: true,
  imports: [NIcon],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NAccordionTab),
      multi: true,
    },
  ],
  template: `
    <div
      class="n-accordion-tab"
      [class.n-accordion-tab--active]="isSelected()"
      [class.n-accordion-tab--disabled]="isDisabled()"
    >
      <button
        class="n-accordion-tab__header"
        type="button"
        [attr.aria-expanded]="isSelected()"
        [attr.aria-controls]="contentId"
        [disabled]="isDisabled()"
        (click)="toggle()"
        (blur)="onTouched()"
      >
        <span class="n-accordion-tab__header-content">
          @if (icon()) {
            <n-icon [name]="icon()!" size="sm" class="n-accordion-tab__header-icon-prefix" />
          }
          <span class="n-accordion-tab__header-title">{{ header() }}</span>
        </span>
        <span class="n-accordion-tab__header-chevron">
          <n-icon name="chevron-right" size="sm" />
        </span>
      </button>
      <div
        class="n-accordion-tab__content-wrapper"
        [id]="contentId"
        [attr.inert]="isSelected() ? null : ''"
      >
        <div class="n-accordion-tab__content-clip">
          <div class="n-accordion-tab__content">
            <ng-content />
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-accordion-tab {
        border-bottom: 1px solid var(--n-border-1);
      }

      :host(:last-child) .n-accordion-tab {
        border-bottom: none;
      }

      .n-accordion-tab__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        padding: 11px 14px;
        border: 0;
        background: transparent;
        text-align: start;
        font-family: inherit;
        line-height: inherit;
        cursor: pointer;
        user-select: none;
        font-size: var(--n-font-size-10, 10px);
        font-weight: var(--n-font-weight-bold, 700);
        letter-spacing: 0.09em;
        text-transform: uppercase;
        color: var(--n-text-3);
        transition: color var(--n-transition-fast);
        min-height: var(--n-touch-target, auto);
      }

      .n-accordion-tab__header:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: -2px;
        border-radius: var(--n-radius-md);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-accordion-tab__header:hover:not(:disabled) {
          color: var(--n-text-1);
        }
      }

      .n-accordion-tab__header-content {
        display: flex;
        align-items: center;
        gap: var(--n-space-2, 8px);
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .n-accordion-tab__header-icon-prefix {
        opacity: 0.6;
      }

      .n-accordion-tab__header-chevron {
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform var(--n-transition-base, 220ms);
      }

      .n-accordion-tab--active .n-accordion-tab__header-chevron {
        transform: rotate(calc(90deg * var(--n-dir, 1)));
      }

      .n-accordion-tab__content-wrapper {
        display: grid;
        grid-template-rows: 0fr;
        transition: grid-template-rows var(--n-transition-base, 260ms ease-in-out);
      }

      .n-accordion-tab--active .n-accordion-tab__content-wrapper {
        grid-template-rows: 1fr;
      }

      .n-accordion-tab__content-clip {
        min-width: 0;
        min-height: 0;
        overflow: hidden;
      }

      .n-accordion-tab__content {
        padding: 0 14px 12px;
      }

      .n-accordion-tab--disabled {
        opacity: 0.5;
      }

      .n-accordion-tab--disabled .n-accordion-tab__header {
        cursor: not-allowed;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-accordion-tab__header-chevron,
        .n-accordion-tab__content-wrapper {
          transition: none;
        }
      }
    `,
  ],
})
export class NAccordionTab implements ControlValueAccessor {
  /** @internal The closest accordion, which may be inside another one. */
  readonly accordion = inject(NAccordion, { optional: true });

  protected readonly contentId = `n-accordion-content-${++nextAccordionTabId}`;

  /** Text of the button that toggles the section. */
  readonly header = input.required<string>();
  /** Icon name shown before the header. */
  readonly icon = input<string | undefined>(undefined);
  /** Prevents opening or closing the section. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Whether the section is open. */
  readonly selected = model(false);

  private readonly formSelected = signal<boolean | undefined>(undefined);
  private readonly formDisabled = signal(false);
  private onChange: (selected: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  protected readonly isSelected = computed(() => this.formSelected() ?? this.selected());
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  writeValue(value: unknown): void {
    this.formSelected.set(value === true);
  }

  registerOnChange(onChange: (selected: boolean) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  toggle(): void {
    if (this.isDisabled()) {
      return;
    }

    const nextState = !this.isSelected();
    if (this.accordion) {
      this.accordion.onTabToggle(this, nextState);
    } else {
      this.applySelection(nextState);
    }
  }

  /** @internal Applies a user toggle or its effect on another panel in the group. */
  applySelection(nextState: boolean, fromSibling = false): void {
    const current = this.formSelected();
    if (current !== undefined) {
      if (this.formDisabled() || current === nextState) {
        return;
      }
      this.formSelected.set(nextState);
      this.onChange(nextState);
      if (fromSibling) {
        // The user acted on another panel, so this header will not get a blur event.
        this.onTouched();
      }
    }
    this.selected.set(nextState);
  }
}
