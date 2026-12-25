import {
  Component,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { NIcon } from '../icon/icon.component.js';

/** One action of an `n-speed-dial`. */
@Component({
  selector: 'button[n-speed-dial-item], div[n-speed-dial-item]',
  standalone: true,
  imports: [NIcon],
  host: {
    'class': 'n-speed-dial-item',
    '[class.vis]': 'visible()',
    '[class.n-speed-dial-item--radial]': 'radial()',
    '[class.n-speed-dial-item--danger]': `tone() === 'danger'`,
    '[class.n-speed-dial-item--primary]': `tone() === 'primary'`,
    '[class.n-speed-dial-item--violet]': `tone() === 'violet'`,
    '[attr.title]': 'title()',
    '[attr.role]': 'nativeButton ? null : "button"',
    '[attr.tabindex]': 'nativeButton ? null : 0',
    '[style.--n-speed-dial-delay]': 'hovered() ? "0ms" : delay()',
    '[style.transform]': 'resolvedTransform()',
    '(mouseenter)': 'hovered.set(true)',
    '(mouseleave)': 'hovered.set(false)',
    '(click)': 'handleClick($event)',
    '(keydown.enter)': 'pressWithKey($event)',
    '(keydown.space)': 'pressWithKey($event)',
  },
  template: `
    <n-icon [name]="icon()" size="sm" />
  `,
  styles: [
    `
      :host {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: var(--n-surface-3, #141428);
        border: 1px solid var(--n-border-2, rgba(255, 255, 255, 0.08));
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: var(--n-elevation-2);
        color: var(--n-text-2);
        /* Only the entrance waits its turn, not the colors of the hover. */
        transition:
          background-color 200ms cubic-bezier(0.4, 0, 0.2, 1),
          border-color 200ms cubic-bezier(0.4, 0, 0.2, 1),
          color 200ms cubic-bezier(0.4, 0, 0.2, 1),
          visibility 200ms var(--n-speed-dial-delay, 0ms),
          opacity 200ms cubic-bezier(0.4, 0, 0.2, 1)
            var(--n-speed-dial-delay, 0ms),
          transform 250ms cubic-bezier(0.34, 1.56, 0.64, 1)
            var(--n-speed-dial-delay, 0ms);
        opacity: 0;
        /* Also keeps closed actions out of the tab order. */
        visibility: hidden;
        transform: translateY(10px) scale(0.8);
        pointer-events: none;
        box-sizing: border-box;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      :host.vis {
        opacity: 1;
        visibility: visible;
        transform: none;
        pointer-events: auto;
      }

      :host(:focus-visible) {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      :host(:disabled) {
        color: var(--n-text-4);
        cursor: not-allowed;
      }

      @media (prefers-reduced-motion: reduce) {
        :host {
          transition: none;
        }
      }

      @media (hover: hover) {
        :host.vis:not(.n-speed-dial-item--radial):hover {
          transform: scale(1.1);
        }
      }

      :host(.n-speed-dial-item--radial) {
        z-index: 1;
      }

      @media (hover: hover) {
        :host(.n-speed-dial-item--radial:hover) {
          z-index: 10;
        }
      }

      :host(.n-speed-dial-item--danger) {
        color: var(--n-color-danger, #ea4335);
      }

      :host(.n-speed-dial-item--primary) {
        color: var(--n-color-primary-light, #6ba3f7);
      }

      :host(.n-speed-dial-item--violet) {
        color: var(--n-color-secondary, #7b5cf6);
      }

      @media (hover: hover) {
        :host:hover {
          background: var(--n-surface-4, #1c1c38);
          border-color: var(--n-color-primary-bright, #4285F4);
          color: var(--n-text-1);
        }
      }
    `,
  ],
})
export class NSpeedDialItem {
  /** Icon name of the action. */
  readonly icon = input.required<string>();
  /** Name of the action. */
  readonly title = input<string>('');
  /** Color of the action. */
  readonly tone = input<'default' | 'danger' | 'primary' | 'violet'>('default');
  /** Emitted when the action is pressed. */
  readonly clickItem = output<Event>();

  /** Set by the speed dial, which closes after each action. */
  pressed?: () => void;
  protected readonly nativeButton =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName ===
    'BUTTON';

  readonly visible = signal(false);
  readonly radial = signal(false);
  readonly hovered = signal(false);
  readonly delay = signal('0ms');
  readonly transformStyle = signal<string | null>(null);

  resolvedTransform(): string | null {
    const base = this.transformStyle();
    if (base) {
      if (!this.hovered()) {
        return base;
      }
      return base.replace(/scale\([\d.]+\)/, 'scale(1.1)');
    }

    if (this.hovered() && this.visible()) {
      return 'scale(1.1)';
    }

    return null;
  }

  handleClick(event: Event): void {
    event.stopPropagation();
    this.clickItem.emit(event);
    this.pressed?.();
  }

  /** Browsers only turn keys into clicks on native buttons. */
  protected pressWithKey(event: Event): void {
    if (!this.nativeButton) {
      event.preventDefault();
      this.handleClick(event);
    }
  }
}
