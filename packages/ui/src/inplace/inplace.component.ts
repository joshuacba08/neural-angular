import { InteractivityChecker } from '@angular/cdk/a11y';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';

/** Shows a value that turns into an editor when pressed. */
@Component({
  selector: 'n-inplace',
  host: { '(keydown.escape)': 'onEscape($event)' },
  standalone: true,
  imports: [NIcon],
  template: `
    <div class="n-inplace" [class.n-inplace--active]="active()">
      @if (!active()) {
        <button
          type="button"
          class="n-inplace__display"
          [disabled]="disabled()"
          (click)="open()"
        >
          <ng-content select="[nInplaceDisplay]" />
        </button>
      } @else {
        <div class="n-inplace__content">
          <div class="n-inplace__body">
            <ng-content select="[nInplaceContent]" />
          </div>
          @if (closable()) {
            <button
              type="button"
              class="n-inplace__close"
              [attr.aria-label]="t.closeEditor"
              (click)="close()"
            >
              <n-icon name="x" size="xs" />
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }

      .n-inplace__display {
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-2);
        padding: 8px 14px;
        border: 1px dashed var(--n-border-2);
        border-radius: var(--n-radius-md);
        background: var(--n-surface-1);
        color: var(--n-text-1);
        font: inherit;
        font-size: var(--n-font-size-13);
        cursor: pointer;
        transition:
          border-color var(--n-transition-fast),
          background-color var(--n-transition-fast);
        min-height: var(--n-touch-target, auto);
      }

      .n-inplace__display:focus-visible {
        border-color: var(--n-color-primary-bright);
        background: color-mix(in srgb, var(--n-color-primary) 8%, var(--n-surface-1));
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (hover: hover) {
        .n-inplace__display:hover:not(:disabled) {
          border-color: var(--n-color-primary-bright);
          background: color-mix(in srgb, var(--n-color-primary) 8%, var(--n-surface-1));
          outline: none;
        }
      }

      .n-inplace__display:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .n-inplace__content {
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-2);
        animation: n-scale-in 180ms var(--n-ease-decelerate) both;
      }

      .n-inplace__body {
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-2);
      }

      .n-inplace__close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-full);
        background: var(--n-surface-2);
        color: var(--n-text-2);
        cursor: pointer;
        transition:
          border-color var(--n-transition-fast),
          color var(--n-transition-fast);
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-inplace__close:focus-visible {
        border-color: var(--n-border-2);
        color: var(--n-text-1);
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (hover: hover) {
        .n-inplace__close:hover {
          border-color: var(--n-border-2);
          color: var(--n-text-1);
          outline: none;
        }
      }
    `,
  ],
})
export class NInplace {
  protected readonly t = injectNeuralMessages();
  /** Two-way signal controlling display vs editor view. */
  readonly active = model(false);
  /**
   * Shows a close button next to the active editor, which the Escape key also
   * closes.
   */
  readonly closable = input(false, { transform: booleanAttribute });
  /** Prevents activating the inline editor. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Emitted when the editor opens. */
  readonly opened = output<void>();
  /** Emitted when the editor closes. */
  readonly closed = output<void>();

  private readonly injector = inject(Injector);
  private readonly checker = inject(InteractivityChecker);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Opens the editor. */
  open(): void {
    if (this.disabled() || this.active()) {
      return;
    }
    this.active.set(true);
    this.opened.emit();
    this.focusNext();
  }

  /** Closes the editor. */
  close(): void {
    if (!this.active()) {
      return;
    }
    this.active.set(false);
    this.closed.emit();
    this.focusNext();
  }

  /** Closes the editor, unless a control inside it used the key. */
  protected onEscape(event: Event): void {
    if (this.active() && this.closable() && !event.defaultPrevented) {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    }
  }

  /** The control that was used disappears, so focus moves to what replaces it. */
  private focusNext(): void {
    const host = this.host.nativeElement;
    if (!host.contains(host.ownerDocument.activeElement)) {
      return;
    }
    afterNextRender(
      () => {
        Array.from(host.querySelectorAll<HTMLElement>('*'))
          .find(
            (element) =>
              this.checker.isFocusable(element) &&
              this.checker.isTabbable(element),
          )
          ?.focus();
      },
      { injector: this.injector },
    );
  }
}
