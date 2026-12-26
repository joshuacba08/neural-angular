import { afterEveryRender, Directive, ElementRef, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Keyboard of a toolbar: Tab enters it once, the arrow keys move through its
 * buttons, and Escape returns to the document.
 */
@Directive({
  selector: '[nEdToolbarKeys]',
  host: {
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocus($event)',
  },
})
export class NEditorToolbarKeys {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly root = inject(NEditorRoot);

  constructor() {
    afterEveryRender(() => this.setTabStop());
  }

  private buttons(): HTMLButtonElement[] {
    return Array.from(this.host.querySelectorAll('button'));
  }

  private setTabStop(target?: HTMLButtonElement): void {
    const buttons = this.buttons();
    const stop =
      target ?? buttons.find((button) => button.getAttribute('tabindex') === '0') ?? buttons[0];
    for (const button of buttons) {
      const value = button === stop ? '0' : '-1';
      if (button.getAttribute('tabindex') !== value) button.setAttribute('tabindex', value);
    }
  }

  protected onFocus(event: FocusEvent): void {
    const button = (event.target as Element).closest('button');
    if (button) this.setTabStop(button);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.root.editor()?.commands.focus();
      return;
    }
    const buttons = this.buttons();
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index === -1) return;
    const last = buttons.length - 1;
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons[next]?.focus();
  }
}
