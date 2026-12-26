import { Directive, ElementRef, forwardRef, inject } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { NEditor } from '@neuralangular/angular-editor';

/**
 * Connects `<n-editor>` with `formControl`, `formControlName` and `ngModel`. The
 * value of the control is the Markdown of the document.
 */
@Directive({
  selector: 'n-editor[formControl], n-editor[formControlName], n-editor[ngModel]',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NEditorFormsDirective),
      multi: true,
    },
  ],
  host: { '(focusout)': 'onFocusOut($event)' },
})
export class NEditorFormsDirective implements ControlValueAccessor {
  private readonly editor = inject(NEditor);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private writing = false;
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    this.editor.markdown.subscribe((value) => {
      if (!this.writing) this.onChange(value);
    });
  }

  /** @internal */
  writeValue(value: string | null | undefined): void {
    this.writing = true;
    this.editor.markdown.set(value ?? '');
    this.writing = false;
  }

  /** @internal */
  registerOnChange(onChange: (value: string) => void): void {
    this.onChange = onChange;
  }

  /** @internal */
  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  /** @internal */
  setDisabledState(disabled: boolean): void {
    this.editor.disabledByForm.set(disabled);
  }

  /** The control is touched when the focus leaves the whole editor. */
  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.contains(event.relatedTarget as Node | null)) this.onTouched();
  }
}
