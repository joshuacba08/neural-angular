import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import { injectFieldId, NRequiredMark } from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NativeTextValueAccessor } from '../forms/native-text-value-accessor.js';
import { NIcon } from '../icon/icon.component.js';
import type { NPasswordSize, NPasswordStrength } from './password.types.js';

/**
 * Password field that can reveal its text and rate its strength. Works with
 * Angular forms.
 */
@Component({
  selector: 'n-password',
  standalone: true,
  imports: [NIcon, NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NPassword),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    <div
      class="n-password"
      [class.n-password--sm]="size() === 'sm'"
      [class.n-password--md]="size() === 'md'"
      [class.n-password--lg]="size() === 'lg'"
      [class.n-password--invalid]="!!fieldError()"
      [class.n-password--disabled]="isDisabled()"
      [attr.aria-disabled]="isDisabled() || null"
    >
      @if (label()) {
        <label class="n-password__label" [for]="inputId"
          >{{ label() }}
          @if (required()) {
            <n-required-mark />
          }
        </label>
      }

      <div class="n-password__shell">
        <input
          #nativeInput
          class="n-password__control"
          [id]="inputId"
          [type]="visible() ? 'text' : 'password'"
          [value]="displayValue()"
          [attr.placeholder]="placeholder()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [required]="required()"
          [attr.autocomplete]="autocomplete()"
          autocapitalize="none"
          spellcheck="false"
          [attr.aria-label]="label() ? null : ariaLabel()"
          [attr.aria-invalid]="fieldError() ? 'true' : null"
          [attr.aria-describedby]="descriptionId()"
          (input)="handleInput($event)"
          (compositionstart)="form.handleCompositionStart()"
          (compositionend)="form.handleCompositionEnd($event)"
        />

        <button
          type="button"
          class="n-password__toggle"
          [attr.aria-label]="visible() ? t.hidePassword : t.showPassword"
          [disabled]="isDisabled()"
          (click)="toggleVisible()"
        >
          <n-icon [name]="visible() ? 'eye-off' : 'eye'" size="sm" />
        </button>
      </div>

      @if (strengthVisible()) {
        <div
          class="n-password__strength"
          [class.n-password__strength--weak]="strength().level === 'weak'"
          [class.n-password__strength--medium]="strength().level === 'medium'"
          [class.n-password__strength--strong]="strength().level === 'strong'"
        >
          <span class="n-password__bar"></span>
          <span class="n-password__bar"></span>
          <span class="n-password__bar"></span>
        </div>
        <span
          class="n-password__strength-label"
          aria-live="polite"
          [id]="strengthId"
          >{{ strength().label }}</span
        >
      }

      @if (fieldError()) {
        <p
          class="n-password__message n-password__message--error"
          [id]="messageId"
        >
          {{ fieldError() }}
        </p>
      } @else if (hint()) {
        <p class="n-password__message" [id]="messageId">{{ hint() }}</p>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-password {
        display: grid;
        gap: var(--n-space-2);
      }

      .n-password__label {
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-password__shell {
        position: relative;
        display: flex;
        align-items: center;
      }

      .n-password__control {
        box-sizing: border-box;
        width: 100%;
        min-width: 0;
        padding: 0;
        padding-inline-end: 42px;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        outline: none;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      .n-password__control::placeholder {
        color: var(--n-field-placeholder);
      }

      @media (hover: hover) {
        .n-password__control:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-password__control:focus-visible {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-password--sm .n-password__control {
        min-height: max(34px, var(--n-touch-target, 0px));
        padding-inline-start: var(--n-space-3);
        font-size: var(--n-font-size-13);
      }

      .n-password--md .n-password__control {
        min-height: 44px;
        padding-inline-start: var(--n-space-4);
        font-size: var(--n-font-size-14);
      }

      .n-password--lg .n-password__control {
        min-height: 50px;
        padding-inline-start: var(--n-space-5);
        font-size: var(--n-font-size-15);
      }

      .n-password__toggle {
        position: absolute;
        inset-inline-end: 6px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-2);
        cursor: pointer;
        transition:
          color var(--n-transition-fast),
          background var(--n-transition-fast);
      }

      /* Larger touch area that does not change the layout. */
      .n-password__toggle::after {
        content: '';
        position: absolute;
        inset: min(0px, calc((100% - var(--n-touch-target, 0px)) / 2));
      }

      @media (hover: hover) {
        .n-password__toggle:hover:not(:disabled) {
          background: color-mix(in srgb, var(--n-text-1) 8%, transparent);
          color: var(--n-text-1);
        }
      }

      .n-password__toggle:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 1px;
      }

      .n-password__strength {
        display: flex;
        gap: var(--n-space-1);
        margin-top: var(--n-space-1);
      }

      .n-password__bar {
        flex: 1;
        height: 3px;
        border-radius: var(--n-radius-full);
        background: color-mix(in srgb, var(--n-text-1) 14%, transparent);
        transition: background var(--n-transition-base);
      }

      .n-password__strength--weak .n-password__bar:nth-child(1) {
        background: var(--n-color-danger);
      }

      .n-password__strength--medium .n-password__bar:nth-child(-n + 2) {
        background: var(--n-color-warning);
      }

      .n-password__strength--strong .n-password__bar {
        background: var(--n-color-success);
      }

      .n-password__strength-label {
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-11);
        color: var(--n-text-2);
      }

      .n-password__strength--weak ~ .n-password__strength-label {
        color: var(--n-color-danger);
      }

      .n-password__strength--medium ~ .n-password__strength-label {
        color: var(--n-color-warning);
      }

      .n-password__strength--strong ~ .n-password__strength-label {
        color: var(--n-color-success);
      }

      .n-password--invalid .n-password__control {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      .n-password--disabled > :not(.n-password__message) {
        opacity: 0.58;
      }

      .n-password__message {
        margin: 0;
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        line-height: 1.5;
      }

      .n-password__message--error {
        color: var(--n-color-danger);
      }

      @media (forced-colors: active) {
        .n-password__bar {
          outline: 1px solid CanvasText;
        }

        .n-password__strength--weak .n-password__bar:nth-child(1),
        .n-password__strength--medium .n-password__bar:nth-child(-n + 2),
        .n-password__strength--strong .n-password__bar {
          background: Highlight;
        }
      }
    `,
  ],
})
export class NPassword implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  readonly inputId = injectFieldId('password');
  readonly messageId = `${this.inputId}-message`;
  protected readonly strengthId = `${this.inputId}-strength`;

  /** Field label. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Text shown while the field is empty. */
  readonly placeholder = input<string | undefined>(undefined);
  /** Accessible name when there is no visible `label`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /**
   * What password managers do with the field. Use `current-password` to sign in,
   * usually with `showStrength` off.
   */
  readonly autocomplete = input<
    'new-password' | 'current-password' | 'one-time-code' | 'off'
  >('new-password');
  /** Current value. */
  readonly value = input('');
  /** Height of the field. */
  readonly size = input<NPasswordSize>('md');
  /** Disables input and visibility toggle. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. */
  readonly required = input(false, { transform: booleanAttribute });
  /**
   * Shows an estimate of the strength, from the length and the kinds of
   * characters. It does not look for common or leaked passwords.
   */
  readonly showStrength = input(true, { transform: booleanAttribute });
  /** Emitted with the new value when the user changes it. */
  readonly valueChange = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly nativeInput =
    viewChild<ElementRef<HTMLInputElement>>('nativeInput');
  protected readonly form = new NativeTextValueAccessor(
    () => this.nativeInput()?.nativeElement,
  );
  private readonly standaloneValue = linkedSignal(() => this.value());
  protected readonly displayValue = computed(
    () => this.form.value() ?? this.standaloneValue(),
  );
  protected readonly isDisabled = computed(
    () => this.disabled() || this.form.disabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );

  private readonly visibleState = signal(false);
  readonly visible = this.visibleState.asReadonly();

  readonly strength = computed<NPasswordStrength>(() => {
    const password = this.displayValue();
    const { length } = password;
    const kinds = [/\p{Ll}/u, /\p{Lu}/u, /\d/, /[^\p{L}\d]/u].filter((kind) =>
      kind.test(password),
    ).length;
    const isRepetitive = new Set(password).size < 5;

    // A long passphrase is strong without capitals or symbols.
    if (length < 8 || isRepetitive || (kinds < 2 && length < 16)) {
      return { level: 'weak', label: this.t.passwordWeak };
    }

    if (length < 12 || (kinds < 3 && length < 16)) {
      return { level: 'medium', label: this.t.passwordMedium };
    }

    return { level: 'strong', label: this.t.passwordStrong };
  });
  protected readonly strengthVisible = computed(
    () => this.showStrength() && !!this.displayValue(),
  );

  writeValue(value: unknown): void {
    this.form.writeValue(value);
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.form.registerOnChange(onChange);
  }

  registerOnTouched(onTouched: () => void): void {
    this.form.registerOnTouched(onTouched);
  }

  setDisabledState(disabled: boolean): void {
    this.form.setDisabledState(disabled);
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.form.handleBlur();
    }
  }

  descriptionId(): string | null {
    const ids = [
      this.fieldError() || this.hint() ? this.messageId : '',
      this.strengthVisible() ? this.strengthId : '',
    ];
    return ids.filter(Boolean).join(' ') || null;
  }

  toggleVisible(): void {
    if (!this.isDisabled()) {
      this.visibleState.update((visible) => !visible);
    }
  }

  handleInput(event: Event): void {
    const value = this.form.handleInput(event);
    this.standaloneValue.set(value);
    this.valueChange.emit(value);
  }
}
