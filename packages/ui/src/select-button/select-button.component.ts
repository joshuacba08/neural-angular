import {
  Component,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Row of buttons that selects one or several options. Works with Angular forms.
 */
@Component({
  selector: 'n-select-button',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NSelectButton),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    <div class="nn-selbtn">
      @for (option of options(); track option) {
        @let isSel = isSelected(option);
        <button
          type="button"
          class="nn-selbtn-item"
          [class.on]="isSel"
          [attr.aria-pressed]="isSel"
          [disabled]="formDisabled()"
          (click)="toggleOption(option)"
        >
          {{ getLabel(option) }}
        </button>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        box-sizing: border-box;
      }

      .nn-selbtn {
        display: flex;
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
        border: none;
        cursor: pointer;
        font-family: var(--n-font-body);
        font-size: 12px;
        font-weight: 500;
        transition: all 160ms;
        background: transparent;
        color: var(--n-text-3);
        outline: none;
      }

      .nn-selbtn-item:hover:not(:disabled) {
        color: var(--n-text-2);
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
        border: 1px solid transparent;
        color: var(--n-color-primary-bright);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
      }
    `,
  ],
})
export class NSelectButton implements ControlValueAccessor {
  /** Segmented option list. */
  readonly options = input<any[]>([]);
  /** Label property for object options. */
  readonly field = input<string | undefined>(undefined);
  /** Allows toggling multiple segments. */
  readonly multiple = input<boolean>(false);

  /** Active selection. */
  readonly value = model<any>(null);
  /** Emitted with the new value when the selection changes. */
  readonly select = output<any>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formValue = signal<unknown>(undefined);
  protected readonly formDisabled = signal(false);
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
    if (this.formDisabled()) {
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

    this.commit(this.isEqual(value, option) ? null : option);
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
