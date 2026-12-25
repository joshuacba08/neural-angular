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
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { NFlowNode, NFlowQuickAddItem } from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { focusCanvas } from '../../utils/focus.js';

/** Searches the node catalog and inserts a chosen node at the requested graph position. */
@Component({
  selector: 'n-flow-quick-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-quick-add-host',
    'data-nf-nodrag': 'true',
  },
  template: `
    @if (store.quickAddState(); as state) {
      <div
        class="nf-quick-add"
        role="dialog"
        [attr.aria-label]="t.quickAdd"
        [style.left.px]="clampedPos().x"
        [style.top.px]="clampedPos().y"
        (pointerdown)="$event.stopPropagation()"
        (keydown)="onKeyDown($event)"
        (focusout)="onFocusOut($event)"
      >
        <div class="nf-quick-add__head">
          <input
            #search
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            autocomplete="off"
            spellcheck="false"
            [attr.aria-controls]="listId"
            [attr.aria-activedescendant]="
              filteredItems().length > 0 ? optionId(activeIndex()) : null
            "
            class="nf-quick-add__input"
            [placeholder]="placeholder()"
            [value]="query()"
            (input)="onSearch($event)"
            [attr.aria-label]="t.searchNodes"
          />
          <button
            type="button"
            class="nf-quick-add__close"
            (click)="close()"
            [attr.aria-label]="t.closeQuickAdd"
          >
            &times;
          </button>
        </div>

        <div
          class="nf-quick-add__list"
          role="listbox"
          [id]="listId"
          [attr.aria-label]="t.quickAdd"
        >
          @for (item of filteredItems(); track item.id; let idx = $index) {
            <button
              type="button"
              role="option"
              tabindex="-1"
              [id]="optionId(idx)"
              class="nf-quick-add__item"
              [class.nf-quick-add__item--active]="idx === activeIndex()"
              [attr.aria-selected]="idx === activeIndex()"
              (mouseenter)="activeIndex.set(idx)"
              (click)="selectItem(item)"
            >
              <div class="nf-quick-add__item-main">
                <strong class="nf-quick-add__item-label">{{ item.label }}</strong>
                @if (item.subtitle) {
                  <span class="nf-quick-add__item-sub">{{ item.subtitle }}</span>
                }
              </div>
              @if (item.badge || item.category) {
                <span class="nf-quick-add__item-badge">
                  {{ item.badge ?? item.category }}
                </span>
              }
            </button>
          } @empty {
            <div class="nf-quick-add__empty">{{ t.noMatchingNodes }}</div>
          }
        </div>

        <div class="nf-quick-add__foot">
          <span>{{ t.quickAddHint }}</span>
        </div>
      </div>
    }
  `,
})
export class NFlowQuickAddComponent {
  protected readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');

  /** Catalog of node types available for search and insertion. */
  readonly items = input<readonly NFlowQuickAddItem[]>([]);
  /** Hint shown in the empty node search field. */
  readonly placeholder = input(this.t.searchNodesPlaceholder);
  /** Emits the chosen catalog item and the newly created node. */
  readonly nodeSpawned = output<{ item: NFlowQuickAddItem; node: NFlowNode }>();

  protected readonly query = signal('');
  protected readonly activeIndex = signal(0);
  protected readonly listId = `${this.store.instanceId}-quick-add`;

  constructor() {
    inject(DestroyRef).onDestroy(this.store.registerQuickAdd());
    const injector = inject(Injector);
    effect(() => {
      if (!this.store.quickAddState()) {
        return;
      }
      // Every opening starts a new search, also when the store closed the last.
      untracked(() => {
        this.query.set('');
        this.activeIndex.set(0);
      });
      afterNextRender(
        () => this.search()?.nativeElement.focus({ preventScroll: true }),
        { injector },
      );
    });
  }

  protected optionId(index: number): string {
    return `${this.listId}-${index}`;
  }

  protected readonly filteredItems = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.items();
    if (!q) {
      return list;
    }
    return list.filter((item) => {
      const haystack = `${item.label} ${item.subtitle ?? ''} ${item.category ?? ''} ${item.badge ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });
  });

  protected readonly clampedPos = computed(() => {
    const state = this.store.quickAddState();
    if (!state) {
      return { x: 16, y: 16 };
    }
    const size = this.store.containerSize();
    const maxX = Math.max(16, (size.width || 640) - 296);
    const maxY = Math.max(16, (size.height || 440) - 310);
    return {
      x: Math.max(12, Math.min(state.screenPosition.x, maxX)),
      y: Math.max(12, Math.min(state.screenPosition.y, maxY)),
    };
  });

  protected onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.query.set(value);
    this.activeIndex.set(0);
  }

  protected onKeyDown(event: KeyboardEvent): void {
    const items = this.filteredItems();
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (items.length > 0) {
        const step = event.key === 'ArrowDown' ? 1 : -1;
        this.activeIndex.update((i) => (i + step + items.length) % items.length);
        const id = this.optionId(this.activeIndex());
        this.host.nativeElement.ownerDocument
          .getElementById(id)
          ?.scrollIntoView({ block: 'nearest' });
      }
      return;
    }
    // Enter on the close button closes.
    if (event.key === 'Enter' && event.target === this.search()?.nativeElement) {
      event.preventDefault();
      const target = items[this.activeIndex()];
      if (target) {
        this.selectItem(target);
      }
    }
  }

  protected selectItem(item: NFlowQuickAddItem): void {
    focusCanvas(this.host.nativeElement);
    const node = this.store.spawnQuickAddItem(item);
    this.nodeSpawned.emit({ item, node });
  }

  protected close(): void {
    focusCanvas(this.host.nativeElement);
    this.store.closeQuickAdd();
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    const palette = event.currentTarget as HTMLElement;
    if (next && !palette.contains(next)) {
      this.store.closeQuickAdd();
    }
  }
}
