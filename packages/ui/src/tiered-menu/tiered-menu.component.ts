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
  OnInit,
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
  menuTabStop,
  restoreMenuFocus,
} from '../menu/menu-keyboard.js';
import type { NMenuItem } from '../menu/menu.types.js';
import {
  connectedPositions,
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_FAST_MS,
  normalizePanelClass,
} from '../overlay/overlay-utils.js';
import type { NOverlayPosition } from '../overlay/overlay.types.js';

/**
 * Menu whose items open nested submenus.
 */
@Component({
  selector: 'n-tiered-menu',
  standalone: true,
  imports: [NgTemplateOutlet, NIcon, NBadge],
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
              (mouseenter)="onHover(path + idx, !!item.items?.length)"
            >
              @if (item.url && !item.disabled && !item.items?.length) {
                <a
                  class="n-tiered-menu__item"
                  [class.n-tiered-menu__item--active]="item.active"
                  [class.n-tiered-menu__item--danger]="item.danger"
                  [href]="item.url"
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
                <div class="n-tiered-menu__flyout">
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
        <kbd class="n-tiered-menu__shortcut">{{ item.shortcut }}</kbd>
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
        left: calc(100% + 8px);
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
        text-align: left;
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

  private readonly visibleState = signal(false);
  /** Whether the popup is open. */
  readonly visible = this.visibleState.asReadonly();
  protected readonly activePath = signal<string>('');

  private readonly focusedItem = signal<NMenuItem | null>(null);
  protected readonly tabStop = computed(() =>
    menuTabStop(this.model(), this.focusedItem()),
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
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

  protected onHover(path: string, hasChildren: boolean): void {
    // An entry without children closes the submenu of its neighbor.
    this.activePath.set(hasChildren ? path : this.parentPath(path));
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
      this.activePath.set(this.isOpenPath(path) ? this.parentPath(path) : path);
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
    this.activePath.set('');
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
