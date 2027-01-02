import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';

/** Room between the menu, its button and the sides of the window. */
const MARGIN = 8;

/**
 * @internal Button of the controls that arranges the graph. With several
 * layouts, it opens a menu with them. While one works, it cancels it.
 */
@Component({
  selector: 'n-flow-layout-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nf-layout-menu', '(focusout)': 'onFocusOut($event)' },
  template: `
    <button
      #trigger
      type="button"
      class="nf-controls__btn"
      [class.nf-controls__btn--active]="isOpen() || store.isArranging()"
      [title]="label()"
      [attr.aria-label]="label()"
      [attr.aria-haspopup]="hasMenu() ? 'menu' : null"
      [attr.aria-expanded]="hasMenu() ? isOpen() : null"
      [attr.aria-disabled]="!store.interactive() || null"
      (click)="press()"
      (keydown.arrowdown)="openWithKey($event)"
      (keydown.arrowup)="openWithKey($event)"
    >
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        @if (store.isArranging()) {
          <circle class="nf-layout-menu__turn" cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="24 15" stroke-linecap="round" />
          <rect x="5.75" y="5.75" width="4.5" height="4.5" rx="0.8" fill="currentColor" />
        } @else {
          <rect x="2" y="2.5" width="4" height="3.5" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.3" />
          <rect x="10" y="2.5" width="4" height="3.5" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.3" />
          <rect x="10" y="10" width="4" height="3.5" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.3" />
          <path d="M6 4.25h4M8 4.25v7.5h2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
        }
      </svg>
    </button>
    @if (isOpen()) {
      <div
        #menu
        class="nf-menu"
        popover="manual"
        role="menu"
        tabindex="-1"
        [attr.aria-label]="title()"
        (keydown)="onKeyDown($event)"
      >
        @if (group()) {
          <div class="nf-menu__title" aria-hidden="true">{{ title() }}</div>
        }
        @for (command of commands(); track command.id) {
          <button
            type="button"
            class="nf-menu__item"
            role="menuitem"
            tabindex="-1"
            (pointerenter)="focusItem($event)"
            (click)="run(command.id)"
          >
            <span class="nf-menu__label">{{ command.label }}</span>
          </button>
        }
      </div>
    }
  `,
})
export class NFlowLayoutMenuComponent {
  protected readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');

  private readonly openState = signal(false);
  protected readonly isOpen = computed(
    () => this.openState() && !this.store.isArranging() && this.store.interactive(),
  );
  protected readonly hasMenu = computed(
    () => this.store.layouts().length > 0 && !this.store.isArranging(),
  );
  protected readonly label = computed(() =>
    this.store.isArranging() ? this.t.cancelLayout : this.t.autoLayout,
  );
  protected readonly commands = computed(() => {
    const ids = new Set(this.store.layouts().map(({ id }) => `layout-${id}`));
    return this.store.commands().filter(({ id }) => ids.has(id));
  });

  /** The selected group, which is what it arranges then. */
  protected readonly group = computed(() => {
    const selected = this.store.selectedNodes();
    return selected.length === 1 && this.store.canLayOut(selected[0].id)
      ? selected[0]
      : null;
  });
  protected readonly title = computed(() => {
    const group = this.group();
    return group
      ? this.t.arrangeGroup(this.store.nodeLabel(group.id))
      : this.t.layoutMenu;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const document = this.host.ownerDocument;
      const close = (event: Event) => {
        if (!this.host.contains(event.target as Node)) {
          this.openState.set(false);
        }
      };
      for (const type of ['pointerdown', 'wheel', 'scroll'] as const) {
        document.addEventListener(type, close, { capture: true, passive: true });
        destroyRef.onDestroy(() =>
          document.removeEventListener(type, close, { capture: true }),
        );
      }
    });
  }

  protected press(): void {
    if (!this.store.interactive()) {
      return;
    }
    if (this.store.isArranging()) {
      this.store.cancelLayout();
    } else if (!this.hasMenu()) {
      void this.store.autoLayout();
    } else if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  protected openWithKey(event: Event): void {
    if (this.hasMenu() && this.store.interactive()) {
      event.preventDefault();
      event.stopPropagation();
      this.open();
    }
  }

  private open(): void {
    this.openState.set(true);
    afterNextRender(
      () => {
        const menu = this.menu()?.nativeElement;
        if (!menu) {
          return;
        }
        menu.showPopover?.();
        const button = this.trigger().nativeElement.getBoundingClientRect();
        const { innerWidth, innerHeight } = menu.ownerDocument.defaultView!;
        const { offsetWidth: width, offsetHeight: height } = menu;
        const above = button.top - height - MARGIN;
        const top = above >= MARGIN ? above : button.bottom + MARGIN;
        menu.style.left = `${Math.max(MARGIN, Math.min(button.left, innerWidth - width - MARGIN))}px`;
        menu.style.top = `${Math.max(MARGIN, Math.min(top, innerHeight - height - MARGIN))}px`;
        menu.querySelector('button')?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  private close(): void {
    this.trigger().nativeElement.focus({ preventScroll: true });
    this.openState.set(false);
  }

  protected run(id: string): void {
    const node = this.group();
    this.close();
    this.store.runCommand(id, { node, edge: null, position: null });
  }

  protected focusItem(event: Event): void {
    (event.currentTarget as HTMLElement).focus({ preventScroll: true });
  }

  protected onKeyDown(event: KeyboardEvent): void {
    // The keys are for the menu, not for the toolbar or the selected nodes.
    event.stopPropagation();
    const items = [
      ...this.menu()!.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ];
    const index = items.indexOf(event.target as HTMLElement);
    const next = {
      ArrowDown: index + 1,
      ArrowUp: index < 0 ? -1 : index - 1,
      Home: 0,
      End: -1,
    }[event.key];
    if (next !== undefined) {
      items[(next + items.length) % items.length]?.focus();
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      this.close();
    } else {
      return;
    }
    event.preventDefault();
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.host.contains(next)) {
      this.openState.set(false);
    }
  }
}
