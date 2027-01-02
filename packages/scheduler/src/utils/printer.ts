import { afterNextRender, type Injector } from '@angular/core';

import type { NSchedulerStore } from '../store/scheduler.store.js';

/** How to print the scheduler. What you leave out is up to the browser. */
export interface NSchedulerPrintOptions {
  /** Size of the page. */
  size?: 'a3' | 'a4' | 'a5' | 'letter' | 'legal' | 'ledger';
  /** How the page goes. A week or a timeline fits better in `landscape`. */
  orientation?: 'portrait' | 'landscape';
  /** Space around the page, as in CSS, such as `12mm`. */
  margin?: string;
  /** Title over the calendar. It is also the name of the file, in a PDF. */
  title?: string;
}

const PATH = 'data-ns-print';
const THEME = 'data-n-theme';

/** Prints a scheduler without the rest of the page. */
export class NSchedulerPrinter {
  constructor(
    private readonly host: HTMLElement,
    private readonly store: NSchedulerStore,
    private readonly injector: Injector,
  ) {}

  print(options: NSchedulerPrintOptions): void {
    const document = this.host.ownerDocument;
    const window = document.defaultView;
    if (!window || this.store.printing()) return;
    const theme = this.host.getAttribute(THEME);
    const path: Element[] = [];
    for (
      let element: Element | null = this.host;
      element;
      element = element.parentElement
    ) {
      path.push(element);
    }
    this.store.setPrinting(true);
    this.host.setAttribute(THEME, 'light');
    path.forEach((element) => element.setAttribute(PATH, ''));
    const removePage = this.setPage(options);
    const removeTitle = this.setTitle(options.title);
    window.addEventListener(
      'afterprint',
      () => {
        path.forEach((element) => element.removeAttribute(PATH));
        if (theme === null) this.host.removeAttribute(THEME);
        else this.host.setAttribute(THEME, theme);
        removePage();
        removeTitle();
        this.store.setPrinting(false);
      },
      { once: true },
    );
    afterNextRender(
      { read: () => window.print() },
      { injector: this.injector },
    );
  }

  private setPage({
    size,
    orientation,
    margin,
  }: NSchedulerPrintOptions): () => void {
    const document = this.host.ownerDocument;
    const rules = [
      ...(size || orientation
        ? [`size: ${[size, orientation].filter(Boolean).join(' ')}`]
        : []),
      ...(margin ? [`margin: ${margin}`] : []),
    ];
    if (rules.length === 0) return () => undefined;
    // The policy of a page can forbid an element with styles, but not this.
    const sheet = new document.defaultView!.CSSStyleSheet();
    sheet.replaceSync(`@page { ${rules.join('; ')} }`);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    return () => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
        (other) => other !== sheet,
      );
    };
  }

  private setTitle(title: string | undefined): () => void {
    if (!title) return () => undefined;
    const document = this.host.ownerDocument;
    const element = document.createElement('h1');
    element.className = 'ns-print-title';
    element.textContent = title;
    this.host.prepend(element);
    const previous = document.title;
    document.title = title;
    return () => {
      element.remove();
      document.title = previous;
    };
  }
}
