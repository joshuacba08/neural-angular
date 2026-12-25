import {
  booleanAttribute,
  Component,
  input,
  numberAttribute,
  output,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NAppBarAlign } from './app-bar.types.js';

/**
 * Top bar of a mobile screen, with its title, a back button and actions. It
 * stays on one row and leaves room for the status bar.
 */
@Component({
  selector: 'n-app-bar',
  standalone: true,
  imports: [NIcon],
  host: {
    '[class.n-app-bar-host--sticky]': 'sticky()',
    // The static attribute would show the title again as a native tooltip.
    '[attr.title]': 'null',
  },
  template: `
    <header class="n-app-bar" [class.n-app-bar--bordered]="bordered()">
      <div
        class="n-app-bar__row"
        [class.n-app-bar__row--center]="align() === 'center'"
      >
        <div class="n-app-bar__start">
          @if (showBack()) {
            <button
              type="button"
              class="n-app-bar__back"
              [attr.aria-label]="backLabel()"
              (click)="back.emit()"
            >
              <n-icon name="chevron-left" />
            </button>
          }
          <ng-content select="[nAppBarStart]" />
        </div>
        @if (title() || subtitle()) {
          <div class="n-app-bar__titles">
            @if (title()) {
              <div
                class="n-app-bar__title"
                role="heading"
                [attr.aria-level]="headingLevel()"
              >
                {{ title() }}
              </div>
            }
            @if (subtitle()) {
              <div class="n-app-bar__subtitle">{{ subtitle() }}</div>
            }
          </div>
        }
        <div class="n-app-bar__end">
          <ng-content select="[nAppBarEnd]" />
        </div>
      </div>
      <ng-content />
    </header>
  `,
  styles: [
    `
      :host {
        display: block;
        flex: none;
      }

      :host(.n-app-bar-host--sticky) {
        position: sticky;
        top: 0;
        z-index: var(--n-z-sticky);
      }

      .n-app-bar {
        box-sizing: border-box;
        padding: var(--n-safe-top) var(--n-safe-right) 0 var(--n-safe-left);
        background: var(--n-surface-1);
        color: var(--n-text-1);
      }

      .n-app-bar--bordered {
        border-bottom: 1px solid var(--n-border-1);
      }

      .n-app-bar__row {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
        box-sizing: border-box;
        min-height: var(--n-app-bar-height);
        padding: 0 var(--n-space-2);
      }

      /* Equal sides keep the title in the middle of the bar. */
      .n-app-bar__row--center {
        grid-template-columns: 1fr minmax(0, auto) 1fr;
      }

      .n-app-bar__start,
      .n-app-bar__end,
      :host ::ng-deep [nAppBarStart],
      :host ::ng-deep [nAppBarEnd] {
        display: flex;
        align-items: center;
        gap: var(--n-space-1);
      }

      .n-app-bar__start {
        grid-column: 1;
      }

      .n-app-bar__end {
        grid-column: 3;
        justify-content: flex-end;
      }

      .n-app-bar__titles {
        grid-column: 2;
        min-width: 0;
        padding: 0 var(--n-space-2);
      }

      .n-app-bar__row--center .n-app-bar__titles {
        text-align: center;
      }

      .n-app-bar__title,
      .n-app-bar__subtitle {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-app-bar__subtitle {
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        line-height: 1.35;
      }

      .n-app-bar__title {
        font-family: var(--n-font-display);
        font-size: var(--n-font-size-18);
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.4;
      }

      .n-app-bar__back {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
        padding: 0;
        border: 0;
        border-radius: var(--n-radius-full);
        background: transparent;
        color: var(--n-text-1);
        cursor: pointer;
        transition: background var(--n-transition-fast);
      }

      .n-app-bar__back:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: -2px;
      }

      @media (hover: hover) {
        .n-app-bar__back:hover {
          background: rgb(var(--n-ink) / 0.06);
        }
      }

      .n-app-bar__back:active {
        background: rgb(var(--n-ink) / 0.1);
      }
    `,
  ],
})
export class NAppBar {
  protected readonly t = injectNeuralMessages();
  /** Title of the screen. A long title is cut with an ellipsis. */
  readonly title = input<string | undefined>(undefined);
  /** Second line below the title, such as a status or a count. */
  readonly subtitle = input<string | undefined>(undefined);
  /** Heading level of the title for screen readers. */
  readonly headingLevel = input(1, { transform: numberAttribute });
  /** Whether the title follows the start area or sits in the middle. */
  readonly align = input<NAppBarAlign>('start');
  /** Shows a back button before the start area. */
  readonly showBack = input(false, { transform: booleanAttribute });
  /** Accessible name of the back button. */
  readonly backLabel = input(this.t.goBack);
  /** Draws a line below the bar. */
  readonly bordered = input(true, { transform: booleanAttribute });
  /** Keeps the bar at the top of its scroll container. */
  readonly sticky = input(false, { transform: booleanAttribute });
  /** Emitted when the back button is pressed. */
  readonly back = output<void>();
}
