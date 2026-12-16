import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  ElementRef,
  inject,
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

import { NBadge } from '../badge/badge.component.js';
import { NIcon } from '../icon/icon.component.js';
import type { NMenuItem } from '../menu/menu.types.js';
import {
  connectedPositions,
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_FAST_MS,
  normalizePanelClass,
} from '../overlay/overlay-utils.js';
import type { NOverlayPosition } from '../overlay/overlay.types.js';

@Component({
  selector: 'n-tiered-menu',
  standalone: true,
  imports: [NgTemplateOutlet, NIcon, NBadge],
  template: `
    @if (popup()) {
      <ng-template #popupPortal>
        <ng-container [ngTemplateOutlet]="tieredSurface" />
      </ng-template>
    } @else {
      <ng-container [ngTemplateOutlet]="tieredSurface" />
    }

    <ng-template #tieredSurface>
      <nav
        class="n-tiered-menu"
        [class.n-tiered-menu--popup]="popup()"
        role="menu"
        [attr.aria-label]="ariaLabel()"
      >
        <ng-container
          [ngTemplateOutlet]="levelTpl"
          [ngTemplateOutletContext]="{ $implicit: model(), path: '' }"
        />
      </nav>
    </ng-template>

    <ng-template #levelTpl let-items let-path="path">
      <ul class="n-tiered-menu__list" role="menu">
        @for (item of items; track $index; let idx = $index) {
          @if (item.separator) {
            <li class="n-tiered-menu__sep" role="separator"></li>
          } @else {
            <li
              class="n-tiered-menu__entry"
              role="none"
              (mouseenter)="onHover(path + idx, !!item.items?.length)"
            >
              <button
                type="button"
                class="n-tiered-menu__item"
                [class.n-tiered-menu__item--open]="isOpenPath(path + idx)"
                [class.n-tiered-menu__item--danger]="item.danger"
                [disabled]="item.disabled"
                role="menuitem"
                [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                [attr.aria-expanded]="item.items?.length ? isOpenPath(path + idx) : null"
                (click)="activate($event, item, path + idx)"
              >
                @if (item.icon) {
                  <n-icon [name]="item.icon" size="xs" />
                }
                <span class="n-tiered-menu__label">{{ item.label }}</span>
                @if (item.badge) {
                  <n-badge variant="primary" size="sm">{{ item.badge }}</n-badge>
                }
                @if (item.items?.length) {
                  <n-icon name="chevron-right" size="xs" class="n-tiered-menu__chevron" />
                }
              </button>

              @if (item.items?.length && isOpenPath(path + idx)) {
                <div class="n-tiered-menu__flyout">
                  <ng-container
                    [ngTemplateOutlet]="levelTpl"
                    [ngTemplateOutletContext]="{ $implicit: item.items, path: path + idx + '.' }"
                  />
                </div>
              }
            </li>
          }
        }
      </ul>
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }

      .n-tiered-menu {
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
      }

      .n-tiered-menu__item:hover:not(:disabled),
      .n-tiered-menu__item--open {
        background: rgba(255, 255, 255, 0.06);
        color: var(--n-text-1);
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
  readonly model = input<readonly NMenuItem[]>([]);
  readonly popup = input(false, { transform: booleanAttribute });
  readonly position = input<NOverlayPosition>('bottom');
  readonly initialOpenPath = input<string | null>(null);
  readonly ariaLabel = input('Tiered menu');
  readonly panelClass = input<string | string[] | undefined>(undefined);

  readonly itemSelect = output<NMenuItem>();

  readonly visible = signal(false);
  readonly activePath = signal<string>('');

  private readonly popupPortal = viewChild<TemplateRef<unknown>>('popupPortal');
  private readonly overlay = inject(Overlay);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly platformId = inject(PLATFORM_ID);
  private overlayRef: OverlayRef | undefined;
  private exitingOverlayRef: OverlayRef | undefined;
  private overlaySubs = new Subscription();
  private exitSub = new Subscription();

  ngOnInit(): void {
    const initial = this.initialOpenPath();
    if (initial) {
      this.activePath.set(initial);
    }
  }

  isOpenPath(candidate: string): boolean {
    const current = this.activePath();
    return current === candidate || current.startsWith(`${candidate}.`);
  }

  onHover(path: string, hasChildren: boolean): void {
    if (hasChildren) {
      this.activePath.set(path);
    }
  }

  activate(event: Event, item: NMenuItem, path: string): void {
    if (item.disabled) {
      return;
    }

    if (item.items?.length) {
      this.activePath.set(this.activePath() === path ? '' : path);
      return;
    }

    item.command?.({ originalEvent: event, item });
    this.itemSelect.emit(item);
    this.activePath.set('');
    if (this.popup()) {
      this.hide();
    }
  }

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
    this.hide(false);

    this.overlayRef = this.overlay.create({
      hasBackdrop: true,
      backdropClass: 'n-overlay-transparent-backdrop',
      panelClass: normalizePanelClass('n-popover-overlay-panel', this.panelClass()),
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(resolved)
        .withPositions(connectedPositions(this.position()))
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      disposeOnNavigation: true,
    });

    this.overlayRef.attach(new TemplatePortal(tpl, this.viewContainerRef));
    this.visible.set(true);

    this.overlaySubs.add(this.overlayRef.backdropClick().subscribe(() => this.hide()));
    this.overlaySubs.add(
      this.overlayRef.keydownEvents().subscribe((keyEvent) => {
        if (keyEvent.key === 'Escape') {
          this.hide();
        }
      }),
    );
  }

  hide(animate = true): void {
    const activeRef = this.overlayRef;
    this.overlayRef = undefined;
    this.overlaySubs.unsubscribe();
    this.overlaySubs = new Subscription();
    this.activePath.set('');
    this.visible.set(false);

    if (activeRef) {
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
  }

  ngOnDestroy(): void {
    this.flushExiting();
    this.hide(false);
  }

  private flushExiting(): void {
    this.exitSub.unsubscribe();
    this.exitSub = new Subscription();
    this.exitingOverlayRef?.dispose();
    this.exitingOverlayRef = undefined;
  }

  private resolveTarget(
    target: Event | EventTarget | ElementRef<HTMLElement> | HTMLElement | null | undefined,
  ): ElementRef<HTMLElement> | HTMLElement | null {
    if (!target) return null;
    if (target instanceof ElementRef) return target;
    if (typeof target === 'object' && 'currentTarget' in target && target.currentTarget) {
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

export { NTieredMenu as NTieredMenuComponent };
