import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  Component,
  inject,
  Injector,
  input,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NBadge } from '../badge/badge.component.js';
import { NIcon } from '../icon/icon.component.js';
import { MenuFlyout } from '../menu/menu-flyout.directive.js';
import {
  canHover,
  isMouseClick,
  menuCurrent,
  menuScrolls,
} from '../menu/menu-item.js';
import { handleMenuKeydown } from '../menu/menu-keyboard.js';
import { MenuPopup } from '../menu/menu-popup.js';
import type { NMenuItem } from '../menu/menu.types.js';

/**
 * Menu that opens at the pointer on right click.
 */
@Component({
  selector: 'n-context-menu',
  standalone: true,
  imports: [MenuFlyout, NgTemplateOutlet, NBadge, NIcon],
  template: `
    <ng-template #contextPortal>
      <div
        class="n-context-menu"
        [class.n-context-menu--scroll]="scrolls(model())"
      >
        <ul
          class="n-context-menu__list"
          role="menu"
          [attr.aria-label]="ariaLabel()"
          (keydown)="onKeydown($event)"
        >
          @for (item of model(); track $index; let idx = $index) {
            @if (item.separator) {
              <li class="n-context-menu__sep" role="separator"></li>
            } @else {
              <li
                class="n-context-menu__entry"
                role="none"
                [class.n-context-menu__entry--open]="activeSubmenu() === idx"
                (pointerenter)="onHover($event, item.items?.length ? idx : null)"
                (pointerleave)="onHover($event, null)"
              >
                <ng-container
                  [ngTemplateOutlet]="itemTpl"
                  [ngTemplateOutletContext]="{ $implicit: item, idx }"
                />

                @if (item.items?.length && activeSubmenu() === idx) {
                  <ul
                    class="n-context-menu__submenu"
                    nMenuFlyout="beside"
                    role="menu"
                    [attr.aria-label]="item.label || null"
                  >
                    @for (sub of item.items; track $index) {
                      @if (sub.separator) {
                        <li class="n-context-menu__sep" role="separator"></li>
                      } @else {
                        <li role="none">
                          <ng-container
                            [ngTemplateOutlet]="itemTpl"
                            [ngTemplateOutletContext]="{
                              $implicit: sub,
                              idx: -1,
                            }"
                          />
                        </li>
                      }
                    }
                  </ul>
                }
              </li>
            }
          }
        </ul>
      </div>
    </ng-template>

    <ng-template #itemTpl let-item let-idx="idx">
      @let parent = idx >= 0 && !!item.items?.length;
      @if (item.url && !item.disabled && !parent) {
        <a
          class="n-context-menu__item"
          [class.n-context-menu__item--active]="item.active"
          [class.n-context-menu__item--danger]="item.danger"
          [href]="item.url"
          [attr.aria-current]="current(item)"
          [attr.target]="item.target || null"
          role="menuitem"
          tabindex="-1"
          (click)="activate($event, item, idx)"
        >
          <ng-container
            [ngTemplateOutlet]="contentTpl"
            [ngTemplateOutletContext]="{ $implicit: item }"
          />
        </a>
      } @else {
        <button
          type="button"
          class="n-context-menu__item"
          [class.n-context-menu__item--active]="item.active"
          [class.n-context-menu__item--danger]="item.danger"
          [disabled]="item.disabled"
          [attr.aria-current]="current(item)"
          role="menuitem"
          tabindex="-1"
          [attr.aria-haspopup]="parent ? 'menu' : null"
          [attr.aria-expanded]="parent ? activeSubmenu() === idx : null"
          (click)="activate($event, item, idx)"
        >
          <ng-container
            [ngTemplateOutlet]="contentTpl"
            [ngTemplateOutletContext]="{ $implicit: item }"
          />
          @if (parent) {
            <n-icon name="chevron-right" size="xs" />
          }
        </button>
      }
    </ng-template>

    <ng-template #contentTpl let-item>
      @if (item.icon) {
        <n-icon [name]="item.icon" size="xs" />
      }
      <span class="n-context-menu__label">{{ item.label }}</span>
      @if (item.badge) {
        <n-badge variant="primary" size="sm">{{ item.badge }}</n-badge>
      }
      @if (item.shortcut) {
        <kbd class="n-context-menu__shortcut"><bdi dir="ltr">{{ item.shortcut }}</bdi></kbd>
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .n-context-menu {
        min-width: 210px;
        padding: 5px;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-lg);
        background: var(--n-overlay-panel-bg);
        color: var(--n-text-1);
        box-shadow: var(--n-overlay-panel-shadow);
        backdrop-filter: blur(16px);
        animation: n-pop-in 160ms var(--n-ease-decelerate) both;
      }

      .n-context-menu__list,
      .n-context-menu__submenu {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 2px;
      }

      .n-context-menu__entry {
        position: relative;
      }

      /* Keeps the submenu open while the pointer crosses the gap beside it. */
      .n-context-menu__entry--open::before {
        position: absolute;
        inset: 0 -8px;
        z-index: -1;
        content: '';
      }

      .n-context-menu--scroll,
      .n-context-menu__submenu {
        max-height: calc(100vh - 48px);
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      .n-context-menu__submenu {
        position: absolute;
        top: -5px;
        inset-inline-start: calc(100% + 6px);
        min-width: 190px;
        padding: 5px;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-lg);
        background: var(--n-overlay-panel-bg);
        box-shadow: var(--n-overlay-panel-shadow);
        animation: n-pop-in 140ms var(--n-ease-decelerate) both;
      }

      .n-context-menu__sep {
        height: 1px;
        margin: 4px 6px;
        background: var(--n-border-1);
      }

      .n-context-menu__item {
        display: flex;
        align-items: center;
        gap: 9px;
        width: 100%;
        padding: 7px 10px;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-2);
        font: inherit;
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-medium);
        text-align: start;
        cursor: pointer;
        transition:
          background-color var(--n-transition-fast),
          color var(--n-transition-fast);
        min-height: var(--n-touch-target, auto);
        box-sizing: border-box;
        text-decoration: none;
      }

      .n-context-menu__item--active,
      .n-context-menu__item:focus-visible {
        background: rgb(var(--n-ink) / 0.06);
        color: var(--n-text-1);
      }

      .n-context-menu__item:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: -2px;
      }

      @media (hover: hover) {
        .n-context-menu__item:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.06);
          color: var(--n-text-1);
        }
      }

      .n-context-menu__item--danger {
        color: var(--n-color-danger);
      }

      @media (hover: hover) {
        .n-context-menu__item--danger:hover:not(:disabled) {
          background: var(--n-color-danger-alpha-10);
        }
      }

      .n-context-menu__item:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .n-context-menu__label {
        flex: 1;
        white-space: nowrap;
      }

      .n-context-menu__shortcut {
        padding: 1px 5px;
        border: 1px solid var(--n-border-1);
        border-radius: 4px;
        background: var(--n-surface-2);
        color: var(--n-text-3);
        font-family: var(--n-font-mono);
        font-size: 10px;
      }
    `,
  ],
})
export class NContextMenu implements OnDestroy {
  protected readonly t = injectNeuralMessages();
  protected readonly current = menuCurrent;
  protected readonly scrolls = menuScrolls;
  /**
   * Tree of items with label, icon, shortcut, danger, separator, and nested
   * items.
   */
  readonly model = input<readonly NMenuItem[]>([]);
  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.contextMenu);
  /** Extra CSS classes for the floating panel. */
  readonly panelClass = input<string | string[] | undefined>(undefined);

  /** Emitted when a leaf menu item is activated. */
  readonly itemSelect = output<NMenuItem>();
  /** Emitted when the menu opens. */
  readonly opened = output<void>();
  /** Emitted when the menu closes. */
  readonly closed = output<void>();

  protected readonly activeSubmenu = signal<number | null>(null);

  private readonly contextPortal =
    viewChild<TemplateRef<unknown>>('contextPortal');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injector = inject(Injector);
  private readonly popupPanel = new MenuPopup({
    opened: this.opened,
    closed: this.closed,
    panelClass: this.panelClass,
    reset: () => this.activeSubmenu.set(null),
  });
  /** Whether the popup is open. */
  readonly visible = this.popupPanel.visible.asReadonly();

  /** Opens the menu at the pointer. Call it from a `contextmenu` event. */
  show(event: MouseEvent): void {
    event.preventDefault();
    this.showAt(event.clientX, event.clientY);
  }

  /** Opens the menu at a position in the viewport, in pixels. */
  showAt(x: number, y: number): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const { overlay } = this.popupPanel;
    this.popupPanel.open(this.contextPortal(), {
      positionStrategy: overlay
        .position()
        .flexibleConnectedTo({ x, y })
        .withPositions(
          (['top', 'bottom'] as const).flatMap((overlayY) =>
            (['start', 'end'] as const).map((overlayX) => ({
              originX: 'start' as const,
              originY: 'top' as const,
              overlayX,
              overlayY,
            })),
          ),
        )
        .withPush(true),
      scrollStrategy: overlay.scrollStrategies.close(),
    });
  }

  /** Closes the menu. */
  hide(): void {
    this.popupPanel.close();
  }

  /** Opens the submenu of the entry under the pointer, or closes the open one. */
  protected onHover(event: Event, idx: number | null): void {
    if (canHover(event)) {
      this.activeSubmenu.set(idx);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    handleMenuKeydown(event, this.injector);
  }

  protected activate(event: Event, item: NMenuItem, idx: number): void {
    if (item.disabled) {
      return;
    }

    if (idx >= 0 && item.items?.length) {
      // The pointer already opened it, so its click must not close it.
      this.activeSubmenu.set(
        this.activeSubmenu() === idx && !isMouseClick(event) ? null : idx,
      );
      return;
    }

    item.command?.({ originalEvent: event, item });
    this.itemSelect.emit(item);
    this.hide();
  }

  ngOnDestroy(): void {
    this.popupPanel.destroy();
  }
}
