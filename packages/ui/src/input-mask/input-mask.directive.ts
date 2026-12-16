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
   * characters are literal.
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
  onInput(event: any): void {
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
        const nextCaret = Math.max(
          0,
          caretPos + masked.length - originalValue.length,
        );
        inputEl.setSelectionRange(nextCaret, nextCaret);
      }
    }
    this.onChange(masked);
  }

  private applyMask(value: string, mask: string): string {
    const raw = this.stripSeparators(value);
    let result = '';
    let rawIndex = 0;

    for (let i = 0; i < mask.length; i++) {
      if (rawIndex >= raw.length) {
        // Stop if we ran out of raw characters
        break;
      }

      const maskChar = mask[i];
      const rawChar = raw[rawIndex];

      if (maskChar === '9') {
        if (/[0-9]/.test(rawChar)) {
          result += rawChar;
          rawIndex++;
        } else {
          break;
        }
      } else if (maskChar === 'a') {
        if (/[a-zA-Z]/.test(rawChar)) {
          result += rawChar;
          rawIndex++;
        } else {
          break;
        }
      } else if (maskChar === '*') {
        if (/[a-zA-Z0-9]/.test(rawChar)) {
          result += rawChar;
          rawIndex++;
        } else {
          break;
        }
      } else {
        result += maskChar;
        // If user typed the separator itself, consume it from raw
        if (rawChar === maskChar) {
          rawIndex++;
        }
      }
    }

    return result;
  }

  private stripSeparators(value: string): string {
    let stripped = '';
    for (let i = 0; i < value.length; i++) {
      const char = value[i];
      if (/[a-zA-Z0-9]/.test(char)) {
        stripped += char;
      }
    }
    return stripped;
  }
}
