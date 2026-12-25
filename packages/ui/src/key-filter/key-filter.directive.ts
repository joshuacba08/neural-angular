import {
  booleanAttribute,
  computed,
  Directive,
  ElementRef,
  forwardRef,
  HostListener,
  inject,
  input,
  output,
} from '@angular/core';
import {
  type AbstractControl,
  NG_VALIDATORS,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';

export type NKeyFilterPreset =
  | 'pint'
  | 'int'
  | 'pnum'
  | 'num'
  | 'hex'
  | 'email'
  | 'alpha'
  | 'alphanum'
  | 'money';

export const N_KEY_FILTER_PRESETS: Readonly<Record<NKeyFilterPreset, RegExp>> = {
  pint: /[\d]/,
  int: /[\d-]/,
  pnum: /[\d.]/,
  num: /[\d.-]/,
  hex: /[0-9a-fA-F]/,
  email: /[a-zA-Z0-9._@+-]/,
  alpha: /[a-zA-Z_]/,
  alphanum: /[a-zA-Z0-9_]/,
  money: /[\d.,$€£¥-]/,
};

const FULL_VALIDATORS: Readonly<Record<NKeyFilterPreset, RegExp>> = {
  pint: /^\d*$/,
  int: /^-?\d*$/,
  pnum: /^\d*\.?\d*$/,
  num: /^-?\d*\.?\d*$/,
  hex: /^[0-9a-fA-F]*$/,
  email: /^[a-zA-Z0-9._+-]*@?[a-zA-Z0-9.-]*$/,
  alpha: /^[a-zA-Z_]*$/,
  alphanum: /^[a-zA-Z0-9_]*$/,
  money: /^-?[$€£¥]?\d*(?:[.,]\d*)*$/,
};

const CONTROL_KEYS = new Set([
  'Backspace',
  'Tab',
  'Enter',
  'Escape',
  'Delete',
  'Home',
  'End',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Dead',
]);

/** Limits which characters can be typed or pasted into a field. */
@Directive({
  selector: 'input[nKeyFilter], textarea[nKeyFilter]',
  standalone: true,
  providers: [
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => NKeyFilterDirective),
      multi: true,
    },
  ],
})
export class NKeyFilterDirective implements Validator {
  private readonly el = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(
    ElementRef,
  );

  /**
   * Named character preset, or a regular expression that each character must
   * match. With `validateOnly`, the expression is for the whole text.
   */
  readonly nKeyFilter = input<NKeyFilterPreset | RegExp>('alphanum');
  /**
   * Allows all keystrokes and enforces the rule solely via Angular Validators.
   */
  readonly validateOnly = input(false, { transform: booleanAttribute });
  /** Emits rejected character or rejected pasted string. */
  readonly blockedKey = output<string>();

  private readonly pattern = computed(() => {
    const filter = this.nKeyFilter();
    const regex =
      typeof filter === 'string'
        ? (N_KEY_FILTER_PRESETS[filter] ?? /./)
        : filter;
    // With the flags g and y, a regular expression remembers its last match.
    return new RegExp(regex.source, regex.flags.replace(/[gy]/g, ''));
  });

  validate(control: AbstractControl): ValidationErrors | null {
    const raw = control.value;
    if (raw === null || raw === undefined || raw === '') {
      return null;
    }
    const text = String(raw);
    const filter = this.nKeyFilter();
    if (typeof filter === 'string') {
      const fullRegex = FULL_VALIDATORS[filter];
      return fullRegex && !fullRegex.test(text)
        ? { nKeyFilter: { preset: filter, value: text } }
        : null;
    }
    const isValid = this.validateOnly()
      ? this.pattern().test(text)
      : this.keepAllowed(text) === text;
    return !isValid
      ? { nKeyFilter: { pattern: filter.source, value: text } }
      : null;
  }

  @HostListener('keydown', ['$event'])
  onKeydown(rawEvent: Event): void {
    const event = rawEvent as KeyboardEvent;
    if (this.validateOnly()) {
      return;
    }
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing ||
      CONTROL_KEYS.has(event.key) ||
      event.key.length > 1
    ) {
      return;
    }

    if (!this.keepAllowed(event.key)) {
      event.preventDefault();
      this.blockedKey.emit(event.key);
    }
  }

  /** On-screen keyboards do not say in `keydown` which key was pressed. */
  @HostListener('beforeinput', ['$event'])
  onBeforeInput(rawEvent: Event): void {
    const event = rawEvent as InputEvent;
    if (
      this.validateOnly() ||
      event.inputType !== 'insertText' ||
      !event.data ||
      event.isComposing
    ) {
      return;
    }
    if (this.keepAllowed(event.data) !== event.data) {
      event.preventDefault();
      this.blockedKey.emit(event.data);
    }
  }

  /** Text that is still being composed cannot be blocked, so it is cleaned after. */
  @HostListener('compositionend')
  onCompositionEnd(): void {
    const field = this.el.nativeElement;
    const allowed = this.keepAllowed(field.value);
    if (!this.validateOnly() && allowed !== field.value) {
      this.blockedKey.emit(field.value);
      field.value = allowed;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  @HostListener('paste', ['$event'])
  onPaste(rawEvent: Event): void {
    const event = rawEvent as ClipboardEvent;
    if (this.validateOnly()) {
      return;
    }
    const pasted = event.clipboardData?.getData('text') ?? '';
    if (!pasted) {
      return;
    }
    let filtered = this.keepAllowed(pasted);

    if (filtered !== pasted) {
      event.preventDefault();
      this.blockedKey.emit(pasted);
      const inputEl = this.el.nativeElement;
      const start = inputEl.selectionStart ?? inputEl.value.length;
      const end = inputEl.selectionEnd ?? inputEl.value.length;
      if (inputEl.maxLength >= 0) {
        const room = inputEl.maxLength - inputEl.value.length + end - start;
        filtered = filtered.slice(0, Math.max(0, room));
      }
      if (!filtered) {
        return;
      }
      const hasCaret = inputEl.selectionStart !== null;
      inputEl.value =
        inputEl.value.slice(0, start) + filtered + inputEl.value.slice(end);
      // Fields such as `type="email"` do not let a script move the caret.
      if (hasCaret) {
        const nextCaret = start + filtered.length;
        inputEl.setSelectionRange(nextCaret, nextCaret);
      }
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  private keepAllowed(text: string): string {
    const pattern = this.pattern();
    return Array.from(text)
      .filter((char) => pattern.test(char))
      .join('');
  }
}
