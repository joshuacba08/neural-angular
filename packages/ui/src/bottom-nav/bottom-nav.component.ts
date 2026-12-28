import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  input,
  numberAttribute,
  output,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';

/**
 * Bar at the bottom of a mobile app to move between its three to five main
 * screens. It leaves room for the system navigation bar.
 */
@Component({
  selector: 'n-bottom-nav',
  standalone: true,
  template: `
    <nav
      class="n-bottom-nav"
      [class.n-bottom-nav--fixed]="fixed()"
      [class.n-bottom-nav--bordered]="bordered()"
      [attr.aria-label]="ariaLabel()"
    >
      <ng-content />
    </nav>
  `,
  styles: [
    `
      /* The host keeps the space of the bar when the bar itself is fixed. */
      :host {
        display: block;
        flex: none;
      }

      :host,
      .n-bottom-nav {
        box-sizing: border-box;
        height: calc(var(--n-bottom-nav-height) + var(--n-safe-bottom));
      }

      .n-bottom-nav {
        display: flex;
        justify-content: center;
        padding: 0 var(--n-safe-right) var(--n-safe-bottom) var(--n-safe-left);
        background: var(--n-surface-1);
      }

      .n-bottom-nav--bordered {
        border-top: 1px solid var(--n-border-1);
      }

      .n-bottom-nav--fixed {
        position: fixed;
        right: 0;
        bottom: 0;
        left: 0;
        z-index: var(--n-z-sticky);
      }
    `,
  ],
})
export class NBottomNav {
  protected readonly t = injectNeuralMessages();
  /** Keeps the bar at the bottom of the screen while the page scrolls. */
  readonly fixed = input(false, { transform: booleanAttribute });
  /** Draws a line above the bar. */
  readonly bordered = input(true, { transform: booleanAttribute });
  /** Accessible name of the navigation. */
  readonly ariaLabel = input(this.t.mainNavigation);
}

/** Link or button of an `n-bottom-nav`. */
@Component({
  selector: 'n-bottom-nav-item',
  standalone: true,
  imports: [NgTemplateOutlet, NIcon],
  template: `
    @if (href() && !disabled()) {
      <a
        class="n-bottom-nav-item"
        [class.n-bottom-nav-item--active]="active()"
        [href]="href()"
        [attr.aria-current]="active() ? 'page' : null"
        (click)="itemClick.emit($event)"
      >
        <ng-container [ngTemplateOutlet]="itemContent" />
      </a>
    } @else {
      <button
        type="button"
        class="n-bottom-nav-item"
        [class.n-bottom-nav-item--active]="active()"
        [disabled]="disabled()"
        [attr.aria-current]="active() ? 'page' : null"
        (click)="itemClick.emit($event)"
      >
        <ng-container [ngTemplateOutlet]="itemContent" />
      </button>
    }

    <ng-template #itemContent>
      <span class="n-bottom-nav-item__icon"><n-icon [name]="icon()" /></span>
      <span class="n-bottom-nav-item__label">{{ label() }}</span>
      @if (badge()) {
        <span
          class="n-bottom-nav-item__badge"
          [class.n-bottom-nav-item__badge--dot]="badge() === true"
          [attr.role]="badgeLabel() ? 'img' : null"
          [attr.aria-label]="badgeLabel() || null"
          ><bdi dir="ltr">{{ badgeText() }}</bdi></span
        >
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
        flex: 1 1 0;
        min-width: 0;
        max-width: 168px;
      }

      .n-bottom-nav-item {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        padding: 0 var(--n-space-1);
        border: 0;
        background: transparent;
        color: var(--n-text-2);
        font-family: inherit;
        font-size: var(--n-font-size-12);
        font-weight: var(--n-font-weight-medium);
        line-height: 1.3;
        text-decoration: none;
        cursor: pointer;
        transition: color var(--n-transition-fast);
        -webkit-tap-highlight-color: transparent;
      }

      .n-bottom-nav-item__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 52px;
        height: 28px;
        border-radius: var(--n-radius-full);
        transition: background var(--n-transition-fast);
      }

      .n-bottom-nav-item__label {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-bottom-nav-item__badge {
        position: absolute;
        top: 3px;
        inset-inline-start: calc(50% + 4px);
        box-sizing: border-box;
        min-width: 16px;
        max-width: calc(50% - 4px);
        height: 16px;
        overflow: hidden;
        padding: 0 4px;
        border-radius: var(--n-radius-full);
        background: color-mix(in srgb, var(--n-color-danger) 78%, #000);
        color: #fff;
        font-size: var(--n-font-size-10);
        font-weight: var(--n-font-weight-semibold);
        line-height: 16px;
        text-align: center;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-bottom-nav-item__badge--dot {
        top: 5px;
        min-width: 8px;
        width: 8px;
        height: 8px;
        padding: 0;
      }

      @media (hover: hover) {
        .n-bottom-nav-item:hover:not(:disabled) {
          color: var(--n-text-1);
        }
      }

      .n-bottom-nav-item.n-bottom-nav-item--active {
        color: var(--n-color-primary-bright);
      }

      .n-bottom-nav-item--active .n-bottom-nav-item__icon {
        background: var(--n-color-primary-alpha-10);
      }

      .n-bottom-nav-item:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: -4px;
      }

      .n-bottom-nav-item:disabled {
        cursor: not-allowed;
        opacity: 0.52;
      }

      @media (forced-colors: active) {
        .n-bottom-nav-item__badge {
          outline: 1px solid CanvasText;
        }

        .n-bottom-nav-item--active .n-bottom-nav-item__badge {
          background: HighlightText !important;
          color: Highlight !important;
        }

        .n-bottom-nav-item__badge--dot {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NBottomNavItem {
  /** Icon name shown above the label. */
  readonly icon = input.required<string>();
  /** Text of the item. */
  readonly label = input.required<string>();
  /**
   * Short text over the icon, such as a count. `true` shows a dot. Hidden when
   * empty, `false` or 0.
   */
  readonly badge = input<string | number | boolean | undefined>(undefined);
  /** Largest number to show: with `99`, higher ones read "99+". */
  readonly badgeMax = input(0, { transform: numberAttribute });
  /**
   * Text that screen readers say for the badge, such as "3 unread messages".
   * A dot says nothing without it.
   */
  readonly badgeLabel = input('');
  /** Marks the item as the current page. */
  readonly active = input(false, { transform: booleanAttribute });
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** URL of the item. Without it the item is a button. */
  readonly href = input<string | undefined>(undefined);
  /**
   * Emitted when the item is pressed. With `href`, call `preventDefault()` on
   * the event to navigate with the Angular router instead.
   */
  readonly itemClick = output<MouseEvent>();

  protected readonly badgeText = computed(() => {
    const badge = this.badge();
    const max = this.badgeMax();
    if (badge === true) {
      return '';
    }
    return max > 0 && Number(badge) > max ? `${max}+` : badge;
  });
}
