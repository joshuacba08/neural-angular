import {
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  Renderer2,
  RendererStyleFlags2,
} from '@angular/core';

import {
  flattenClassNames,
  injectStaticClasses,
  type NClassNameInput,
} from '../class-names/class-names.directive.js';

type NBindListener = (event: Event) => boolean | void;

export type NBindValue = Record<string, unknown> | null | undefined;

const URL_ATTRIBUTES = new Set([
  'action',
  'background',
  'cite',
  'data',
  'formaction',
  'href',
  'poster',
  'src',
  'xlink:href',
]);

/** Whether a URL runs code. Browsers skip spaces and control characters. */
function runsCode(url: string): boolean {
  return /^(javascript|vbscript):/i.test(url.replace(/[\u0000-\u0020]/g, ''));
}

/** Text of an attribute, or `null` to leave it out. */
function attributeText(name: string, value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  // ARIA states need the word: an empty `aria-hidden` hides nothing.
  if (typeof value === 'boolean' && !name.startsWith('aria-')) {
    return value ? '' : null;
  }
  const text = String(value);
  return URL_ATTRIBUTES.has(name) && runsCode(text) ? null : text;
}

function stylesOf(value: unknown): Map<string, string> {
  const styles = new Map<string, string>();
  if (value && typeof value === 'object') {
    for (const [name, style] of Object.entries(value)) {
      if (style !== null && style !== undefined && style !== false) {
        const property = name.startsWith('--')
          ? name
          : name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
        styles.set(property, String(style));
      }
    }
  }
  return styles;
}

/**
 * Adds attributes, classes, styles and event listeners from an object. Only
 * what changes is written again, and what the template of the element already
 * has comes back when the object no longer sets it.
 */
@Directive({
  selector: '[nBind]',
  standalone: true,
})
export class NBindDirective implements OnDestroy {
  /**
   * Attributes by name. `class` accepts the same values as `nClassNames`,
   * `style` is an object, and a function under a name such as `onClick`
   * listens to that event. Code in text, such as `onclick="…"`, `srcdoc` or a
   * `javascript:` URL, is ignored.
   */
  readonly attrs = input<NBindValue>(undefined, { alias: 'nBind' });

  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly staticClasses = injectStaticClasses();
  private readonly attributes = new Map<
    string,
    { text: string; original: string | null }
  >();
  private readonly styles = new Map<
    string,
    { text: string; original: string }
  >();
  private readonly listeners = new Map<
    string,
    { handler: NBindListener; stop: () => void }
  >();
  private classes = new Set<string>();

  constructor() {
    effect(() => {
      const attributes = new Map<string, string>();
      const handlers = new Map<string, NBindListener>();
      const classes = new Set<string>();
      let styles = new Map<string, string>();

      for (const [key, value] of Object.entries(this.attrs() ?? {})) {
        const name = key.toLowerCase();
        if (name === 'class') {
          flattenClassNames(value as NClassNameInput, classes);
        } else if (name === 'style' && typeof value !== 'string') {
          styles = stylesOf(value);
        } else if (name.startsWith('on')) {
          if (typeof value === 'function') {
            handlers.set(name.slice(2), value as NBindListener);
          }
        } else if (name !== 'srcdoc') {
          const text = attributeText(name, value);
          if (text !== null) {
            attributes.set(key, text);
          }
        }
      }

      this.updateAttributes(attributes);
      this.updateClasses(classes);
      this.updateStyles(styles);
      this.updateListeners(handlers);
    });
  }

  ngOnDestroy(): void {
    this.updateListeners(new Map());
  }

  private updateAttributes(next: ReadonlyMap<string, string>): void {
    for (const [name, { original }] of this.attributes) {
      if (!next.has(name)) {
        if (original === null) {
          this.renderer.removeAttribute(this.host, name);
        } else {
          this.renderer.setAttribute(this.host, name, original);
        }
        this.attributes.delete(name);
      }
    }
    for (const [name, text] of next) {
      const current = this.attributes.get(name);
      if (current?.text !== text) {
        this.attributes.set(name, {
          text,
          original: current
            ? current.original
            : this.originalAttribute(name, text),
        });
        this.renderer.setAttribute(this.host, name, text);
      }
    }
  }

  /** After server rendering, the element already has the bound value. */
  private originalAttribute(name: string, text: string): string | null {
    const value = this.host.getAttribute(name);
    return value === text ? null : value;
  }

  private updateClasses(next: Set<string>): void {
    for (const name of this.classes) {
      if (!next.has(name) && !this.staticClasses.has(name)) {
        this.renderer.removeClass(this.host, name);
      }
    }
    for (const name of next) {
      if (!this.classes.has(name)) {
        this.renderer.addClass(this.host, name);
      }
    }
    this.classes = next;
  }

  private updateStyles(next: ReadonlyMap<string, string>): void {
    for (const [name, { original }] of this.styles) {
      if (!next.has(name)) {
        if (original) {
          this.writeStyle(name, original);
        } else {
          this.renderer.removeStyle(
            this.host,
            name,
            RendererStyleFlags2.DashCase,
          );
        }
        this.styles.delete(name);
      }
    }
    for (const [name, text] of next) {
      const current = this.styles.get(name);
      if (current?.text !== text) {
        const value = this.host.style.getPropertyValue(name);
        this.styles.set(name, {
          text,
          original: current ? current.original : value === text ? '' : value,
        });
        this.writeStyle(name, text);
      }
    }
  }

  private writeStyle(name: string, text: string): void {
    const value = text.replace(/\s*!important\s*$/i, '');
    this.renderer.setStyle(
      this.host,
      name,
      value,
      value === text
        ? RendererStyleFlags2.DashCase
        : RendererStyleFlags2.DashCase | RendererStyleFlags2.Important,
    );
  }

  private updateListeners(next: ReadonlyMap<string, NBindListener>): void {
    for (const [name, { handler, stop }] of this.listeners) {
      if (next.get(name) !== handler) {
        stop();
        this.listeners.delete(name);
      }
    }
    for (const [name, handler] of next) {
      if (!this.listeners.has(name)) {
        this.listeners.set(name, {
          handler,
          stop: this.renderer.listen(this.host, name, handler),
        });
      }
    }
  }
}
