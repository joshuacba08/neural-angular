import { booleanAttribute, Component, input } from '@angular/core';

import { NSpinner } from '../spinner/spinner.component.js';

/**
 * Covers its content with a mask and blocks interaction while work completes.
 */
@Component({
  selector: 'n-block-ui',
  standalone: true,
  imports: [NSpinner],
  template: `
    <div
      class="n-block-ui"
      [class.n-block-ui--blocked]="blocked()"
      [class.n-block-ui--fullscreen]="fullScreen()"
      [attr.aria-busy]="blocked() ? 'true' : null"
    >
      <div class="n-block-ui__content" [attr.inert]="blocked() ? '' : null">
        <ng-content />
      </div>

      @if (blocked()) {
        <div class="n-block-ui__mask" role="status" aria-live="polite">
          <div class="n-block-ui__indicator">
            <ng-content select="[nBlockUICustom]" />
            @if (showSpinner()) {
              <n-spinner size="md" variant="primary" />
            }
            @if (label()) {
              <span class="n-block-ui__label">{{ label() }}</span>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-block-ui {
        position: relative;
        border-radius: var(--n-radius-lg);
      }

      .n-block-ui__mask {
        position: absolute;
        inset: 0;
        z-index: var(--n-z-overlay, 300);
        display: grid;
        place-items: center;
        border-radius: inherit;
        background: color-mix(in srgb, var(--n-bg-canvas) 68%, transparent);
        backdrop-filter: blur(5px);
        animation: n-backdrop-in 180ms var(--n-ease-decelerate) both;
      }

      .n-block-ui--fullscreen .n-block-ui__mask {
        position: fixed;
        z-index: var(--n-z-modal, 400);
        border-radius: 0;
      }

      .n-block-ui__indicator {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        gap: var(--n-space-3);
        padding: 16px 22px;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-xl);
        background: var(--n-overlay-panel-bg);
        box-shadow: var(--n-overlay-panel-shadow);
        animation: n-scale-in 200ms var(--n-ease-decelerate) both;
      }

      .n-block-ui__label {
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-medium);
      }
    `,
  ],
})
export class NBlockUI {
  /** Displays the translucent mask and marks projected content inert. */
  readonly blocked = input(false, { transform: booleanAttribute });
  /** Covers the entire viewport instead of the local wrapper. */
  readonly fullScreen = input(false, { transform: booleanAttribute });
  /** Shows the built-in NSpinner inside the mask. */
  readonly showSpinner = input(true, { transform: booleanAttribute });
  /** Optional status caption rendered beside the spinner. */
  readonly label = input<string | undefined>(undefined);
}
