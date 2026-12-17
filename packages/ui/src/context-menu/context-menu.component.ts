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
import { NBadge } from '../badge/badge.component.js';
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
 */
@Component({
  selector: 'n-context-menu',
  standalone: true,
  imports: [NgTemplateOutlet, NBadge, NIcon],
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
                (mouseenter)="
                  activeSubmenu.set(item.items?.length ? idx : null)
                "
                (mouseleave)="activeSubmenu.set(null)"
              >
                <ng-container
                  [ngTemplateOutlet]="itemTpl"
                  [ngTemplateOutletContext]="{ $implicit: item, idx }"
                />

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
        <kbd class="n-context-menu__shortcut">{{ item.shortcut }}</kbd>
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
        box-sizing: border-box;
        text-decoration: none;
      }

      .n-context-menu__item--active,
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
  readonly opened = output<void>();
  /** Emitted when the menu closes. */
  readonly closed = output<void>();

  private readonly visibleState = signal(false);
  /** Whether the popup is open. */
  readonly visible = this.visibleState.asReadonly();
  protected readonly activeSubmenu = signal<number | null>(null);

  private readonly contextPortal =
    viewChild<TemplateRef<unknown>>('contextPortal');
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
    this.close(false, false);

    this.overlayRef = this.overlay.create({
      hasBackdrop: true,
      backdropClass: 'n-overlay-transparent-backdrop',
      panelClass: normalizePanelClass(
        'n-popover-overlay-panel',
        this.panelClass(),
      ),
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo({ x, y })
        .withPositions([
          {
            originX: 'start',
            originY: 'top',
            overlayX: 'start',
            overlayY: 'top',
          },
          {
            originX: 'start',
            originY: 'top',
            overlayX: 'end',
            overlayY: 'top',
          },
          {
            originX: 'start',
            originY: 'top',
            overlayX: 'start',
            overlayY: 'bottom',
          },
        ])
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.close(),
      disposeOnNavigation: true,
    });

    const overlayRef = this.overlayRef;
    this.trigger = this.document.activeElement as HTMLElement | null;
    overlayRef.attach(new TemplatePortal(tpl, this.viewContainerRef));
    this.visibleState.set(true);
    afterNextRender(() => focusMenuItem(overlayRef.overlayElement), {
      injector: this.injector,
    });
    this.opened.emit();

    // Scrolling and the browser history can also remove the overlay.
    this.overlaySubs.add(
      this.overlayRef.detachments().subscribe(() => this.hide()),
    );
    this.overlaySubs.add(
      this.overlayRef.backdropClick().subscribe(() => this.hide()),
    );
    this.overlaySubs.add(
      this.overlayRef.keydownEvents().subscribe((keyEvent) => {
        if (keyEvent.key === 'Escape' || keyEvent.key === 'Tab') {
          this.hide();
        }
      }),
    );
  }

  /** Closes the menu. */
  hide(): void {
    this.close();
  }

  private close(emitEvent = true, animate = true): void {
    const wasVisible = this.visible();
    const activeRef = this.overlayRef;
    this.overlayRef = undefined;
    this.overlaySubs.unsubscribe();
    this.overlaySubs = new Subscription();
    this.activeSubmenu.set(null);
    this.visibleState.set(false);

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
      this.closed.emit();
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
      this.activeSubmenu.set(this.activeSubmenu() === idx ? null : idx);
      return;
    }

    item.command?.({ originalEvent: event, item });
    this.itemSelect.emit(item);
    this.hide();
  }

  ngOnDestroy(): void {
    this.flushExiting();
    this.close(false, false);
  }

  private flushExiting(): void {
    this.exitSub.unsubscribe();
    this.exitSub = new Subscription();
    this.exitingOverlayRef?.dispose();
    this.exitingOverlayRef = undefined;
  }
}
