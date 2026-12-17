import {
  booleanAttribute,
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

  /** Named character preset or custom regular expression. */
  readonly nKeyFilter = input<NKeyFilterPreset | RegExp>('alphanum');
  /**
   * Allows all keystrokes and enforces the rule solely via Angular Validators.
   */
  readonly validateOnly = input(false, { transform: booleanAttribute });
  /** Emits rejected character or rejected pasted string. */
  readonly blockedKey = output<string>();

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
    return !filter.test(text)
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

    const charRegex = this.resolveCharRegex();
    if (!charRegex.test(event.key)) {
      event.preventDefault();
      this.blockedKey.emit(event.key);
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
    const charRegex = this.resolveCharRegex();
    const filtered = Array.from(pasted)
      .filter((ch) => charRegex.test(ch))
      .join('');

    if (filtered !== pasted) {
      event.preventDefault();
      this.blockedKey.emit(pasted);
      const inputEl = this.el.nativeElement;
      const start = inputEl.selectionStart ?? inputEl.value.length;
      const end = inputEl.selectionEnd ?? inputEl.value.length;
      const nextValue =
        inputEl.value.slice(0, start) + filtered + inputEl.value.slice(end);
      inputEl.value = nextValue;
      const nextCaret = start + filtered.length;
      inputEl.setSelectionRange?.(nextCaret, nextCaret);
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  private resolveCharRegex(): RegExp {
    const filter = this.nKeyFilter();
    if (typeof filter === 'string') {
      return N_KEY_FILTER_PRESETS[filter] ?? /./;
    }
    return filter;
  }
}
