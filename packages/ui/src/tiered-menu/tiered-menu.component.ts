import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  OnDestroy,
  OnInit,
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
import { handleMenuKeydown, menuTabStop } from '../menu/menu-keyboard.js';
import { MenuPopup } from '../menu/menu-popup.js';
import type { NMenuItem } from '../menu/menu.types.js';
import type { NOverlayPosition } from '../overlay/overlay.types.js';

/**
 * Menu whose items open nested submenus.
 */
@Component({
  selector: 'n-tiered-menu',
  standalone: true,
  imports: [MenuFlyout, NgTemplateOutlet, NIcon, NBadge],
  host: {
    '(document:pointerdown)': 'closeOutside($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    @if (popup()) {
      <ng-template #popupPortal>
        <ng-container [ngTemplateOutlet]="tieredSurface" />
      </ng-template>
    } @else {
      <ng-container [ngTemplateOutlet]="tieredSurface" />
    }

    <ng-template #tieredSurface>
      <div
        class="n-tiered-menu"
        [class.n-tiered-menu--popup]="popup()"
        [class.n-tiered-menu--scroll]="popup() && scrolls(model())"
        (keydown)="onKeydown($event)"
      >
        <ng-container
          [ngTemplateOutlet]="levelTpl"
          [ngTemplateOutletContext]="{
            $implicit: model(),
            path: '',
            label: ariaLabel(),
          }"
        />
      </div>
    </ng-template>

    <ng-template #levelTpl let-items let-path="path" let-label="label">
      <ul
        class="n-tiered-menu__list"
        role="menu"
        [attr.aria-label]="label || null"
      >
        @for (item of items; track $index; let idx = $index) {
          @if (item.separator) {
            <li class="n-tiered-menu__sep" role="separator"></li>
          } @else {
            <li
              class="n-tiered-menu__entry"
              role="none"
              (pointerenter)="onHover($event, path + idx, !!item.items?.length)"
            >
              @if (item.url && !item.disabled && !item.items?.length) {
                <a
                  class="n-tiered-menu__item"
                  [class.n-tiered-menu__item--active]="item.active"
                  [class.n-tiered-menu__item--danger]="item.danger"
                  [href]="item.url"
                  [attr.aria-current]="current(item)"
                  [attr.target]="item.target || null"
                  role="menuitem"
                  [attr.tabindex]="item === tabStop() ? 0 : -1"
                  (focus)="onItemFocus(item, path)"
                  (click)="activate($event, item, path + idx)"
                >
                  <ng-container
                    [ngTemplateOutlet]="contentTpl"
                    [ngTemplateOutletContext]="{ $implicit: item }"
                  />
                </a>
              } @else {
                <button
                  type="button"
                  class="n-tiered-menu__item"
                  [class.n-tiered-menu__item--active]="item.active"
                  [class.n-tiered-menu__item--open]="
                    item.items?.length && isOpenPath(path + idx)
                  "
                  [class.n-tiered-menu__item--danger]="item.danger"
                  [disabled]="item.disabled"
                  [attr.aria-current]="current(item)"
                  role="menuitem"
                  [attr.tabindex]="item === tabStop() ? 0 : -1"
                  (focus)="onItemFocus(item, path)"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="
                    item.items?.length ? isOpenPath(path + idx) : null
                  "
                  (click)="activate($event, item, path + idx)"
                >
                  <ng-container
                    [ngTemplateOutlet]="contentTpl"
                    [ngTemplateOutletContext]="{ $implicit: item }"
                  />
                  @if (item.items?.length) {
                    <n-icon
                      name="chevron-right"
                      size="xs"
                      class="n-tiered-menu__chevron"
                    />
                  }
                </button>
              }

              @if (item.items?.length && isOpenPath(path + idx)) {
                <div
                  class="n-tiered-menu__flyout"
                  [class.n-tiered-menu--scroll]="scrolls(item.items)"
                  nMenuFlyout="beside"
                >
                  <ng-container
                    [ngTemplateOutlet]="levelTpl"
                    [ngTemplateOutletContext]="{
                      $implicit: item.items,
                      path: path + idx + '.',
                      label: item.label,
                    }"
                  />
                </div>
              }
            </li>
          }
        }
      </ul>
    </ng-template>

    <ng-template #contentTpl let-item>
      @if (item.icon) {
        <n-icon [name]="item.icon" size="xs" />
      }
      <span class="n-tiered-menu__label">{{ item.label }}</span>
      @if (item.badge) {
        <n-badge variant="primary" size="sm">{{ item.badge }}</n-badge>
      }
      @if (item.shortcut) {
        <kbd class="n-tiered-menu__shortcut"><bdi dir="ltr">{{ item.shortcut }}</bdi></kbd>
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }

      .n-tiered-menu {
        box-sizing: content-box;
        min-width: 220px;
        padding: 5px;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-lg);
        background: var(--n-surface-1);
        color: var(--n-text-1);
      }

      .n-tiered-menu--popup {
        border-color: var(--n-overlay-panel-border);
        background: var(--n-overlay-panel-bg);
        box-shadow: var(--n-overlay-panel-shadow);
        backdrop-filter: blur(14px);
      }

      .n-tiered-menu--scroll {
        max-height: calc(100vh - 48px);
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      .n-tiered-menu__list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 2px;
      }

      .n-tiered-menu__entry {
        position: relative;
      }

      .n-tiered-menu__flyout {
        box-sizing: content-box;
        position: absolute;
        top: -5px;
        inset-inline-start: calc(100% + 8px);
        z-index: var(--n-z-overlay, 300);
        min-width: 210px;
        padding: 5px;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-lg);
        background: var(--n-overlay-panel-bg);
        box-shadow: var(--n-overlay-panel-shadow);
        backdrop-filter: blur(14px);
        animation: n-pop-in 150ms var(--n-ease-decelerate) both;
      }

      .n-tiered-menu__sep {
        height: 1px;
        margin: 4px 6px;
        background: var(--n-border-1);
      }

      .n-tiered-menu__item {
        display: flex;
        align-items: center;
        gap: 9px;
        width: 100%;
        padding: 8px 10px;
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

      .n-tiered-menu__shortcut {
        padding: 1px 5px;
        border: 1px solid var(--n-border-1);
        border-radius: 4px;
        background: var(--n-surface-2);
        color: var(--n-text-3);
        font-family: var(--n-font-mono);
        font-size: 10px;
      }

      .n-tiered-menu__item--active,
      .n-tiered-menu__item--open {
        background: rgb(var(--n-ink) / 0.06);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-tiered-menu__item:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.06);
          color: var(--n-text-1);
        }
      }

      .n-tiered-menu__item:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .n-tiered-menu__item--danger {
        color: var(--n-color-danger);
      }

      .n-tiered-menu__label {
        flex: 1;
        white-space: nowrap;
      }

      .n-tiered-menu__chevron {
        opacity: 0.7;
      }
    `,
  ],
})
export class NTieredMenu implements OnInit, OnDestroy {
  protected readonly t = injectNeuralMessages();
  protected readonly current = menuCurrent;
  protected readonly scrolls = menuScrolls;
  /** Recursive NMenuItem tree supporting arbitrary nesting depth. */
  readonly model = input<readonly NMenuItem[]>([]);
  /** Attaches inside an animated CDK Overlay when triggered. */
  readonly popup = input(false, { transform: booleanAttribute });
  /** Side of the trigger where the popup appears. */
  readonly position = input<NOverlayPosition>('bottom');
  /** Optional dot-delimited path (e.g. "0.0") to pre-open nested levels. */
  readonly initialOpenPath = input<string | null>(null);
  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.tieredMenu);
  /** Extra CSS classes for the floating panel. */
  readonly panelClass = input<string | string[] | undefined>(undefined);

  /** Emitted with the item that the user activates. */
  readonly itemSelect = output<NMenuItem>();
  /** Emitted when the popup opens. */
  readonly opened = output<void>();
  /** Emitted when the popup closes. */
  readonly closed = output<void>();

  protected readonly activePath = signal<string>('');

  private readonly focusedItem = signal<NMenuItem | null>(null);
  protected readonly tabStop = computed(() =>
    menuTabStop(this.model(), this.focusedItem()),
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly popupPortal = viewChild<TemplateRef<unknown>>('popupPortal');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injector = inject(Injector);
  private readonly popupPanel = new MenuPopup({
    opened: this.opened,
    closed: this.closed,
    panelClass: this.panelClass,
    reset: () => this.activePath.set(''),
  });
  /** Whether the popup is open. */
  readonly visible = this.popupPanel.visible.asReadonly();

  ngOnInit(): void {
    const initial = this.initialOpenPath();
    if (initial) {
      this.activePath.set(initial);
    }
  }

  protected isOpenPath(candidate: string): boolean {
    const current = this.activePath();
    return current === candidate || current.startsWith(`${candidate}.`);
  }

  protected onHover(event: Event, path: string, hasChildren: boolean): void {
    if (canHover(event)) {
      // An entry without children closes the submenu of its neighbor.
      this.activePath.set(hasChildren ? path : this.parentPath(path));
    }
  }

  private parentPath(path: string): string {
    return path.slice(0, Math.max(0, path.lastIndexOf('.')));
  }

  protected closeOutside(event: Event): void {
    if (
      !this.popup() &&
      !this.host.nativeElement.contains(event.target as Node | null)
    ) {
      this.activePath.set('');
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (!this.popup() && next && !this.host.nativeElement.contains(next)) {
      this.activePath.set('');
    }
  }

  protected onItemFocus(item: NMenuItem, parentPath: string): void {
    if (!parentPath) {
      this.focusedItem.set(item);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    handleMenuKeydown(event, this.injector);
  }

  protected activate(event: Event, item: NMenuItem, path: string): void {
    if (item.disabled) {
      return;
    }

    if (item.items?.length) {
      // The pointer already opened it, so its click must not close it.
      const close = this.isOpenPath(path) && !isMouseClick(event);
      this.activePath.set(close ? this.parentPath(path) : path);
      return;
    }

    item.command?.({ originalEvent: event, item });
    this.itemSelect.emit(item);
    this.activePath.set('');
    if (this.popup()) {
      this.hide();
    }
  }

  /** Opens or closes the popup next to the element that triggered the event. */
  toggle(
    event: Event | EventTarget | ElementRef<HTMLElement> | HTMLElement,
    target?: ElementRef<HTMLElement> | HTMLElement,
  ): void {
    if (this.visible()) {
      this.hide();
    } else {
      this.show(event, target);
    }
  }

  /** Opens the popup next to the element that triggered the event. */
  show(
    event: Event | EventTarget | ElementRef<HTMLElement> | HTMLElement,
    target?: ElementRef<HTMLElement> | HTMLElement,
  ): void {
    if (this.popup() && isPlatformBrowser(this.platformId)) {
      this.popupPanel.openNextTo(
        target ?? event,
        this.position(),
        this.popupPortal(),
      );
      this.activePath.set(this.initialOpenPath() ?? '');
    }
  }

  /** Closes the popup. */
  hide(): void {
    this.popupPanel.close();
  }

  ngOnDestroy(): void {
    this.popupPanel.destroy();
  }
}
