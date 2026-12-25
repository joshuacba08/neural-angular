import {
  Directive,
  ElementRef,
  forwardRef,
  HostListener,
  inject,
  input,
  Renderer2,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

const MASK_PATTERNS: Readonly<Record<string, RegExp | undefined>> = {
  '9': /[0-9]/,
  a: /[a-zA-Z]/,
  '*': /[a-zA-Z0-9]/,
};

/** Formats the text of an input as the user types. Works with Angular forms. */
@Directive({
  selector: 'input[nInputMask]',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NInputMaskDirective),
      multi: true,
    },
  ],
})
export class NInputMaskDirective implements ControlValueAccessor {
  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  /**
   * Pattern of the text: `9` is a digit, `a` a letter and `*` either. Other
   * characters are literal. Typed characters that do not fit are left out.
   */
  readonly nInputMask = input.required<string>();

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: unknown): void {
    const text = value == null ? '' : String(value);
    const mask = this.nInputMask();
    this.renderer.setProperty(
      this.el.nativeElement,
      'value',
      mask ? this.applyMask(text, mask) : text,
    );
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.renderer.setProperty(this.el.nativeElement, 'disabled', disabled);
  }

  @HostListener('blur')
  protected handleBlur(): void {
    this.onTouched();
  }

  @HostListener('input', ['$event'])
  onInput(event?: Event): void {
    const inputEl = this.el.nativeElement;
    const originalValue = inputEl.value;
    const maskStr = this.nInputMask();

    const masked = maskStr
      ? this.applyMask(originalValue, maskStr)
      : originalValue;
    if (masked !== originalValue) {
      const caretPos = inputEl.selectionStart;
      this.renderer.setProperty(inputEl, 'value', masked);
      if (caretPos !== null) {
        // The text before the caret has the same mask as the whole text.
        let nextCaret = this.applyMask(
          originalValue.slice(0, caretPos),
          maskStr,
        ).length;
        if ((event as InputEvent)?.inputType === 'deleteContentForward') {
          // Goes past a literal, which Delete cannot remove.
          while (
            nextCaret < masked.length &&
            !/[a-zA-Z0-9]/.test(masked[nextCaret])
          ) {
            nextCaret++;
          }
        }
        inputEl.setSelectionRange(nextCaret, nextCaret);
      }
    }
    this.onChange(masked);
  }

  private applyMask(value: string, mask: string): string {
    const raw = value.replace(/[^a-zA-Z0-9]/g, '');
    let result = '';
    // Literals wait for the character after them, so that they can be deleted.
    let literals = '';
    let rawIndex = 0;

    for (const maskChar of mask) {
      const pattern = MASK_PATTERNS[maskChar];
      if (pattern) {
        while (rawIndex < raw.length && !pattern.test(raw[rawIndex])) {
          rawIndex++;
        }
      }
      if (rawIndex >= raw.length) {
        break;
      }
      literals += pattern ? raw[rawIndex] : maskChar;
      // A literal can be a letter or a digit, such as the prefix of a country.
      if (pattern || raw[rawIndex] === maskChar) {
        result += literals;
        literals = '';
        rawIndex++;
      }
    }

    return result;
  }
}
