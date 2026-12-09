import { DOCUMENT } from '@angular/common';
import { inject, Renderer2, signal } from '@angular/core';
import {
  COMPOSITION_BUFFER_MODE,
  type ControlValueAccessor,
} from '@angular/forms';

export class NativeTextValueAccessor implements ControlValueAccessor {
  // Undefined lets standalone fields continue to display their value input.
  private readonly formValue = signal<string | undefined>(undefined);
  private readonly formDisabled = signal(false);
  private readonly renderer = inject(Renderer2);
  private readonly bufferComposition =
    inject(COMPOSITION_BUFFER_MODE, { optional: true }) ??
    !/android \d+/i.test(
      inject(DOCUMENT).defaultView?.navigator?.userAgent ?? '',
    );

  readonly value = this.formValue.asReadonly();
  readonly disabled = this.formDisabled.asReadonly();

  private composing = false;
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(
    private readonly element: () =>
      | HTMLInputElement
      | HTMLTextAreaElement
      | undefined,
  ) {}

  writeValue(value: unknown): void {
    const text = value == null ? '' : String(value);
    this.formValue.set(text);
    const element = this.element();
    if (element) {
      this.renderer.setProperty(element, 'value', text);
    }
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  handleInput(event: Event): string {
    const value = this.eventValue(event);
    if (!this.bufferComposition || !this.composing) {
      this.updateFormValue(value);
    }
    return value;
  }

  handleBlur(): void {
    this.onTouched();
  }

  clear(): void {
    if (this.formValue() !== undefined) {
      this.writeValue('');
      this.onChange('');
    }
  }

  handleCompositionStart(): void {
    this.composing = true;
  }

  handleCompositionEnd(event: CompositionEvent): void {
    this.composing = false;
    if (this.bufferComposition) {
      this.updateFormValue(this.eventValue(event));
    }
  }

  private eventValue(event: Event): string {
    return (
      (event.target as HTMLInputElement | HTMLTextAreaElement | null)?.value ??
      ''
    );
  }

  private updateFormValue(value: string): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(value);
      this.onChange(value);
    }
  }
}
