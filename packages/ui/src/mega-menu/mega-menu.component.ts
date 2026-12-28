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
import type { NMegaMenuItem, NMegaMenuOrientation } from './mega-menu.types.js';

/**
 * Navigation bar whose entries open panels with several columns of links.
 */
@Component({
  selector: 'n-mega-menu',
  standalone: true,
  imports: [MenuFlyout, NgTemplateOutlet, NIcon, NBadge],
  host: {
    '(document:pointerdown)': 'closeOutside($event)',
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <nav
      class="n-mega-menu"
      [class.n-mega-menu--vertical]="orientation() === 'vertical'"
      [attr.aria-label]="ariaLabel()"
    >
      <div class="n-mega-menu__start">
        <ng-content select="[nMegaMenuStart]" />
      </div>

      <ul
        class="n-mega-menu__root"
        role="menubar"
        [attr.aria-orientation]="orientation()"
      >
        @for (root of model(); track $index; let idx = $index) {
          <li
            class="n-mega-menu__root-item"
            role="none"
            (pointerenter)="onHover($event, root, idx)"
          >
            @if (root.url && !root.disabled && !root.columns?.length) {
              <a
                class="n-mega-menu__trigger"
                [href]="root.url"
                [attr.target]="root.target || null"
                role="menuitem"
                [attr.tabindex]="root === tabStop() ? 0 : -1"
                (focus)="focusedItem.set(root)"
                (click)="toggleRoot($event, root, idx)"
              >
                <ng-container
                  [ngTemplateOutlet]="rootTpl"
                  [ngTemplateOutletContext]="{ $implicit: root }"
                />
              </a>
            } @else {
              <button
                type="button"
                class="n-mega-menu__trigger"
                [class.n-mega-menu__trigger--open]="activeIndex() === idx"
                [disabled]="root.disabled"
                role="menuitem"
                [attr.tabindex]="root === tabStop() ? 0 : -1"
                (focus)="focusedItem.set(root)"
                [attr.aria-haspopup]="root.columns?.length ? 'menu' : null"
                [attr.aria-expanded]="
                  root.columns?.length ? activeIndex() === idx : null
                "
                (click)="toggleRoot($event, root, idx)"
              >
                <ng-container
                  [ngTemplateOutlet]="rootTpl"
                  [ngTemplateOutletContext]="{ $implicit: root }"
                />
                @if (root.columns?.length) {
                  <n-icon
                    [name]="
                      orientation() === 'vertical'
                        ? 'chevron-right'
                        : 'chevron-down'
                    "
                    size="xs"
                    class="n-mega-menu__caret"
                  />
                }
              </button>
            }

            @if (root.columns?.length && activeIndex() === idx) {
              <div
                class="n-mega-menu__panel"
                [nMenuFlyout]="
                  orientation() === 'vertical' ? 'beside' : 'below'
                "
                role="menu"
                [attr.aria-label]="root.label"
              >
                <div class="n-mega-menu__grid">
                  @for (col of root.columns; track $index) {
                    <div class="n-mega-menu__col">
                      @if (col.label) {
                        <div class="n-mega-menu__col-title">
                          {{ col.label }}
                        </div>
                      }
                      <ul
                        class="n-mega-menu__col-list"
                        role="group"
                        [attr.aria-label]="col.label || null"
                      >
                        @for (child of col.items; track $index) {
                          @if (child.separator) {
                            <li class="n-mega-menu__sep" role="separator"></li>
                          } @else {
                            <li role="none">
                              @if (child.url && !child.disabled) {
                                <a
                                  class="n-mega-menu__link"
                                  [href]="child.url"
                                  [attr.aria-current]="current(child)"
                                  [attr.target]="child.target || null"
                                  [class.n-mega-menu__link--active]="
                                    child.active
                                  "
                                  [class.n-mega-menu__link--danger]="
                                    child.danger
                                  "
                                  role="menuitem"
                                  tabindex="-1"
                                  (click)="activateChild($event, child)"
                                >
                                  <ng-container
                                    [ngTemplateOutlet]="childTpl"
                                    [ngTemplateOutletContext]="{
                                      $implicit: child,
                                    }"
                                  />
                                </a>
                              } @else {
                                <button
                                  type="button"
                                  class="n-mega-menu__link"
                                  [disabled]="child.disabled"
                                  [attr.aria-current]="current(child)"
                                  [class.n-mega-menu__link--active]="
                                    child.active
                                  "
                                  [class.n-mega-menu__link--danger]="
                                    child.danger
                                  "
                                  role="menuitem"
                                  tabindex="-1"
                                  (click)="activateChild($event, child)"
                                >
                                  <ng-container
                                    [ngTemplateOutlet]="childTpl"
                                    [ngTemplateOutletContext]="{
                                      $implicit: child,
                                    }"
                                  />
                                </button>
                              }
                            </li>
                          }
                        }
                      </ul>
                    </div>
                  }
                </div>
              </div>
            }
          </li>
        }
      </ul>

      <div class="n-mega-menu__end">
        <ng-content select="[nMegaMenuEnd]" />
      </div>
    </nav>

    <ng-template #rootTpl let-root>
      @if (root.icon) {
        <n-icon [name]="root.icon" size="xs" />
      }
      <span>{{ root.label }}</span>
      @if (root.badge) {
        <n-badge variant="primary" size="sm">{{ root.badge }}</n-badge>
      }
    </ng-template>

    <ng-template #childTpl let-child>
      @if (child.icon) {
        <n-icon [name]="child.icon" size="xs" />
      }
      <span>{{ child.label }}</span>
      @if (child.badge) {
        <n-badge variant="primary" size="sm">{{ child.badge }}</n-badge>
      }
      @if (child.shortcut) {
        <kbd class="n-mega-menu__shortcut"><bdi dir="ltr">{{ child.shortcut }}</bdi></kbd>
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-mega-menu {
        position: relative;
        display: flex;
        align-items: center;
        gap: var(--n-space-3);
        padding: 8px 12px;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-lg);
        background: var(--n-surface-1);
        color: var(--n-text-1);
      }

      .n-mega-menu--vertical {
        flex-direction: column;
        align-items: stretch;
        width: 240px;
      }

      .n-mega-menu__start:empty,
      .n-mega-menu__end:empty {
        display: none;
      }

      .n-mega-menu__end {
        margin-inline-start: auto;
      }

      .n-mega-menu__root {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
      }

      .n-mega-menu--vertical .n-mega-menu__root {
        flex-direction: column;
        align-items: stretch;
      }

      .n-mega-menu__root-item {
        position: relative;
      }

      .n-mega-menu__trigger {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        width: 100%;
        padding: 8px 12px;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-2);
        font: inherit;
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
        cursor: pointer;
        transition:
          background-color var(--n-transition-fast),
          color var(--n-transition-fast);
        min-height: var(--n-touch-target, auto);
        box-sizing: border-box;
        text-decoration: none;
      }

      .n-mega-menu__trigger--open {
        background: rgb(var(--n-ink) / 0.055);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-mega-menu__trigger:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.055);
          color: var(--n-text-1);
        }
      }

      .n-mega-menu__trigger:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .n-mega-menu__link:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .n-mega-menu__caret {
        margin-inline-start: auto;
        opacity: 0.7;
      }

      .n-mega-menu__panel {
        position: absolute;
        top: calc(100% + 10px);
        inset-inline-start: 0;
        z-index: var(--n-z-overlay, 300);
        box-sizing: border-box;
        min-width: min(474px, calc(100vw - 32px));
        max-width: min(754px, calc(100vw - 32px));
        padding: 16px;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-xl);
        background: var(--n-overlay-panel-bg);
        box-shadow: var(--n-overlay-panel-shadow);
        backdrop-filter: blur(16px);
        animation: n-pop-in 170ms var(--n-ease-decelerate) both;
      }

      .n-mega-menu--vertical .n-mega-menu__panel {
        top: 0;
        inset-inline-start: calc(100% + 10px);
      }

      .n-mega-menu__grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 16px;
      }

      .n-mega-menu__col-title {
        padding: 0 8px 8px;
        color: var(--n-text-3);
        font-size: 11px;
        font-weight: var(--n-font-weight-bold);
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      .n-mega-menu__col-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 2px;
      }

      .n-mega-menu__link {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 7px 8px;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-2);
        font: inherit;
        font-size: var(--n-font-size-13);
        text-align: start;
        text-decoration: none;
        cursor: pointer;
        transition:
          background-color var(--n-transition-fast),
          color var(--n-transition-fast);
        min-height: var(--n-touch-target, auto);
        box-sizing: border-box;
      }

      .n-mega-menu__link--danger {
        color: var(--n-color-danger);
      }

      .n-mega-menu__sep {
        height: 1px;
        margin: 4px 6px;
        background: var(--n-border-1);
      }

      .n-mega-menu__shortcut {
        margin-inline-start: auto;
        padding: 1px 5px;
        border: 1px solid var(--n-border-1);
        border-radius: 4px;
        background: var(--n-surface-2);
        color: var(--n-text-3);
        font-family: var(--n-font-mono);
        font-size: 10px;
      }

      .n-mega-menu__link--active,
      .n-mega-menu__link:focus-visible {
        background: rgb(var(--n-ink) / 0.055);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-mega-menu__link:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.055);
          color: var(--n-text-1);
        }
      }
    `,
  ],
})
export class NMegaMenu implements OnInit {
  protected readonly t = injectNeuralMessages();
  protected readonly current = menuCurrent;
  /** Root triggers with multi-column { label, items } grids. */
  readonly model = input<readonly NMegaMenuItem[]>([]);
  /** Horizontal top bar or vertical rail with side-opening panels. */
  readonly orientation = input<NMegaMenuOrientation>('horizontal');
  /** Optional initially expanded root index. */
  readonly initialOpenIndex = input<number | null>(null);
  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.megaMenu);

  /** Emitted with the link, or the entry without columns, that is activated. */
  readonly itemSelect = output<NMenuItem | NMegaMenuItem>();

  protected readonly activeIndex = signal<number | null>(null);
  private openedByHover = false;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly focusedItem = signal<NMegaMenuItem | null>(null);
  protected readonly tabStop = computed(() =>
    menuTabStop(this.model(), this.focusedItem()),
  );

  ngOnInit(): void {
    const initial = this.initialOpenIndex();
    if (initial !== null) {
      this.activeIndex.set(initial);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    handleMenuKeydown(event, this.injector);
  }

  protected closeOutside(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node | null)) {
      this.activeIndex.set(null);
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !(event.currentTarget as HTMLElement).contains(next)) {
      this.activeIndex.set(null);
    }
  }

  /** With a panel open, the pointer moves to the panel of another entry. */
  protected onHover(event: Event, item: NMegaMenuItem, idx: number): void {
    const open = this.activeIndex();
    if (
      open !== null &&
      open !== idx &&
      item.columns?.length &&
      !item.disabled &&
      canHover(event)
    ) {
      this.activeIndex.set(idx);
      this.openedByHover = true;
    }
  }

  protected toggleRoot(event: Event, item: NMegaMenuItem, idx: number): void {
    if (item.disabled) {
      return;
    }

    if (item.columns?.length) {
      const keep = this.openedByHover && isMouseClick(event);
      this.openedByHover = false;
      this.activeIndex.set(this.activeIndex() === idx && !keep ? null : idx);
      return;
    }

    item.command?.({ originalEvent: event, item });
    this.itemSelect.emit(item);
    this.activeIndex.set(null);
  }

  protected activateChild(event: Event, child: NMenuItem): void {
    if (child.disabled) {
      event.preventDefault();
      return;
    }
    child.command?.({ originalEvent: event, item: child });
    this.itemSelect.emit(child);
    this.activeIndex.set(null);
  }
}
