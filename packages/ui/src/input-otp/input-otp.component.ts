import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  output,
  Renderer2,
  signal,
  viewChildren,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import {
  injectFieldId,
  NFieldLabel,
  NFieldMessage,
} from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

type NOtpInputLike = {
  value?: string;
  focus?: () => void;
  select?: () => void;
};

type NOtpKeyEventLike = {
  key?: string;
  preventDefault?: () => void;
};

type NOtpClipboardEventLike = {
  preventDefault?: () => void;
  clipboardData?: { getData(type: string): string } | null;
};

/** One box per character of a one-time code. Works with Angular forms. */
@Component({
  selector: 'n-input-otp',
  standalone: true,
  imports: [NFieldLabel, NFieldMessage],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NInputOtp),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    @if (label(); as text) {
      <n-field-label [id]="labelId" [label]="text" [required]="required()" />
    }
    <div
      class="n-otp"
      [class.n-otp--invalid]="!!fieldError()"
      role="group"
      [attr.aria-disabled]="isDisabled() ? 'true' : null"
      [attr.aria-label]="label() ? null : ariaLabel()"
      [attr.aria-labelledby]="label() ? labelId : null"
      [attr.aria-describedby]="descriptionId()"
    >
      @for (cell of cells(); track $index; let i = $index) {
        <input
          #box
          class="n-otp__box"
          [class.n-otp__box--filled]="!!digits()[i]"
          type="text"
          inputmode="numeric"
          [attr.autocomplete]="i === 0 ? 'one-time-code' : 'off'"
          [value]="digits()[i]"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [placeholder]="placeholder()"
          [attr.aria-label]="t.digit(i + 1)"
          [attr.aria-invalid]="fieldError() ? 'true' : null"
          (input)="onInput(i, $event)"
          (keydown)="onKeydown(i, $event)"
          (paste)="onPaste($event)"
          (focus)="onFocus($event)"
        />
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
        max-width: 100%;
      }

      /* A code reads from left to right in every language. */
      .n-otp {
        direction: ltr;
        display: flex;
        width: fit-content;
        max-width: 100%;
        gap: var(--n-space-2);
      }

      .n-otp__box {
        box-sizing: border-box;
        flex: 0 1 44px;
        width: 44px;
        min-width: 0;
        height: 52px;
        padding: 0;
        border: 1.5px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-20);
        font-weight: var(--n-font-weight-semibold);
        text-align: center;
        outline: none;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-otp__box:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-otp__box--filled {
        border-color: color-mix(
          in srgb,
          var(--n-color-primary) 35%,
          transparent
        );
      }

      .n-otp__box:focus {
        border-color: var(--n-field-border-focus);
        background: var(--n-field-bg-hover);
        box-shadow: var(--n-focus-ring);
      }

      .n-otp__box:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }

      .n-otp--invalid .n-otp__box:not(:focus) {
        border-color: var(--n-color-danger);
      }
    `,
  ],
})
export class NInputOtp implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** Visible label above the field. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Number of discrete code slots. */
  readonly length = input(6, { transform: numberAttribute });
  /** Concatenated OTP string. */
  readonly value = input('');
  /** Disables all OTP slots. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Needs `label`. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Character shown in the empty boxes. */
  readonly placeholder = input('·');
  /** Accessible name for screen readers when there is no `label`. */
  readonly ariaLabel = input(this.t.oneTimeCode);
  /** Emitted with the new value when the user changes it. */
  readonly valueChange = output<string>();
  /** Emitted with the code when every box is filled. */
  readonly completed = output<string>();

  private readonly fieldId = injectFieldId('otp');
  protected readonly labelId = `${this.fieldId}-label`;
  private readonly messageId = `${this.fieldId}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  private readonly boxes = viewChildren<ElementRef<NOtpInputLike>>('box');
  /** What the user typed in each box, until the app sets another value. */
  private readonly edits = linkedSignal<string, string[]>({
    source: () => this.value(),
    computation: (value, previous) =>
      previous && value === this.lastEmitted ? previous.value : [],
  });
  private lastEmitted: string | undefined;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly formValue = signal<string | undefined>(undefined);
  private readonly formDisabled = signal(false);
  private onChange: (code: string) => void = () => {};
  private onTouched: () => void = () => {};
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );

  readonly cells = computed(() => Array.from({ length: this.length() }));
  readonly digits = computed<string[]>(() => {
    const fromValue = (this.formValue() ?? this.value())
      .slice(0, this.length())
      .split('');
    const overrides = this.edits();
    return this.cells().map(
      (_, index) => overrides[index] ?? fromValue[index] ?? '',
    );
  });

  writeValue(value: unknown): void {
    const code = value == null ? '' : String(value);
    this.formValue.set(code);
    this.edits.set([]);
    this.boxes().forEach(({ nativeElement }, index) => {
      this.renderer.setProperty(nativeElement, 'value', code[index] ?? '');
    });
  }

  registerOnChange(onChange: (code: string) => void): void {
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

  onInput(index: number, event: Event): void {
    if (this.isLocked()) {
      return;
    }
    const box = event.target as HTMLInputElement | null;
    const raw = box?.value ?? '';
    const typed = raw.replace(/\D/g, '');
    const previous = this.digits()[index];
    // Typing over a digit leaves two in the box. More come from autofill.
    if (typed.length > (previous ? 2 : 1)) {
      this.fill(typed, typed.length < this.length() ? index : 0);
      if (box) {
        this.renderer.setProperty(box, 'value', this.digits()[index]);
      }
      return;
    }
    const char =
      typed.length === 2 && typed[1] === previous ? typed[0] : typed.slice(-1);

    if (box && raw !== char) {
      this.renderer.setProperty(box, 'value', char);
    }
    this.setDigit(index, char);

    if (char) {
      this.focusBox(index + 1);
    }
  }

  onKeydown(index: number, event: NOtpKeyEventLike): void {
    if (event.key === 'Backspace' && !this.digits()[index]) {
      this.focusBox(index - 1);
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault?.();
      this.focusBox(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault?.();
      this.focusBox(index + 1);
    }
  }

  onPaste(event: NOtpClipboardEventLike): void {
    if (this.isLocked()) {
      return;
    }
    event.preventDefault?.();
    const pasted = (event.clipboardData?.getData('text') ?? '').replace(
      /\D/g,
      '',
    );

    if (!pasted) {
      return;
    }

    this.fill(pasted, 0);
  }

  /** Writes a code from a box on and empties the boxes after it. */
  private fill(code: string, start: number): void {
    const next = this.digits().map((digit, index) =>
      index < start ? digit : (code[index - start] ?? ''),
    );
    this.edits.set(next);
    this.emit(next);
    this.focusBox(Math.min(start + code.length, this.length() - 1));
  }

  onFocus(event: Event): void {
    (
      event as unknown as { target?: { select?: () => void } }
    ).target?.select?.();
  }

  private setDigit(index: number, char: string): void {
    const next = this.digits().slice();
    next[index] = char;
    this.edits.set(next);
    this.emit(next);
  }

  private emit(values: string[]): void {
    const code = values.join('');
    this.lastEmitted = code;
    if (this.formValue() !== undefined) {
      this.onChange(code);
    }
    this.valueChange.emit(code);

    if (
      code.length === this.length() &&
      values.every((digit) => digit !== '')
    ) {
      this.completed.emit(code);
    }
  }

  private focusBox(index: number): void {
    this.boxes()[index]?.nativeElement.focus?.();
  }
}
