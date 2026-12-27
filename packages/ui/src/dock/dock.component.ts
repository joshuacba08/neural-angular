import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  inject,
  Injector,
  input,
  output,
  signal,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NBadge } from '../badge/badge.component.js';
import { NIcon } from '../icon/icon.component.js';
import { canHover, menuCurrent } from '../menu/menu-item.js';
import { handleMenuKeydown, menuTabStop } from '../menu/menu-keyboard.js';
import type { NDockItem, NDockPosition } from './dock.types.js';

/**
 * Bar of app launchers whose icons grow on hover.
 */
@Component({
  selector: 'n-dock',
  standalone: true,
  imports: [NgTemplateOutlet, NBadge, NIcon],
  template: `
    <nav
      class="n-dock"
      [class.n-dock--bottom]="position() === 'bottom'"
      [class.n-dock--top]="position() === 'top'"
      [class.n-dock--left]="position() === 'left'"
      [class.n-dock--right]="position() === 'right'"
      [attr.aria-label]="ariaLabel()"
    >
      <ul
        class="n-dock__list"
        role="menubar"
        [attr.aria-orientation]="vertical() ? 'vertical' : 'horizontal'"
        (keydown)="onKeydown($event)"
        (pointerleave)="hoveredIndex.set(null)"
      >
        @for (item of model(); track $index; let idx = $index) {
          @if (item.separator) {
            <li
              class="n-dock__sep"
              role="separator"
              [attr.aria-orientation]="vertical() ? 'horizontal' : 'vertical'"
            ></li>
          } @else {
            <li
              class="n-dock__item"
              [class.n-dock__item--active]="item.active"
              [class.n-dock__item--hovered]="hoveredIndex() === idx"
              [class.n-dock__item--neighbor]="isNeighbor(idx)"
              role="none"
              (pointerenter)="canHover($event) && hoveredIndex.set(idx)"
            >
              @if (item.url && !item.disabled) {
                <a
                  class="n-dock__btn"
                  [href]="item.url"
                  [attr.aria-current]="current(item)"
                  [attr.target]="item.target || null"
                  [attr.aria-label]="itemName(item)"
                  role="menuitem"
                  [attr.tabindex]="item === tabStop() ? 0 : -1"
                  (focus)="focusedItem.set(item)"
                  (click)="selectItem($event, item)"
                >
                  <ng-container
                    [ngTemplateOutlet]="contentTpl"
                    [ngTemplateOutletContext]="{ $implicit: item }"
                  />
                </a>
              } @else {
                <button
                  type="button"
                  class="n-dock__btn"
                  [disabled]="item.disabled"
                  [attr.aria-current]="current(item)"
                  [attr.aria-label]="itemName(item)"
                  role="menuitem"
                  [attr.tabindex]="item === tabStop() ? 0 : -1"
                  (focus)="focusedItem.set(item)"
                  (click)="selectItem($event, item)"
                >
                  <ng-container
                    [ngTemplateOutlet]="contentTpl"
                    [ngTemplateOutletContext]="{ $implicit: item }"
                  />
                </button>
              }
              @if (item.active) {
                <span class="n-dock__dot" aria-hidden="true"></span>
              }
            </li>
          }
        }
      </ul>
    </nav>

    <ng-template #contentTpl let-item>
      @if (item.icon) {
        <n-icon [name]="item.icon" size="md" />
      }
      @if (item.badge) {
        <n-badge class="n-dock__badge" variant="primary" size="sm">{{
          item.badge
        }}</n-badge>
      }
      @if (item.label) {
        <span class="n-dock__tooltip" aria-hidden="true">{{ item.label }}</span>
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }

      .n-dock {
        display: inline-flex;
        padding: 8px 10px;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: 20px;
        background: color-mix(in srgb, var(--n-surface-2) 86%, transparent);
        backdrop-filter: blur(18px);
        box-shadow: var(--n-overlay-panel-shadow);
      }

      .n-dock__list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .n-dock--left .n-dock__list,
      .n-dock--right .n-dock__list {
        flex-direction: column;
      }

      .n-dock__item {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        transition: transform 220ms var(--n-ease-spring);
      }

      .n-dock__item--neighbor {
        transform: scale(1.12);
      }

      .n-dock__item--hovered {
        transform: scale(1.28) translateY(-5px);
        z-index: 2;
      }

      .n-dock--top .n-dock__item--hovered {
        transform: scale(1.28) translateY(5px);
      }

      .n-dock--left .n-dock__item--hovered {
        transform: scale(1.28) translateX(5px);
      }

      .n-dock--right .n-dock__item--hovered {
        transform: scale(1.28) translateX(-5px);
      }

      button.n-dock__btn {
        line-height: normal;
      }

      .n-dock__sep {
        align-self: stretch;
        flex: none;
        min-width: 1px;
        min-height: 1px;
        margin: 4px;
        background: var(--n-border-1);
      }

      .n-dock__badge {
        position: absolute;
        top: -6px;
        inset-inline-end: -6px;
      }

      .n-dock__btn {
        box-sizing: border-box;
        text-decoration: none;
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        border: 1px solid var(--n-border-1);
        border-radius: 14px;
        background: var(--n-surface-3);
        color: var(--n-text-1);
        cursor: pointer;
        transition:
          background-color var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      .n-dock__btn:focus-visible {
        border-color: var(--n-color-primary-bright);
        background: color-mix(
          in srgb,
          var(--n-color-primary) 18%,
          var(--n-surface-3)
        );
        box-shadow: var(--n-glow-primary-xs);
        outline: none;
      }

      @media (hover: hover) {
        .n-dock__btn:hover:not(:disabled) {
          border-color: var(--n-color-primary-bright);
          background: color-mix(
            in srgb,
            var(--n-color-primary) 18%,
            var(--n-surface-3)
          );
          box-shadow: var(--n-glow-primary-xs);
          outline: none;
        }
      }

      .n-dock__btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .n-dock__tooltip {
        position: absolute;
        bottom: calc(100% + 10px);
        left: 50%;
        transform: translate(-50%, 4px);
        padding: 4px 8px;
        border: 1px solid var(--n-border-2);
        border-radius: 7px;
        background: var(--n-tooltip-bg);
        color: var(--n-text-1);
        font-size: 11px;
        font-weight: 500;
        white-space: nowrap;
        opacity: 0;
        pointer-events: none;
        transition:
          opacity var(--n-transition-fast),
          transform var(--n-transition-fast);
      }

      .n-dock--top .n-dock__tooltip {
        bottom: auto;
        top: calc(100% + 10px);
      }

      .n-dock--left .n-dock__tooltip,
      .n-dock--right .n-dock__tooltip {
        top: 50%;
        bottom: auto;
        left: calc(100% + 10px);
        transform: translateY(-50%);
      }

      .n-dock--right .n-dock__tooltip {
        right: calc(100% + 10px);
        left: auto;
      }

      .n-dock__btn:focus-visible .n-dock__tooltip {
        opacity: 1;
      }

      .n-dock--top .n-dock__btn:focus-visible .n-dock__tooltip,
      .n-dock--bottom .n-dock__btn:focus-visible .n-dock__tooltip {
        transform: translate(-50%, 0);
      }

      @media (hover: hover) {
        .n-dock__btn:hover .n-dock__tooltip {
          opacity: 1;
        }

        .n-dock--top .n-dock__btn:hover .n-dock__tooltip,
        .n-dock--bottom .n-dock__btn:hover .n-dock__tooltip {
          transform: translate(-50%, 0);
        }
      }

      .n-dock__dot {
        width: 4px;
        height: 4px;
        margin-top: 4px;
        border-radius: 50%;
        background: var(--n-color-primary-bright);
      }

      @media (prefers-reduced-motion: reduce) {
        .n-dock__item,
        .n-dock__tooltip {
          transition-duration: 0.01ms !important;
        }
        .n-dock__item--hovered,
        .n-dock__item--neighbor {
          transform: none !important;
        }
      }

      @media (forced-colors: active) {
        .n-dock__dot {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NDock {
  protected readonly t = injectNeuralMessages();
  protected readonly canHover = canHover;
  protected readonly current = menuCurrent;
  /** Dock entries with label, icon, active dot, disabled, and command. */
  readonly model = input<readonly NDockItem[]>([]);
  /**
   * Edge orientation controlling layout axis and magnification lift direction.
   */
  readonly position = input<NDockPosition>('bottom');
  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.dock);

  /** Emitted when a dock launcher button is clicked. */
  readonly itemSelect = output<NDockItem>();

  protected readonly hoveredIndex = signal<number | null>(null);

  private readonly injector = inject(Injector);
  protected readonly vertical = computed(
    () => this.position() === 'left' || this.position() === 'right',
  );
  protected readonly focusedItem = signal<NDockItem | null>(null);
  protected readonly tabStop = computed(() =>
    menuTabStop(this.model(), this.focusedItem()),
  );

  protected itemName(item: NDockItem): string {
    const name = item.label || this.t.dockAction;
    return item.badge ? `${name}, ${item.badge}` : name;
  }

  protected isNeighbor(index: number): boolean {
    const hovered = this.hoveredIndex();
    return hovered !== null && Math.abs(hovered - index) === 1;
  }

  protected onKeydown(event: KeyboardEvent): void {
    handleMenuKeydown(event, this.injector);
  }

  protected selectItem(event: Event, item: NDockItem): void {
    if (item.disabled) {
      return;
    }
    item.command?.({ originalEvent: event, item });
    this.itemSelect.emit(item);
  }
}
