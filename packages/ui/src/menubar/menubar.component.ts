import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NBadge } from '../badge/badge.component.js';
import { NIcon } from '../icon/icon.component.js';
import { MenuFlyout } from '../menu/menu-flyout.directive.js';
import { canHover, isMouseClick, menuCurrent } from '../menu/menu-item.js';
import { handleMenuKeydown, menuTabStop } from '../menu/menu-keyboard.js';
import type { NMenuItem } from '../menu/menu.types.js';

/**
 * Horizontal app menu with submenus.
 */
@Component({
  selector: 'n-menubar',
  standalone: true,
  imports: [MenuFlyout, NgTemplateOutlet, NIcon, NBadge],
  host: {
    '(document:pointerdown)': 'closeOutside($event)',
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <nav class="n-menubar" [attr.aria-label]="ariaLabel()">
      <div class="n-menubar__start">
        <ng-content select="[nMenubarStart]" />
      </div>

      <ul class="n-menubar__root" role="menubar">
        @for (item of model(); track $index; let idx = $index) {
          @if (item.separator) {
            <li
              class="n-menubar__root-sep"
              role="separator"
              aria-orientation="vertical"
            ></li>
          } @else {
            <li
              class="n-menubar__item"
              role="none"
              (pointerenter)="onHover($event, item, idx)"
            >
              @if (item.url && !item.items?.length && !item.disabled) {
                <a
                  class="n-menubar__trigger"
                  [class.n-menubar__trigger--active]="item.active"
                  [href]="item.url"
                  [attr.aria-current]="current(item)"
                  [attr.target]="item.target || null"
                  role="menuitem"
                  [attr.tabindex]="item === tabStop() ? 0 : -1"
                  (focus)="focusedItem.set(item)"
                  (click)="activate($event, item, idx)"
                >
                  @if (item.icon) {
                    <n-icon [name]="item.icon" size="xs" />
                  }
                  <span>{{ item.label }}</span>
                  @if (item.badge) {
                    <n-badge variant="primary" size="sm">{{
                      item.badge
                    }}</n-badge>
                  }
                  @if (item.shortcut) {
                    <kbd class="n-menubar__shortcut"><bdi dir="ltr">{{ item.shortcut }}</bdi></kbd>
                  }
                </a>
              } @else {
                <button
                  type="button"
                  class="n-menubar__trigger"
                  [class.n-menubar__trigger--active]="
                    item.active || openIndex() === idx
                  "
                  [disabled]="item.disabled"
                  [attr.aria-current]="current(item)"
                  role="menuitem"
                  [attr.tabindex]="item === tabStop() ? 0 : -1"
                  (focus)="focusedItem.set(item)"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="
                    item.items?.length ? openIndex() === idx : null
                  "
                  (click)="activate($event, item, idx)"
                >
                  @if (item.icon) {
                    <n-icon [name]="item.icon" size="xs" />
                  }
                  <span>{{ item.label }}</span>
                  @if (item.badge) {
                    <n-badge variant="primary" size="sm">{{
                      item.badge
                    }}</n-badge>
                  }
                  @if (item.shortcut) {
                    <kbd class="n-menubar__shortcut"><bdi dir="ltr">{{ item.shortcut }}</bdi></kbd>
                  }
                  @if (item.items?.length) {
                    <n-icon
                      name="chevron-down"
                      size="xs"
                      class="n-menubar__caret"
                    />
                  }
                </button>
              }

              @if (item.items?.length && openIndex() === idx) {
                <ul
                  class="n-menubar__dropdown"
                  nMenuFlyout="below"
                  role="menu"
                  [attr.aria-label]="item.label || null"
                >
                  @for (sub of item.items; track $index) {
                    @if (sub.separator) {
                      <li class="n-menubar__sep" role="separator"></li>
                    } @else {
                      <li role="none">
                        @if (sub.url && !sub.disabled) {
                          <a
                            class="n-menubar__subitem"
                            [class.n-menubar__subitem--active]="sub.active"
                            [class.n-menubar__subitem--danger]="sub.danger"
                            [href]="sub.url"
                            [attr.aria-current]="current(sub)"
                            [attr.target]="sub.target || null"
                            role="menuitem"
                            tabindex="-1"
                            (click)="activateChild($event, sub)"
                          >
                            <ng-container
                              [ngTemplateOutlet]="subTpl"
                              [ngTemplateOutletContext]="{ $implicit: sub }"
                            />
                          </a>
                        } @else {
                          <button
                            type="button"
                            class="n-menubar__subitem"
                            [class.n-menubar__subitem--active]="sub.active"
                            [class.n-menubar__subitem--danger]="sub.danger"
                            [disabled]="sub.disabled"
                            [attr.aria-current]="current(sub)"
                            role="menuitem"
                            tabindex="-1"
                            (click)="activateChild($event, sub)"
                          >
                            <ng-container
                              [ngTemplateOutlet]="subTpl"
                              [ngTemplateOutletContext]="{ $implicit: sub }"
                            />
                          </button>
                        }
                      </li>
                    }
                  }
                </ul>
              }
            </li>
          }
        }
      </ul>

      <div class="n-menubar__end">
        <ng-content select="[nMenubarEnd]" />
      </div>
    </nav>

    <ng-template #subTpl let-sub>
      @if (sub.icon) {
        <n-icon [name]="sub.icon" size="xs" />
      }
      <span class="n-menubar__sublabel">{{ sub.label }}</span>
      @if (sub.badge) {
        <n-badge variant="primary" size="sm">{{ sub.badge }}</n-badge>
      }
      @if (sub.shortcut) {
        <kbd class="n-menubar__shortcut"><bdi dir="ltr">{{ sub.shortcut }}</bdi></kbd>
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-menubar {
        position: relative;
        display: flex;
        align-items: center;
        gap: var(--n-space-3);
        padding: 8px 14px;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-lg);
        background: var(--n-surface-1);
        color: var(--n-text-1);
      }

      .n-menubar__start,
      .n-menubar__end {
        display: flex;
        align-items: center;
        gap: var(--n-space-2);
      }

      .n-menubar__start:empty,
      .n-menubar__end:empty {
        display: none;
      }

      .n-menubar__end {
        margin-inline-start: auto;
      }

      .n-menubar__root {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
      }

      .n-menubar__item {
        position: relative;
      }

      .n-menubar__trigger {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 7px 11px;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-2);
        font: inherit;
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-medium);
        text-decoration: none;
        cursor: pointer;
        transition:
          background-color var(--n-transition-fast),
          color var(--n-transition-fast);
        min-height: var(--n-touch-target, auto);
      }

      .n-menubar__trigger--active {
        background: rgb(var(--n-ink) / 0.06);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-menubar__trigger:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.06);
          color: var(--n-text-1);
        }
      }

      .n-menubar__trigger:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .n-menubar__subitem:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .n-menubar__caret {
        opacity: 0.7;
      }

      .n-menubar__dropdown {
        position: absolute;
        top: calc(100% + 8px);
        inset-inline-start: 0;
        z-index: var(--n-z-overlay, 300);
        list-style: none;
        margin: 0;
        padding: 5px;
        min-width: 210px;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-lg);
        background: var(--n-overlay-panel-bg);
        box-shadow: var(--n-overlay-panel-shadow);
        backdrop-filter: blur(14px);
        display: grid;
        gap: 2px;
        animation: n-pop-in 160ms var(--n-ease-decelerate) both;
      }

      .n-menubar__sep {
        height: 1px;
        margin: 4px 6px;
        background: var(--n-border-1);
      }

      .n-menubar__subitem {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 7px 10px;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-2);
        font: inherit;
        font-size: var(--n-font-size-13);
        text-align: start;
        cursor: pointer;
        transition:
          background-color var(--n-transition-fast),
          color var(--n-transition-fast);
        min-height: var(--n-touch-target, auto);
        box-sizing: border-box;
        text-decoration: none;
      }

      .n-menubar__root-sep {
        align-self: stretch;
        width: 1px;
        margin: 6px 4px;
        background: var(--n-border-1);
      }

      .n-menubar__subitem--active,
      .n-menubar__subitem:focus-visible {
        background: rgb(var(--n-ink) / 0.06);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-menubar__subitem:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.06);
          color: var(--n-text-1);
        }
      }

      .n-menubar__subitem--danger {
        color: var(--n-color-danger);
      }

      .n-menubar__sublabel {
        flex: 1;
        white-space: nowrap;
      }

      .n-menubar__shortcut {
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
export class NMenubar implements OnInit {
  protected readonly t = injectNeuralMessages();
  protected readonly current = menuCurrent;
  /** Top-level links and nested dropdown submenu arrays. */
  readonly model = input<readonly NMenuItem[]>([]);
  /** Optional index of an initially open submenu. */
  readonly initialOpenIndex = input<number | null>(null);
  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.menubar);

  /** Emitted when any item or submenu command is activated. */
  readonly itemSelect = output<NMenuItem>();

  protected readonly openIndex = signal<number | null>(null);
  private openedByHover = false;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly focusedItem = signal<NMenuItem | null>(null);
  protected readonly tabStop = computed(() =>
    menuTabStop(this.model(), this.focusedItem()),
  );

  ngOnInit(): void {
    const initial = this.initialOpenIndex();
    if (initial !== null) {
      this.openIndex.set(initial);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    handleMenuKeydown(event, this.injector);
  }

  protected closeOutside(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node | null)) {
      this.openIndex.set(null);
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !(event.currentTarget as HTMLElement).contains(next)) {
      this.openIndex.set(null);
    }
  }

  /** With a panel open, the pointer moves to the panel of another entry. */
  protected onHover(event: Event, item: NMenuItem, idx: number): void {
    const open = this.openIndex();
    if (
      open !== null &&
      open !== idx &&
      item.items?.length &&
      !item.disabled &&
      canHover(event)
    ) {
      this.openIndex.set(idx);
      this.openedByHover = true;
    }
  }

  protected activate(event: Event, item: NMenuItem, idx: number): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }

    if (item.items?.length) {
      const keep = this.openedByHover && isMouseClick(event);
      this.openedByHover = false;
      this.openIndex.set(this.openIndex() === idx && !keep ? null : idx);
      return;
    }

    item.command?.({ originalEvent: event, item });
    this.itemSelect.emit(item);
    this.openIndex.set(null);
  }

  protected activateChild(event: Event, sub: NMenuItem): void {
    if (sub.disabled) {
      event.preventDefault();
      return;
    }
    sub.command?.({ originalEvent: event, item: sub });
    this.itemSelect.emit(sub);
    this.openIndex.set(null);
  }
}
