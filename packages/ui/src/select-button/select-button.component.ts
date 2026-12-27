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
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import {
  injectFieldId,
  NFieldLabel,
  NFieldMessage,
} from '../forms/field-parts.js';

/**
 * Row of buttons that selects one or several options. Works with Angular forms.
 */
@Component({
  selector: 'n-select-button',
  standalone: true,
  imports: [NFieldLabel, NFieldMessage],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NSelectButton),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    @if (label(); as text) {
      <n-field-label [id]="labelId" [label]="text" [required]="required()" />
    }
    <div
      class="nn-selbtn"
      [class.nn-selbtn--invalid]="!!fieldError()"
      role="group"
      [attr.aria-disabled]="isDisabled() ? 'true' : null"
      [attr.aria-label]="label() ? null : ariaLabel()"
      [attr.aria-labelledby]="label() ? labelId : null"
      [attr.aria-describedby]="descriptionId()"
    >
      @for (option of options(); track option) {
        @let isSel = isSelected(option);
        <button
          type="button"
          class="nn-selbtn-item"
          [class.on]="isSel"
          [attr.aria-pressed]="isSel"
          [disabled]="isDisabled()"
          [attr.aria-disabled]="readonly() ? 'true' : null"
          (click)="toggleOption(option)"
        >
          {{ getLabel(option) }}
        </button>
      }
    </div>
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
    }
  `,
  styles: [
    `
      :host {
        display: inline-block;
        box-sizing: border-box;
      }

      .nn-selbtn {
        display: flex;
        flex-wrap: wrap;
        background: var(--n-well-bg);
        padding: 3px;
        border-radius: 10px;
        gap: 3px;
        width: fit-content;
        box-sizing: border-box;
      }

      .nn-selbtn-item {
        padding: 6px 16px;
        border-radius: 7px;
        border: 1px solid transparent;
        cursor: pointer;
        font-family: var(--n-font-body);
        font-size: var(--n-font-size-13);
        font-weight: 500;
        line-height: normal;
        transition: all 160ms;
        background: transparent;
        color: var(--n-text-2);
        outline: none;
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .nn-selbtn-item:hover:not(:disabled) {
          color: var(--n-text-1);
        }
      }

      .nn-selbtn-item:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: 1px;
      }

      .nn-selbtn-item:disabled {
        opacity: 0.58;
        cursor: not-allowed;
      }

      .nn-selbtn-item.on {
        background:
          linear-gradient(var(--n-surface-2), var(--n-surface-2)) padding-box,
          var(--n-gradient-border-primary, var(--n-gradient-border)) border-box;
        color: var(--n-color-primary-bright);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
      }

      .nn-selbtn--invalid {
        box-shadow: 0 0 0 1px var(--n-color-danger);
      }
    `,
  ],
})
export class NSelectButton implements ControlValueAccessor {
  /** Visible label above the field. */
  readonly label = input<string | undefined>(undefined);
  /** Accessible name of the group when there is no visible `label`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Segmented option list. */
  readonly options = input<readonly any[]>([]);
  /** Label property for object options. */
  readonly field = input<string | undefined>(undefined);
  /** Allows toggling multiple segments. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /**
   * Marks the field as required. Needs `label`. The user can then change the
   * option of a single selection but not remove it.
   */
  readonly required = input(false, { transform: booleanAttribute });

  /** Active selection. */
  readonly value = model<any>(null);
  /** Emitted with the new value when the selection changes. */
  readonly select = output<any>();

  private readonly fieldId = injectFieldId('select-button');
  protected readonly labelId = `${this.fieldId}-label`;
  private readonly messageId = `${this.fieldId}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formValue = signal<unknown>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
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
      this.onTouched();
    }
  }

  toggleOption(option: any): void {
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
