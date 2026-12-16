import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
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
  ViewContainerRef,
} from '@angular/core';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { Subscription } from 'rxjs';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import {
  focusMenuItem,
  handleMenuKeydown,
  restoreMenuFocus,
} from '../menu/menu-keyboard.js';
import type { NMenuItem } from '../menu/menu.types.js';
import {
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_FAST_MS,
  normalizePanelClass,
} from '../overlay/overlay-utils.js';

/**
 * Menu that opens at the pointer on right click.
 *
 * @experimental Its API can change in a minor release.
 */
@Component({
  selector: 'n-context-menu',
  standalone: true,
  imports: [NgTemplateOutlet, NIcon],
  template: `
    <ng-template #contextPortal>
      <div class="n-context-menu">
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
                (mouseenter)="activeSubmenu.set(item.items?.length ? idx : null)"
                (mouseleave)="activeSubmenu.set(null)"
              >
                <button
                  type="button"
                  class="n-context-menu__item"
                  [class.n-context-menu__item--danger]="item.danger"
                  [disabled]="item.disabled"
                  role="menuitem"
                  tabindex="-1"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.items?.length ? activeSubmenu() === idx : null"
                  (click)="activate($event, item, idx)"
                >
                  @if (item.icon) {
                    <n-icon [name]="item.icon" size="xs" />
                  }
                  <span class="n-context-menu__label">{{ item.label }}</span>
                  @if (item.shortcut) {
                    <kbd class="n-context-menu__shortcut">{{ item.shortcut }}</kbd>
                  }
                  @if (item.items?.length) {
                    <n-icon name="chevron-right" size="xs" />
                  }
                </button>

                @if (item.items?.length && activeSubmenu() === idx) {
                  <ul
                    class="n-context-menu__submenu"
                    role="menu"
                    [attr.aria-label]="item.label || null"
                  >
                    @for (sub of item.items; track $index) {
                      @if (sub.separator) {
                        <li class="n-context-menu__sep" role="separator"></li>
                      } @else {
                        <li role="none">
                          <button
                            type="button"
                            class="n-context-menu__item"
                            [class.n-context-menu__item--danger]="sub.danger"
                            [disabled]="sub.disabled"
                            role="menuitem"
                            tabindex="-1"
                            (click)="activate($event, sub, -1)"
                          >
                            @if (sub.icon) {
                              <n-icon [name]="sub.icon" size="xs" />
                            }
                            <span class="n-context-menu__label">{{ sub.label }}</span>
                            @if (sub.shortcut) {
                              <kbd class="n-context-menu__shortcut">{{ sub.shortcut }}</kbd>
                            }
                          </button>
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

      .n-context-menu__submenu {
        position: absolute;
        top: -5px;
        left: calc(100% + 6px);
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
        text-align: left;
        cursor: pointer;
        transition:
          background-color var(--n-transition-fast),
          color var(--n-transition-fast);
        min-height: var(--n-touch-target, auto);
      }

      .n-context-menu__item:focus-visible {
        background: rgb(var(--n-ink) / 0.06);
        color: var(--n-text-1);
        outline: none;
      }

      @media (hover: hover) {
        .n-context-menu__item:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.06);
          color: var(--n-text-1);
          outline: none;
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
  readonly onShow = output<void>();
  /** Emitted when the menu closes. */
  readonly onHide = output<void>();

  readonly visible = signal(false);
  readonly activeSubmenu = signal<number | null>(null);

  private readonly contextPortal = viewChild<TemplateRef<unknown>>('contextPortal');
  private readonly overlay = inject(Overlay);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private overlayRef: OverlayRef | undefined;
  private exitingOverlayRef: OverlayRef | undefined;
  private overlaySubs = new Subscription();
  private trigger: HTMLElement | null = null;
  private exitSub = new Subscription();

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

    const tpl = this.contextPortal();
    if (!tpl) {
      return;
    }

    this.flushExiting();
    this.hide(false, false);

    this.overlayRef = this.overlay.create({
      hasBackdrop: true,
      backdropClass: 'n-overlay-transparent-backdrop',
      panelClass: normalizePanelClass('n-popover-overlay-panel', this.panelClass()),
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo({ x, y })
        .withPositions([
          { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'top' },
          { originX: 'start', originY: 'top', overlayX: 'end', overlayY: 'top' },
          { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
        ])
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.close(),
      disposeOnNavigation: true,
    });

    const overlayRef = this.overlayRef;
    this.trigger = this.document.activeElement as HTMLElement | null;
    overlayRef.attach(new TemplatePortal(tpl, this.viewContainerRef));
    this.visible.set(true);
    afterNextRender(() => focusMenuItem(overlayRef.overlayElement), {
      injector: this.injector,
    });
    this.onShow.emit();

    // Scrolling and the browser history can also remove the overlay.
    this.overlaySubs.add(
      this.overlayRef.detachments().subscribe(() => this.hide()),
    );
    this.overlaySubs.add(this.overlayRef.backdropClick().subscribe(() => this.hide()));
    this.overlaySubs.add(
      this.overlayRef.keydownEvents().subscribe((keyEvent) => {
        if (keyEvent.key === 'Escape' || keyEvent.key === 'Tab') {
          this.hide();
        }
      }),
    );
  }

  /** Closes the menu. */
  hide(emitEvent = true, animate = true): void {
    const wasVisible = this.visible();
    const activeRef = this.overlayRef;
    this.overlayRef = undefined;
    this.overlaySubs.unsubscribe();
    this.overlaySubs = new Subscription();
    this.activeSubmenu.set(null);
    this.visible.set(false);

    if (activeRef) {
      if (activeRef.hasAttached()) {
        restoreMenuFocus(activeRef.overlayElement, this.trigger);
      }
      this.trigger = null;
      if (animate) {
        this.flushExiting();
        this.exitingOverlayRef = activeRef;
        this.exitSub = disposeOverlayWithAnimation(
          activeRef,
          N_OVERLAY_EXIT_FAST_MS,
          () => {
            if (this.exitingOverlayRef === activeRef) {
              this.exitingOverlayRef = undefined;
            }
          },
        );
      } else {
        activeRef.dispose();
      }
    }

    if (wasVisible && emitEvent) {
      this.onHide.emit();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    handleMenuKeydown(event, this.injector);
  }

  activate(event: Event, item: NMenuItem, idx: number): void {
    if (item.disabled) {
      return;
    }

    if (item.items?.length) {
      this.activeSubmenu.set(this.activeSubmenu() === idx ? null : idx);
      return;
    }

    item.command?.({ originalEvent: event, item });
    this.itemSelect.emit(item);
    this.hide();
  }

  ngOnDestroy(): void {
    this.flushExiting();
    this.hide(false, false);
  }

  private flushExiting(): void {
    this.exitSub.unsubscribe();
    this.exitSub = new Subscription();
    this.exitingOverlayRef?.dispose();
    this.exitingOverlayRef = undefined;
  }
}
