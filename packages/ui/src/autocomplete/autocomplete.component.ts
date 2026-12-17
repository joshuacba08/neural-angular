import {
  APP_ID,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  HostListener,
  inject,
  InjectionToken,
  input,
  model,
  output,
  Renderer2,
  signal,
  ViewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { NFieldMessage, NRequiredMark } from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';

const AUTOCOMPLETE_IDS = new InjectionToken('Neural autocomplete IDs', {
  providedIn: 'root',
  factory: () => ({ next: 0 }),
});

/**
 * Text field that suggests options while the user types. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-autocomplete',
  standalone: true,
  imports: [NFieldMessage, NIcon, NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NAutoComplete),
      multi: true,
    },
  ],
  template: `
    <div class="n-autocomplete" [class.n-autocomplete--invalid]="!!error()">
      @if (label()) {
        <label class="n-autocomplete__label" [for]="inputId"
          >{{ label() }}
          @if (required()) {
            <n-required-mark />
          }
        </label>
      }
      <div class="n-search">
        <n-icon
          name="search"
          class="n-search-ico"
          size="sm"
          aria-hidden="true"
        />
        <input
          #inputEl
          type="text"
          role="combobox"
          aria-autocomplete="list"
          [id]="inputId"
          [attr.aria-label]="label() ? null : placeholder() || t.search"
          [attr.aria-expanded]="popupVisible()"
          [attr.aria-controls]="popupVisible() ? listboxId : null"
          [attr.aria-activedescendant]="
            popupVisible() ? optionId(visibleActiveIndex()) : null
          "
          [placeholder]="placeholder()"
          [value]="displayValue()"
          [disabled]="isDisabled()"
          [required]="required()"
          [attr.aria-invalid]="error() ? 'true' : null"
          [attr.aria-describedby]="descriptionId()"
          (input)="onInput(inputEl.value)"
          (select)="$event.stopPropagation()"
          (focus)="onFocus()"
          (blur)="handleBlur()"
          (keydown)="onKeyDown($event)"
          class="nn-input"
        />
      </div>

      @if (popupVisible()) {
        <div
          class="nn-ac-drop"
          [id]="listboxId"
          role="listbox"
          [attr.aria-label]="label() || placeholder() || t.suggestions"
        >
          @for (item of suggestions(); track $index) {
            @let active = $index === visibleActiveIndex();
            @let optionLabel = getLabel(item);
            <div
              class="nn-ac-item"
              role="option"
              [id]="optionId($index)"
              [class.on]="active"
              [attr.aria-selected]="active"
              [attr.aria-label]="optionLabel"
              (mousedown)="$event.preventDefault()"
              (click)="selectItem(item)"
              (mouseenter)="activeIndex.set($index)"
            >
              <n-icon
                name="box"
                class="nn-ac-item-ico"
                size="sm"
                aria-hidden="true"
              />
              <span>
                @let parts = getParts(optionLabel, query());
                <span>{{ parts.prefix }}</span>
                <span class="nn-ac-hl">{{ parts.match }}</span>
                <span>{{ parts.suffix }}</span>
              </span>
            </div>
          }
        </div>
      }
    </div>
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="error()" />
    }
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        position: relative;
      }

      .n-autocomplete {
        position: relative;
        width: 100%;
      }

      .n-autocomplete__label {
        display: block;
        margin-bottom: var(--n-space-2);
        color: var(--n-text-2);
        font-size: var(--n-font-size-14);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-search {
        position: relative;
        width: 100%;
      }

      .n-search-ico {
        position: absolute;
        left: 13px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--n-text-3);
        pointer-events: none;
      }

      .nn-input {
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
        padding: 0 14px 0 38px !important;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      @media (hover: hover) {
        .nn-input:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .nn-input:focus-visible {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .nn-ac-drop {
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        background:
          linear-gradient(var(--n-surface-3), var(--n-surface-3)) padding-box,
          var(--n-gradient-border-primary, var(--n-gradient-border)) border-box;
        border: 1px solid transparent;
        border-radius: var(--n-radius-md);
        margin-top: 4px;
        overflow: hidden;
        box-shadow: var(--n-elevation-3, 0 8px 24px rgba(0, 0, 0, 0.62));
        z-index: 10;
        display: flex;
        flex-direction: column;
      }

      .nn-ac-item {
        padding: 9px 14px;
        font-size: 13px;
        color: var(--n-text-2);
        cursor: pointer;
        transition: background 120ms;
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: var(--n-touch-target, auto);
        box-sizing: border-box;
      }

      .nn-ac-item.on {
        background: rgba(66, 133, 244, 0.1);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .nn-ac-item:hover {
          background: rgba(66, 133, 244, 0.1);
          color: var(--n-text-1);
        }
      }

      .nn-ac-item-ico {
        color: var(--n-text-3);
        flex-shrink: 0;
      }

      .nn-ac-hl {
        color: var(--n-color-primary-bright);
        font-weight: 600;
      }

      .n-autocomplete--invalid .nn-input {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }
    `,
  ],
})
export class NAutoComplete implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  private readonly elementRef = inject(ElementRef);
  private readonly renderer = inject(Renderer2);

  /** Accessible visible field label. */
  readonly label = input('');
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  /** Input placeholder text. */
  readonly placeholder = input<string>('');
  /** Filtered array of strings or objects. */
  readonly suggestions = input<readonly any[]>([]);
  /** Object property name used for label extraction. */
  readonly field = input<string | undefined>(undefined);
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });

  /** Selected suggestion, or the typed text. */
  readonly value = model<any>(null);
  /** Emits the user query string on input. */
  readonly completeMethod = output<string>();
  /** Emits the chosen suggestion item. */
  readonly select = output<any>();

  readonly query = signal('');
  readonly isOpen = signal(false);
  readonly activeIndex = signal(0);

  private readonly formValue = signal<unknown>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly inputId = `n-autocomplete-${inject(APP_ID)}-${++inject(AUTOCOMPLETE_IDS).next}`;
  protected readonly listboxId = `${this.inputId}-listbox`;
  private readonly messageId = `${this.inputId}-message`;
  protected readonly descriptionId = computed(() =>
    this.error() || this.hint() ? this.messageId : null,
  );
  protected readonly popupVisible = computed(
    () => this.isOpen() && !this.isDisabled() && this.suggestions().length > 0,
  );
  protected readonly visibleActiveIndex = computed(() => {
    const index = this.activeIndex();
    return index >= 0 && index < this.suggestions().length ? index : 0;
  });

  @ViewChild('inputEl') inputEl!: ElementRef<any>;

  protected optionId(index: number): string {
    return `${this.inputId}-option-${index}`;
  }

  writeValue(value: unknown): void {
    this.formValue.set(value ?? null);
    this.query.set('');
    this.activeIndex.set(0);
    this.isOpen.set(false);
    if (this.inputEl) {
      this.renderer.setProperty(
        this.inputEl.nativeElement,
        'value',
        this.displayValue(),
      );
    }
  }

  registerOnChange(onChange: (value: unknown) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
    if (disabled) {
      this.isOpen.set(false);
    }
  }

  protected handleBlur(): void {
    this.isOpen.set(false);
    this.onTouched();
  }

  onInput(val: string): void {
    if (this.isDisabled()) {
      return;
    }
    this.query.set(val);
    this.activeIndex.set(0);
    this.isOpen.set(true);
    this.commit(val);
    this.completeMethod.emit(val);
  }

  onFocus(): void {
    if (!this.isDisabled() && (this.query() || this.suggestions().length > 0)) {
      this.isOpen.set(true);
    }
  }

  selectItem(item: any): void {
    if (this.isDisabled()) {
      return;
    }
    const label = this.getLabel(item);
    this.query.set(label);
    this.isOpen.set(false);
    this.commit(item);
    this.select.emit(item);
  }

  displayValue(): string {
    const formValue = this.formValue();
    const val = formValue === undefined ? this.value() : formValue;
    if (!val) return '';
    return this.getLabel(val);
  }

  getLabel(item: any): string {
    if (item && typeof item === 'object') {
      const f = this.field();
      return f ? item[f] : JSON.stringify(item);
    }
    return String(item ?? '');
  }

  getParts(
    label: string,
    query: string,
  ): { prefix: string; match: string; suffix: string } {
    if (!query) return { prefix: label, match: '', suffix: '' };
    const idx = label.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return { prefix: label, match: '', suffix: '' };
    return {
      prefix: label.substring(0, idx),
      match: label.substring(idx, idx + query.length),
      suffix: label.substring(idx + query.length),
    };
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.isDisabled() || event.isComposing) {
      return;
    }

    const open = this.popupVisible();
    if (event.key === 'Escape') {
      this.isOpen.set(false);
      if (open) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }

    const count = this.suggestions().length;
    if (count === 0) {
      return;
    }
    const activeIndex = this.visibleActiveIndex();
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.activeIndex.set(open ? (activeIndex + 1) % count : 0);
        this.isOpen.set(true);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.activeIndex.set(
          open ? (activeIndex - 1 + count) % count : count - 1,
        );
        this.isOpen.set(true);
        break;
      case 'Enter':
        if (open) {
          event.preventDefault();
          this.selectItem(this.suggestions()[activeIndex]);
        }
        break;
    }
  }

  private commit(value: unknown): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(value);
      this.onChange(value);
    }
    this.value.set(value);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: any): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }
}
