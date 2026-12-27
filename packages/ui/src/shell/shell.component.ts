import {
  booleanAttribute,
  Component,
  ElementRef,
  inject,
  input,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import type { NShellSidebarMode, NShellVariant } from './shell.types.js';

/** App layout with room for a sidebar, a header and the main content. */
@Component({
  selector: 'n-shell',
  standalone: true,
  template: `
    <div
      class="n-shell"
      [class.n-shell--compact]="variant() === 'compact'"
      [class.n-shell--fixed]="sidebarMode() === 'fixed'"
      [class.n-shell--inline]="sidebarMode() === 'inline'"
      [class.n-shell--none]="sidebarMode() === 'none'"
      [style.--n-shell-content-max-width]="contentMaxWidth()"
    >
      @if (skipLink()) {
        <button type="button" class="n-shell__skip" (click)="focusContent()">
          {{ t.skipToContent }}
        </button>
      }
      <ng-content />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }

      .n-shell {
        position: relative;
        display: grid;
        grid-template-columns: minmax(220px, var(--n-sidebar-width-md)) minmax(0, 1fr);
        min-height: 680px;
        overflow: hidden;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-2xl);
        background: var(--n-shell-bg);
        color: var(--n-text-1);
        box-shadow: var(--n-elevation-3);
      }

      .n-shell__skip {
        position: absolute;
        z-index: var(--n-z-overlay, 300);
        top: var(--n-space-3);
        inset-inline-start: var(--n-space-3);
        padding: 10px 16px;
        border: 1px solid var(--n-color-primary-bright);
        border-radius: var(--n-radius-md);
        background: var(--n-surface-3);
        color: var(--n-text-1);
        font: inherit;
        font-size: var(--n-font-size-13);
        cursor: pointer;
      }

      /* It only shows for people who move with the keyboard. */
      .n-shell__skip:not(:focus) {
        width: 1px;
        height: 1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
      }

      .n-shell--compact {
        grid-template-columns: minmax(180px, var(--n-sidebar-width-sm)) minmax(0, 1fr);
      }

      .n-shell--inline,
      .n-shell--none {
        grid-template-columns: minmax(0, 1fr);
      }

      :host ::ng-deep [nShellContent],
      :host ::ng-deep [shell-content] {
        display: grid;
        align-content: start;
        gap: var(--n-space-5);
        box-sizing: border-box;
        min-width: 0;
        width: 100%;
        max-width: var(--n-shell-content-max-width, none);
        padding: var(--n-space-5);
      }

      @media (max-width: 860px) {
        .n-shell {
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: auto;
          grid-auto-rows: auto;
          align-content: start;
        }
      }
    `,
  ],
})
export class NShell {
  protected readonly t = injectNeuralMessages();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Adds a button, visible with the keyboard, that jumps over the sidebar to
   * the element with `nShellContent`.
   */
  readonly skipLink = input(false, { transform: booleanAttribute });
  /** Spacing of the layout. */
  readonly variant = input<NShellVariant>('default');
  /** Whether the sidebar stays fixed, flows with the page or is left out. */
  readonly sidebarMode = input<NShellSidebarMode>('fixed');
  /** CSS maximum width of the main content. */
  readonly contentMaxWidth = input('none');

  protected focusContent(): void {
    const content = this.host.nativeElement.querySelector<HTMLElement>(
      '[nShellContent], [shell-content]',
    );
    if (content) {
      content.tabIndex = -1;
      content.style.outline = 'none';
      content.focus();
    }
  }
}
