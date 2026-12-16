import {
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  Renderer2,
} from '@angular/core';

export type NBindValue = Record<string, unknown> | null | undefined;

/**
 * Dynamically binds attributes, styles, and classes from a typed object onto
 * the host element via Angular `Renderer2` (100% SSR-safe).
 */
@Directive({
  selector: '[nBind]',
  standalone: true,
})
export class NBindDirective {
  /** Attributes by name, with `class` as a string and `style` as an object. */
  readonly attrs = input<NBindValue>(undefined, { alias: 'nBind' });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private appliedAttrs = new Set<string>();
  private appliedClasses = new Set<string>();
  private appliedStyles = new Set<string>();

  constructor() {
    effect(() => {
      const next = this.attrs();
      const host = this.el.nativeElement;

      // Clean previously bound attributes, classes, and styles
      for (const attr of this.appliedAttrs) {
        this.renderer.removeAttribute(host, attr);
      }
      for (const cls of this.appliedClasses) {
        this.renderer.removeClass(host, cls);
      }
      for (const prop of this.appliedStyles) {
        this.renderer.removeStyle(host, prop);
      }
      this.appliedAttrs.clear();
      this.appliedClasses.clear();
      this.appliedStyles.clear();

      if (!next) {
        return;
      }

      for (const [key, value] of Object.entries(next)) {
        if (value === null || value === undefined || value === false) {
          continue;
        }

        if (key === 'class' && typeof value === 'string') {
          for (const cls of value.split(/\s+/).filter(Boolean)) {
            this.renderer.addClass(host, cls);
            this.appliedClasses.add(cls);
          }
          continue;
        }

        if (key === 'style' && typeof value === 'object') {
          for (const [prop, styleVal] of Object.entries(value as Record<string, unknown>)) {
            if (styleVal !== null && styleVal !== undefined) {
              this.renderer.setStyle(host, prop, String(styleVal));
              this.appliedStyles.add(prop);
            }
          }
          continue;
        }

        this.renderer.setAttribute(host, key, value === true ? '' : String(value));
        this.appliedAttrs.add(key);
      }
    });
  }
}
