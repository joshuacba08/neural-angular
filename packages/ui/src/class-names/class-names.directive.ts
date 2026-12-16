import {
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  Renderer2,
} from '@angular/core';

export type NClassNameInput =
  | string
  | null
  | undefined
  | false
  | Record<string, boolean | null | undefined>
  | NClassNameInput[];

function flattenClassNames(inputVal: NClassNameInput, out: Set<string>): void {
  if (!inputVal) {
    return;
  }

  if (typeof inputVal === 'string') {
    for (const token of inputVal.split(/\s+/).filter(Boolean)) {
      out.add(token);
    }
    return;
  }

  if (Array.isArray(inputVal)) {
    for (const item of inputVal) {
      flattenClassNames(item, out);
    }
    return;
  }

  if (typeof inputVal === 'object') {
    for (const [key, active] of Object.entries(inputVal)) {
      if (active) {
        for (const token of key.split(/\s+/).filter(Boolean)) {
          out.add(token);
        }
      }
    }
  }
}

/** Adds CSS classes from strings, arrays and condition maps. */
@Directive({
  selector: '[nClassNames]',
  standalone: true,
})
export class NClassNamesDirective {
  /** String, Record<string, boolean>, nested array, or nullish value. */
  readonly classes = input<NClassNameInput>(undefined, { alias: 'nClassNames' });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private previous = new Set<string>();

  constructor() {
    effect(() => {
      const next = new Set<string>();
      flattenClassNames(this.classes(), next);

      for (const oldCls of this.previous) {
        if (!next.has(oldCls)) {
          this.renderer.removeClass(this.el.nativeElement, oldCls);
        }
      }

      for (const newCls of next) {
        if (!this.previous.has(newCls)) {
          this.renderer.addClass(this.el.nativeElement, newCls);
        }
      }

      this.previous = next;
    });
  }
}
