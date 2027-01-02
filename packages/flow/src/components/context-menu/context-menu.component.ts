import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { shortcutsOf, type NFlowCommand } from '../../commands/commands.js';
import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { focusCanvas } from '../../utils/focus.js';
import { ariaShortcut, formatShortcut } from '../../utils/shortcut.js';

interface MenuItem {
  readonly id: string;
  readonly label: string;
  /** The command that it runs. Without one, it opens a submenu. */
  readonly command?: NFlowCommand;
  readonly items?: readonly MenuItem[];
  /** Whether a line separates it from the one before. */
  readonly separated: boolean;
}

/** Room between the menu and the sides of the window. */
const MARGIN = 8;

/**
 * Shows the commands of a node, of an edge or of the canvas with the right
 * button, a long press, Shift+F10 or the menu key. Add or change commands with
 * the `commands` input of the flow.
 */
@Component({
  selector: 'n-flow-context-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nf-context-menu-host', 'data-nf-nodrag': 'true' },
  template: `
    @if (store.contextMenuState(); as state) {
      <div
        #menu
        class="nf-menu"
        popover="manual"
        role="menu"
        tabindex="-1"
        [attr.aria-label]="t.contextMenu"
        (pointerdown)="$event.stopPropagation()"
        (contextmenu)="$event.preventDefault()"
        (keydown)="onKeyDown($event)"
        (focusout)="onFocusOut($event)"
      >
        @for (item of items(); track item.id) {
          @if (item.separated) {
            <div class="nf-menu__line" role="separator"></div>
          }
          @if (item.items) {
            <div
              class="nf-menu__parent"
              role="none"
              (pointerenter)="onParentEnter($event, item.id)"
              (pointerleave)="onParentLeave($event)"
            >
              <button
                type="button"
                class="nf-menu__item"
                role="menuitem"
                tabindex="-1"
                aria-haspopup="menu"
                [attr.aria-expanded]="openId() === item.id"
                [attr.data-item]="item.id"
                (click)="openSubmenu(item.id)"
              >
                <span class="nf-menu__label">{{ item.label }}</span>
                <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                  <path
                    d="M6 3.5 10.5 8 6 12.5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
              @if (openId() === item.id) {
                <div
                  #submenu
                  class="nf-menu nf-menu--sub"
                  role="menu"
                  [attr.aria-label]="item.label"
                >
                  @for (child of item.items; track child.id) {
                    <button
                      type="button"
                      class="nf-menu__item"
                      role="menuitem"
                      tabindex="-1"
                      [attr.aria-keyshortcuts]="keys(child)"
                      (pointerenter)="focusItem($event)"
                      (click)="run(child)"
                    >
                      <span class="nf-menu__label">{{ child.label }}</span>
                      @if (shortcut(child); as text) {
                        <span class="nf-menu__keys" aria-hidden="true">{{ text }}</span>
                      }
                    </button>
                  }
                </div>
              }
            </div>
          } @else {
            <button
              type="button"
              class="nf-menu__item"
              role="menuitem"
              tabindex="-1"
              [class.nf-menu__item--danger]="item.command?.danger"
              [attr.aria-keyshortcuts]="keys(item)"
              (pointerenter)="focusItem($event); openId.set(null)"
              (click)="run(item)"
            >
              <span class="nf-menu__label">{{ item.label }}</span>
              @if (shortcut(item); as text) {
                <span class="nf-menu__keys" aria-hidden="true">{{ text }}</span>
              }
            </button>
          }
        }
      </div>
    }
  `,
})
export class NFlowContextMenuComponent {
  protected readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');
  private readonly submenu = viewChild<ElementRef<HTMLElement>>('submenu');

  /** Name of the submenu that is open. */
  protected readonly openId = signal<string | null>(null);

  protected readonly items = computed<MenuItem[]>(() => {
    const state = this.store.contextMenuState();
    if (!state) {
      return [];
    }
    const sections = new Map<string, NFlowCommand[]>();
    for (const command of this.store.commands()) {
      if (
        command.menu?.includes(state.target) &&
        (command.enabled?.(this.store, state.context) ?? true)
      ) {
        const name = command.section ?? '';
        sections.set(name, [...(sections.get(name) ?? []), command]);
      }
    }
    return [...sections.values()].flatMap((commands, section) => {
      const list: (MenuItem & { items?: MenuItem[] })[] = [];
      for (const command of commands) {
        const entry = { id: command.id, label: command.label, command };
        const { submenu } = command;
        const parent = submenu && list.find((i) => i.items && i.label === submenu);
        if (parent) {
          parent.items!.push({ ...entry, separated: false });
        } else {
          const separated = section > 0 && list.length === 0;
          list.push(
            submenu
              ? {
                  id: `submenu-${submenu}`,
                  label: submenu,
                  items: [{ ...entry, separated: false }],
                  separated,
                }
              : { ...entry, separated },
          );
        }
      }
      return list;
    });
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(this.store.registerContextMenu());
    effect(() => {
      const state = this.store.contextMenuState();
      if (!state) {
        return;
      }
      untracked(() => this.openId.set(null));
      afterNextRender(() => this.place(state.clientPosition), {
        injector: this.injector,
      });
    });
    afterNextRender(() => {
      const document = this.host.nativeElement.ownerDocument;
      const close = (event: Event) => {
        if (!this.host.nativeElement.contains(event.target as Node)) {
          this.store.closeContextMenu();
        }
      };
      // The capture also sees what the nodes keep for themselves.
      for (const type of ['pointerdown', 'wheel', 'scroll'] as const) {
        document.addEventListener(type, close, { capture: true, passive: true });
        destroyRef.onDestroy(() =>
          document.removeEventListener(type, close, { capture: true }),
        );
      }
    });
  }

  protected shortcut(item: MenuItem): string {
    const [first] = item.command ? shortcutsOf(item.command) : [];
    return first ? formatShortcut(first) : '';
  }

  protected keys(item: MenuItem): string | null {
    const shortcuts = item.command ? shortcutsOf(item.command) : [];
    return shortcuts.map(ariaShortcut).join(' ') || null;
  }

  protected run(item: MenuItem): void {
    const state = this.store.contextMenuState();
    // The focus goes back first, so the command can take it somewhere else.
    this.close();
    if (state) {
      this.store.runCommand(item.id, state.context);
    }
  }

  protected focusItem(event: Event): void {
    (event.currentTarget as HTMLElement).focus({ preventScroll: true });
  }

  protected onParentEnter(event: PointerEvent, id: string): void {
    // A finger opens it with the click that comes next.
    if (event.pointerType !== 'touch') {
      (event.currentTarget as HTMLElement)
        .querySelector('button')
        ?.focus({ preventScroll: true });
      this.openSubmenu(id, false);
    }
  }

  protected onParentLeave(event: PointerEvent): void {
    if (event.pointerType !== 'touch') {
      this.openId.set(null);
    }
  }

  protected openSubmenu(id: string, focus = true): void {
    this.openId.set(id);
    afterNextRender(
      () => {
        const element = this.submenu()?.nativeElement;
        if (!element) {
          return;
        }
        const { innerWidth, innerHeight } = element.ownerDocument.defaultView!;
        const box = element.getBoundingClientRect();
        if (box.right > innerWidth - MARGIN) {
          element.classList.add('nf-menu--start');
        }
        const over =
          element.getBoundingClientRect().bottom - (innerHeight - MARGIN);
        if (getComputedStyle(element).position === 'static') {
          // In a small window it opens inside the menu, which is now taller.
          this.place(this.store.contextMenuState()!.clientPosition, false);
        } else if (over > 0) {
          element.style.translate = `0 ${-over}px`;
        }
        if (focus) {
          element.querySelector('button')?.focus({ preventScroll: true });
        }
      },
      { injector: this.injector },
    );
  }

  private place(at: { x: number; y: number }, focus = true): void {
    const element = this.menu()?.nativeElement;
    if (!element) {
      return;
    }
    if (!element.matches(':popover-open')) {
      element.showPopover?.();
    }
    const { innerWidth, innerHeight } = element.ownerDocument.defaultView!;
    const { width, height } = element.getBoundingClientRect();
    const clamp = (start: number, size: number, room: number) =>
      Math.max(MARGIN, Math.min(start, room - size - MARGIN));
    element.style.left = `${clamp(at.x, width, innerWidth)}px`;
    element.style.top = `${clamp(at.y, height, innerHeight)}px`;
    if (focus) {
      (element.querySelector('button') ?? element).focus({
        preventScroll: true,
      });
    }
  }

  protected onKeyDown(event: KeyboardEvent): void {
    // The keys are for the menu, not for the selected nodes.
    event.stopPropagation();
    const target = event.target as HTMLElement;
    const list = target.closest<HTMLElement>('[role="menu"]')!;
    const submenu = this.submenu()?.nativeElement;
    const inSubmenu = !!submenu && list === submenu;
    const buttons = [
      ...list.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ].filter((button) => button.closest('[role="menu"]') === list);
    const index = buttons.indexOf(target);
    const focus = (at: number) =>
      buttons[(at + buttons.length) % buttons.length]?.focus();

    switch (event.key) {
      case 'ArrowDown':
        focus(index + 1);
        break;
      case 'ArrowUp':
        focus(index < 0 ? -1 : index - 1);
        break;
      case 'Home':
        focus(0);
        break;
      case 'End':
        focus(-1);
        break;
      case 'ArrowRight':
        if (target.dataset['item']) {
          this.openSubmenu(target.dataset['item']);
        }
        break;
      case 'ArrowLeft':
      case 'Escape':
        if (inSubmenu) {
          list.parentElement?.querySelector('button')?.focus();
          this.openId.set(null);
        } else if (event.key === 'Escape') {
          this.close();
        }
        break;
      case 'Tab':
        this.close();
        break;
      default: {
        const letter = event.key.toLowerCase();
        if (letter.length !== 1 || letter === ' ' || event.ctrlKey || event.metaKey) {
          return;
        }
        const from = index + 1;
        const next = [...buttons.slice(from), ...buttons.slice(0, from)].find(
          (button) => button.textContent?.trim().toLowerCase().startsWith(letter),
        );
        next?.focus();
      }
    }
    event.preventDefault();
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.host.nativeElement.contains(next)) {
      this.store.closeContextMenu();
    }
  }

  private close(): void {
    focusCanvas(this.host.nativeElement);
    this.store.closeContextMenu();
  }
}
