import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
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
  connectedPositions,
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_FAST_MS,
  normalizePanelClass,
} from '../overlay/overlay-utils.js';
import type { NOverlayPosition } from '../overlay/overlay.types.js';
import {
  focusMenuItem,
  handleMenuKeydown,
  menuTabStop,
  restoreMenuFocus,
} from './menu-keyboard.js';
import type { NMenuItem } from './menu.types.js';

/**
 * Vertical list of actions or links, inline or as a popup.
 */
@Component({
  selector: 'n-menu',
  standalone: true,
  imports: [NgTemplateOutlet, NIcon, NBadge],
  template: `
    @if (popup()) {
      <ng-template #popupPortal>
        <ng-container [ngTemplateOutlet]="menuSurface" />
      </ng-template>
    } @else {
      <ng-container [ngTemplateOutlet]="menuSurface" />
    }

    <ng-template #menuSurface>
      <div class="n-menu" [class.n-menu--popup]="popup()">
        <div class="n-menu__slot n-menu__slot--start">
          <ng-content select="[nMenuStart]" />
        </div>

        <ul
          class="n-menu__list"
          role="menu"
          [attr.aria-label]="ariaLabel()"
          (keydown)="onKeydown($event)"
        >
          @for (entry of model(); track $index) {
            @if (entry.separator) {
              <li class="n-menu__separator" role="separator"></li>
            } @else if (entry.items && entry.items.length > 0) {
              <li class="n-menu__group" role="presentation">
                @if (entry.label) {
                  <div class="n-menu__group-label">{{ entry.label }}</div>
                }
                <ul
                  class="n-menu__sublist"
                  role="group"
                  [attr.aria-label]="entry.label || null"
                >
                  @for (child of entry.items; track $index) {
                    @if (child.separator) {
                      <li class="n-menu__separator" role="separator"></li>
                    } @else {
                      <li role="none">
                        <ng-container
                          [ngTemplateOutlet]="menuItemTpl"
                          [ngTemplateOutletContext]="{ $implicit: child }"
                        />
                      </li>
                    }
                  }
                </ul>
              </li>
            } @else {
              <li role="none">
                <ng-container
                  [ngTemplateOutlet]="menuItemTpl"
                  [ngTemplateOutletContext]="{ $implicit: entry }"
                />
              </li>
            }
          }
        </ul>

        <div class="n-menu__slot n-menu__slot--end">
          <ng-content select="[nMenuEnd]" />
        </div>
      </div>
    </ng-template>

    <ng-template #menuItemTpl let-item>
      @if (item.url && !item.disabled) {
        <a
          class="n-menu__item"
          [class.n-menu__item--active]="item.active"
          [class.n-menu__item--danger]="item.danger"
          [href]="item.url"
          [attr.target]="item.target || null"
          role="menuitem"
          [attr.tabindex]="item === tabStop() ? 0 : -1"
          (focus)="focusedItem.set(item)"
          (click)="onItemActivate($event, item)"
        >
          @if (item.icon) {
            <n-icon [name]="item.icon" size="xs" class="n-menu__icon" />
          }
          <span class="n-menu__label">{{ item.label }}</span>
          @if (item.badge) {
            <n-badge variant="primary" size="sm">{{ item.badge }}</n-badge>
          }
          @if (item.shortcut) {
            <kbd class="n-menu__shortcut">{{ item.shortcut }}</kbd>
          }
        </a>
      } @else {
        <button
          type="button"
          class="n-menu__item"
          [class.n-menu__item--active]="item.active"
          [class.n-menu__item--danger]="item.danger"
          [disabled]="item.disabled"
          role="menuitem"
          [attr.tabindex]="item === tabStop() ? 0 : -1"
          (focus)="focusedItem.set(item)"
          (click)="onItemActivate($event, item)"
        >
          @if (item.icon) {
            <n-icon [name]="item.icon" size="xs" class="n-menu__icon" />
          }
          <span class="n-menu__label">{{ item.label }}</span>
          @if (item.badge) {
            <n-badge variant="primary" size="sm">{{ item.badge }}</n-badge>
          }
          @if (item.shortcut) {
            <kbd class="n-menu__shortcut">{{ item.shortcut }}</kbd>
          }
        </button>
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-menu {
        min-width: 220px;
        padding: 6px;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-lg);
        background: var(--n-surface-1);
        color: var(--n-text-1);
        font-family: var(--n-font-body);
      }

      .n-menu--popup {
        border-color: var(--n-overlay-panel-border);
        background: var(--n-overlay-panel-bg);
        box-shadow: var(--n-overlay-panel-shadow);
        backdrop-filter: blur(14px);
      }

      .n-menu__list,
      .n-menu__sublist {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 2px;
      }

      .n-menu__group-label {
        padding: 8px 10px 4px;
        color: var(--n-text-3);
        font-size: 10.5px;
        font-weight: var(--n-font-weight-semibold);
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      .n-menu__separator {
        height: 1px;
        margin: 5px 6px;
        background: var(--n-border-1);
      }

      .n-menu__item {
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
        text-align: left;
        text-decoration: none;
        cursor: pointer;
        transition:
          background-color var(--n-transition-fast),
          color var(--n-transition-fast);
        min-height: var(--n-touch-target, auto);
      }

      .n-menu__item:focus-visible {
        background: rgb(var(--n-ink) / 0.055);
        color: var(--n-text-1);
        outline: none;
      }

      @media (hover: hover) {
        .n-menu__item:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.055);
          color: var(--n-text-1);
          outline: none;
        }
      }

      .n-menu__item--active {
        background: var(--n-color-primary-alpha-10);
        color: var(--n-color-primary-bright);
      }

      .n-menu__item--danger {
        color: var(--n-color-danger);
      }

      @media (hover: hover) {
        .n-menu__item--danger:hover:not(:disabled) {
          background: var(--n-color-danger-alpha-10);
          color: var(--n-color-danger);
        }
      }

      .n-menu__item:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .n-menu__icon {
        flex: 0 0 auto;
        opacity: 0.8;
      }

      .n-menu__label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-menu__shortcut {
        padding: 2px 6px;
        border: 1px solid var(--n-border-1);
        border-radius: 5px;
        background: var(--n-surface-2);
        color: var(--n-text-3);
        font-family: var(--n-font-mono);
        font-size: 10px;
      }

      .n-menu__slot:empty {
        display: none;
      }

      .n-menu__slot--start {
        padding: 6px 8px 8px;
        margin-bottom: 4px;
        border-bottom: 1px solid var(--n-border-1);
      }

      .n-menu__slot--end {
        padding: 8px 8px 4px;
        margin-top: 4px;
        border-top: 1px solid var(--n-border-1);
      }
    `,
  ],
})
export class NMenu implements OnDestroy {
  protected readonly t = injectNeuralMessages();
  /**
   * Flat or grouped menu items with icon, badge, shortcut, danger, and
   * separator.
   */
  readonly model = input<readonly NMenuItem[]>([]);
  /**
   * Renders inside an animated CDK Overlay anchored to the trigger when true.
   */
  readonly popup = input(false, { transform: booleanAttribute });
  /** Connected overlay placement in popup mode. */
  readonly position = input<NOverlayPosition>('bottom');
  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.menu);
  /** Extra CSS classes for the floating panel. */
  readonly panelClass = input<string | string[] | undefined>(undefined);

  /** Emitted with the item that the user activates. */
  readonly itemSelect = output<NMenuItem>();
  /** Emitted when the popup opens. */
  readonly opened = output<void>();
  /** Emitted when the popup closes. */
  readonly closed = output<void>();

  private readonly visibleState = signal(false);
  /** Whether the popup is open. */
  readonly visible = this.visibleState.asReadonly();

  protected readonly focusedItem = signal<NMenuItem | null>(null);
  protected readonly tabStop = computed(() =>
    menuTabStop(
      this.model().flatMap((item) =>
        item.items?.length ? item.items : [item],
      ),
      this.focusedItem(),
    ),
  );

  private readonly popupPortal = viewChild<TemplateRef<unknown>>('popupPortal');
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
    if (!this.popup() || !isPlatformBrowser(this.platformId)) {
      return;
    }

    const resolved = this.resolveTarget(target ?? event);
    const tpl = this.popupPortal();
    if (!resolved || !tpl) {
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
        .flexibleConnectedTo(resolved)
        .withPositions(connectedPositions(this.position()))
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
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

    // The browser history can also remove the overlay.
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

  /** Closes the popup. */
  hide(): void {
    this.close();
  }

  private close(emitEvent = true, animate = true): void {
    const wasVisible = this.visible();
    const activeRef = this.overlayRef;
    this.overlayRef = undefined;
    this.overlaySubs.unsubscribe();
    this.overlaySubs = new Subscription();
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

  protected onItemActivate(event: Event, item: NMenuItem): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }

    item.command?.({ originalEvent: event, item });
    this.itemSelect.emit(item);
    if (this.popup()) {
      this.hide();
    }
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

  private resolveTarget(
    target:
      | Event
      | EventTarget
      | ElementRef<HTMLElement>
      | HTMLElement
      | null
      | undefined,
  ): ElementRef<HTMLElement> | HTMLElement | null {
    if (!target) return null;
    if (target instanceof ElementRef) return target;
    if (
      typeof target === 'object' &&
      'currentTarget' in target &&
      target.currentTarget
    ) {
      return target.currentTarget as HTMLElement;
    }
    if (typeof target === 'object' && 'target' in target && target.target) {
      return target.target as HTMLElement;
    }
    if (typeof target === 'object' && 'nodeType' in target) {
      return target as HTMLElement;
    }
    return null;
  }
}
