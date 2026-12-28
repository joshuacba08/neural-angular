import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';

import { NIcon } from '../icon/icon.component.js';
import type { NIconName } from '../icon/icon.types.js';
import { NExpressiveIdService } from './expressive-ids.js';

/** Single pill action item displayed inside an expanded `<n-fab-menu>`. */
export interface NFabMenuItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: NIconName;
  readonly disabled?: boolean;
}

export type NFabMenuDirection = 'up' | 'down';
export type NFabMenuAlign = 'start' | 'center' | 'end';
export type NFabMenuTone = 'primary' | 'secondary' | 'vibrant';

/**
 * Material 3 Expressive-inspired Floating Action Button (FAB) Menu.
 * Expands a staggered stack of expressive pill actions driven by
 * `--n-spring-spatial-fast`, `--n-spring-spatial-default`, and `--n-spring-effects-fast`.
 * Responds automatically to global or `[nMotionScope]` custom motion schemes.
 */
@Component({
  selector: 'n-fab-menu',
  standalone: true,
  imports: [NIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'n-fab-menu',
    '[class.n-fab-menu--open]': 'open()',
    '[class.n-fab-menu--down]': 'direction() === "down"',
    '[class.n-fab-menu--start]': 'align() === "start"',
    '[class.n-fab-menu--center]': 'align() === "center"',
    '[class.n-fab-menu--vibrant]': 'tone() === "vibrant"',
    '[class.n-fab-menu--secondary]': 'tone() === "secondary"',
    '(keydown.escape)': 'onEscape($event)',
  },
  template: `
    <div
      class="n-fab-menu__items"
      [id]="menuId"
      role="menu"
      [attr.aria-hidden]="open() ? null : 'true'"
    >
      @for (item of items(); track item.id; let i = $index) {
        <button
          type="button"
          class="n-fab-menu__item"
          role="menuitem"
          [disabled]="item.disabled"
          [attr.tabindex]="open() ? 0 : -1"
          [style.--n-fab-stagger]="(items().length - 1 - i) * 32 + 'ms'"
          (click)="selectItem(item)"
        >
          @if (item.icon) {
            <n-icon [name]="item.icon" size="sm" />
          }
          <span class="n-fab-menu__label">{{ item.label }}</span>
        </button>
      }
    </div>

    <button
      #triggerBtn
      type="button"
      class="n-fab-menu__trigger"
      [attr.aria-expanded]="open() ? 'true' : 'false'"
      [attr.aria-controls]="menuId"
      [attr.aria-label]="ariaLabel() || null"
      (click)="toggle()"
    >
      <svg
        class="n-fab-menu__plus"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.4"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  `,
  styles: [
    `
      :host {
        position: relative;
        display: inline-flex;
        flex-direction: column;
        align-items: flex-end;
        gap: var(--n-space-3, 12px);
      }

      :host(.n-fab-menu--down) {
        flex-direction: column-reverse;
      }

      :host(.n-fab-menu--start) {
        align-items: flex-start;
      }

      :host(.n-fab-menu--center) {
        align-items: center;
      }

      .n-fab-menu__items {
        display: flex;
        flex-direction: column;
        align-items: inherit;
        gap: 8px;
        pointer-events: none;
      }

      :host(.n-fab-menu--open) .n-fab-menu__items {
        pointer-events: auto;
      }

      .n-fab-menu__item {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 11px 20px;
        border: 1px solid color-mix(in srgb, var(--n-color-primary, #4285f4) 28%, transparent);
        border-radius: var(--n-radius-full, 9999px);
        background: color-mix(
          in srgb,
          var(--n-color-primary, #4285f4) 22%,
          var(--n-surface-2, #141426)
        );
        color: var(--n-text-1, #ffffff);
        font: 600 14px / 1 var(--n-font-sans, inherit);
        cursor: pointer;
        box-shadow: var(--n-elevation-2, 0 4px 12px rgba(0, 0, 0, 0.35));
        opacity: 0;
        transform: translateY(18px) scale(0.76);
        transform-origin: calc(50% + 50% * var(--n-dir, 1)) bottom;
        transition:
          transform var(--n-duration-spring-default, 500ms)
            var(--n-spring-spatial-default, cubic-bezier(0.34, 1.56, 0.64, 1))
            var(--n-fab-stagger, 0ms),
          opacity var(--n-duration-spring-effects-fast, 180ms)
            var(--n-spring-effects-fast, ease-out)
            var(--n-fab-stagger, 0ms),
          border-radius var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          background-color var(--n-duration-spring-effects-fast, 180ms)
            var(--n-spring-effects-fast, ease-out);
      }

      :host(.n-fab-menu--down) .n-fab-menu__item {
        transform: translateY(-18px) scale(0.76);
        transform-origin: calc(50% + 50% * var(--n-dir, 1)) top;
      }

      :host(.n-fab-menu--start) .n-fab-menu__item {
        transform-origin: calc(50% - 50% * var(--n-dir, 1)) bottom;
      }

      :host(.n-fab-menu--center) .n-fab-menu__item {
        transform-origin: bottom center;
      }

      :host(.n-fab-menu--open) .n-fab-menu__item {
        opacity: 1;
        transform: translateY(0) scale(1);
      }

      .n-fab-menu__item:hover:not(:disabled) {
        background: color-mix(
          in srgb,
          var(--n-color-primary, #4285f4) 32%,
          var(--n-surface-2, #141426)
        );
      }

      .n-fab-menu__item:active:not(:disabled) {
        border-radius: var(--n-radius-md, 12px);
        transform: scale(0.95);
      }

      .n-fab-menu__item:focus-visible {
        outline: none;
        box-shadow: var(--n-focus-ring, 0 0 0 3px rgba(66, 133, 244, 0.5));
      }

      .n-fab-menu__item:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .n-fab-menu__trigger {
        width: 56px;
        height: 56px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: none;
        border-radius: var(--n-radius-lg, 16px);
        background: var(--n-color-primary, #4285f4);
        color: #ffffff;
        cursor: pointer;
        box-shadow: var(--n-elevation-3, 0 8px 24px rgba(0, 0, 0, 0.45));
        transition:
          transform var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          border-radius var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          background-color var(--n-duration-spring-effects-fast, 180ms)
            var(--n-spring-effects-fast, ease-out);
      }

      :host(.n-fab-menu--secondary) .n-fab-menu__trigger {
        background: var(--n-color-secondary, #7b5cf6);
      }

      :host(.n-fab-menu--vibrant) .n-fab-menu__trigger {
        background: var(--n-gradient-primary-secondary, linear-gradient(135deg, #4285f4, #7b5cf6));
      }

      :host(.n-fab-menu--open) .n-fab-menu__trigger {
        border-radius: var(--n-radius-full, 9999px);
        transform: scale(0.94);
      }

      .n-fab-menu__trigger:active {
        transform: scale(0.88);
      }

      .n-fab-menu__trigger:focus-visible {
        outline: none;
        box-shadow: var(--n-focus-ring, 0 0 0 3px rgba(66, 133, 244, 0.5));
      }

      .n-fab-menu__plus {
        width: 24px;
        height: 24px;
        transition: transform var(--n-duration-spring-fast, 340ms)
          var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1));
      }

      :host(.n-fab-menu--open) .n-fab-menu__plus {
        transform: rotate(45deg);
      }

      @media (prefers-reduced-motion: reduce) {
        .n-fab-menu__item,
        .n-fab-menu__trigger,
        .n-fab-menu__plus {
          transition-duration: 0.01ms;
          transition-delay: 0ms;
        }
      }
    `,
  ],
})
export class NFabMenu {
  /** Action items shown as expressive pill buttons when the FAB menu opens. */
  readonly items = input.required<readonly NFabMenuItem[]>();
  /** Two-way bindable open/closed state of the menu. */
  readonly open = model(false);
  /** Stack expansion direction relative to the FAB button (`'up'` or `'down'`). */
  readonly direction = input<NFabMenuDirection>('up');
  /** Horizontal alignment of the expanded pill stack (`'start'`, `'center'`, or `'end'`). */
  readonly align = input<NFabMenuAlign>('end');
  /** Visual color tone of the primary FAB trigger. */
  readonly tone = input<NFabMenuTone>('primary');
  /** Accessible label describing the FAB toggle trigger. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Automatically collapses the menu after selecting an item. Defaults to `true`. */
  readonly closeOnSelect = input(true, { transform: booleanAttribute });

  /** Emits the selected item when a menu pill is activated. */
  readonly itemSelect = output<NFabMenuItem>();

  protected readonly menuId = inject(NExpressiveIdService).next('n-fab-menu');
  private readonly triggerBtn =
    viewChild<ElementRef<HTMLButtonElement>>('triggerBtn');

  /** Toggles the expanded state of the FAB menu. */
  toggle(): void {
    this.open.update((current) => !current);
  }

  protected selectItem(item: NFabMenuItem): void {
    if (item.disabled) return;
    this.itemSelect.emit(item);
    if (this.closeOnSelect()) {
      this.open.set(false);
    }
  }

  protected onEscape(event: Event): void {
    if (!this.open()) return;
    event.stopPropagation();
    this.open.set(false);
    this.triggerBtn()?.nativeElement.focus();
  }
}
