import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import {
  injectFieldId,
  NFieldMessage,
  NRequiredMark,
} from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { OptionTypeahead } from '../forms/option-typeahead.js';

/** List of options that stays visible. Works with Angular forms. */
@Component({
  selector: 'n-listbox',
  standalone: true,
  imports: [NFieldMessage, NIcon, NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NListbox),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    @if (label()) {
      <div class="nn-listbox__label" [id]="labelId">
        {{ label() }}
        @if (required()) {
          <n-required-mark />
        }
      </div>
    }
    <div
      #list
      class="nn-listbox"
      [class.nn-listbox--invalid]="!!fieldError()"
      role="listbox"
      [tabIndex]="isDisabled() || options().length === 0 ? -1 : 0"
      [attr.aria-labelledby]="label() ? labelId : null"
      [attr.aria-label]="label() ? null : ariaLabel()"
      [attr.aria-multiselectable]="multiple() ? 'true' : null"
      [attr.aria-required]="required() ? 'true' : null"
      [attr.aria-invalid]="fieldError() ? 'true' : null"
      [attr.aria-describedby]="descriptionId()"
      [attr.aria-disabled]="isDisabled()"
      [attr.aria-readonly]="readonly() ? 'true' : null"
      [attr.aria-activedescendant]="activeOptionId()"
      (focus)="handleFocus()"
      (keydown)="handleKeydown($event)"
    >
      @for (option of options(); track $index) {
        @let isSel = isSelected(option);
        <div
          #optionRow
          class="nn-lb-item"
          role="option"
          [id]="optionId($index)"
          [class.on]="isSel"
          [class.nn-lb-item--active]="$index === activeIndex()"
          [attr.aria-selected]="isSel"
          (mousedown)="$event.preventDefault()"
          (click)="activateOption($index, option, list)"
        >
          @if (multiple()) {
            <span class="nn-lb-check" aria-hidden="true">
              @if (isSel) {
                <n-icon name="check" size="xs" />
              }
            </span>
          }
          <span class="nn-lb-label">{{ getLabel(option) }}</span>
          @if (!multiple() && isSel) {
            <n-icon name="check" size="xs" aria-hidden="true" />
          }
        </div>
      }
    </div>
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
    }
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .nn-listbox {
        border-radius: var(--n-radius-md);
        border: 1px solid var(--n-field-border);
        background: var(--n-surface-2);
        max-height: var(--n-listbox-max-height, 320px);
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
      }

      .nn-listbox__label {
        margin-bottom: var(--n-space-2);
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
      }

      .nn-lb-item {
        padding: 9px 14px;
        border: 0;
        background: transparent;
        font-family: inherit;
        font-size: 13px;
        color: var(--n-text-2);
        cursor: pointer;
        transition: background 120ms;
        display: flex;
        align-items: center;
        gap: 10px;
        border-bottom: 1px solid var(--n-border-0);
        box-sizing: border-box;
        text-align: start;
        flex-shrink: 0;
        min-height: var(--n-touch-target, auto);
      }

      .nn-lb-item:last-child {
        border-bottom: none;
      }

      @media (hover: hover) {
        .nn-listbox[aria-disabled='false'] .nn-lb-item:hover {
          background: rgb(var(--n-ink) / 0.04);
          color: var(--n-text-1);
        }
      }

      .nn-listbox:focus-visible {
        border-color: var(--n-field-border-focus);
        outline: none;
        box-shadow: var(--n-focus-ring);
      }

      .nn-listbox:focus-visible .nn-lb-item--active {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      .nn-listbox[aria-disabled='true'] .nn-lb-item {
        opacity: 0.58;
        cursor: not-allowed;
      }

      .nn-lb-item.on {
        background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
        color: var(--n-color-primary-bright);
      }

      .nn-lb-check {
        width: 16px;
        height: 16px;
        border-radius: 4px;
        border: 1.5px solid var(--n-border-2);
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 150ms;
        box-sizing: border-box;
        color: #fff;
      }

      .nn-lb-label {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .nn-lb-item.on .nn-lb-check {
        background: var(
          --n-gradient-primary-secondary,
          linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)
        );
        border-color: transparent;
      }

      .nn-listbox--invalid {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }
    `,
  ],
})
export class NListbox implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** Visible heading bound via aria-labelledby. */
  readonly label = input('');
  /** Accessible name when there is no visible `label`. */
  readonly ariaLabel = input(this.t.options);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Array of primitive or object options. */
  readonly options = input<readonly any[]>([]);
  /** Property key when options are objects. */
  readonly field = input<string | undefined>(undefined);
  /** Enables multi-selection. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /**
   * Marks the field as required. Validation stays in your form. The user can
   * then change the option of a single selection but not remove it.
   */
  readonly required = input(false, { transform: booleanAttribute });

  /** Selected option, or options when `multiple` is set. */
  readonly value = model<any>(null);
  /** Emitted with the new value when the selection changes. */
  readonly select = output<any>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly optionRows =
    viewChildren<ElementRef<HTMLElement>>('optionRow');
  private readonly controlId = injectFieldId('listbox');
  protected readonly labelId = `${this.controlId}-label`;
  private readonly messageId = `${this.controlId}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  private readonly focusedIndex = signal<number | null>(null);
  private readonly typeahead = new OptionTypeahead();
  private readonly formValue = signal<unknown>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  protected readonly activeIndex = computed(() => {
    const options = this.options();
    const index =
      this.focusedIndex() ??
      Math.max(
        0,
        options.findIndex((option) => this.isSelected(option)),
      );
    return Math.min(index, options.length - 1);
  });
  protected readonly activeOptionId = computed(() => {
    const index = this.activeIndex();
    return this.isDisabled() || index < 0 ? null : this.optionId(index);
  });
  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: unknown): void {
    this.formValue.set(Array.isArray(value) ? [...value] : (value ?? null));
  }

  registerOnChange(onChange: (value: unknown) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.focusedIndex.set(null);
      this.typeahead.reset();
      this.onTouched();
    }
  }

  protected optionId(index: number): string {
    return `${this.controlId}-option-${index}`;
  }

  protected handleFocus(): void {
    const index = this.activeIndex();
    if (!this.isDisabled() && index >= 0) {
      this.focusOption(index);
    }
  }

  protected activateOption(
    index: number,
    option: any,
    list: HTMLElement,
  ): void {
    if (this.isLocked()) {
      return;
    }
    this.focusedIndex.set(index);
    list.focus({ preventScroll: true });
    this.selectOption(option);
  }

  protected handleKeydown(event: KeyboardEvent): void {
    const index = this.activeIndex();
    if (this.isDisabled() || index < 0 || event.isComposing) {
      return;
    }

    const options = this.options();
    const last = options.length - 1;
    let target: number;
    switch (event.key) {
      case 'ArrowDown':
        target = Math.min(index + 1, last);
        break;
      case 'ArrowUp':
        target = Math.max(index - 1, 0);
        break;
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = last;
        break;
      case ' ':
      case 'Enter':
        event.preventDefault();
        if (!event.repeat) {
          this.selectOption(options[index]);
        }
        return;
      default:
        target = this.typeahead.find(event, options, index, (option) =>
          this.getLabel(option),
        );
        if (target < 0) {
          return;
        }
    }
    event.preventDefault();
    this.focusOption(target);
  }

  private focusOption(index: number): void {
    this.focusedIndex.set(index);
    this.optionRows()[index]?.nativeElement.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  }

  selectOption(option: any): void {
    if (this.isLocked()) {
      return;
    }
    const value = this.currentValue();
    if (this.multiple()) {
      const current = Array.isArray(value) ? [...value] : [];
      const index = current.findIndex((item) => this.isEqual(item, option));

      if (index === -1) {
        current.push(option);
      } else {
        current.splice(index, 1);
      }

      this.commit(current);
      return;
    }

    const isSelected = this.isEqual(value, option);
    if (isSelected && this.required()) {
      return;
    }
    this.commit(isSelected ? null : option);
  }

  isSelected(option: any): boolean {
    const val = this.currentValue();
    if (this.multiple()) {
      return Array.isArray(val)
        ? val.some((item) => this.isEqual(item, option))
        : false;
    }
    return this.isEqual(val, option);
  }

  private currentValue(): unknown {
    const formValue = this.formValue();
    return formValue === undefined ? this.value() : formValue;
  }

  private commit(value: unknown): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(value);
      this.onChange(value);
    }
    this.value.set(value);
    this.select.emit(value);
  }

  getLabel(item: any): string {
    if (item && typeof item === 'object') {
      const f = this.field();
      return f ? item[f] : JSON.stringify(item);
    }
    return String(item ?? '');
  }

  private isEqual(a: any, b: any): boolean {
    if (a && typeof a === 'object' && b && typeof b === 'object') {
      const f = this.field();
      if (f) return a[f] === b[f];
      return JSON.stringify(a) === JSON.stringify(b);
    }
    return a === b;
  }
}
