import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import type { NFlowNode, NFlowQuickAddItem } from '@neuralangular/angular-flow/core';

import { NFlowStore } from '../../store/flow.store.js';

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
        aria-label="Insert workflow node"
        [style.left.px]="clampedPos().x"
        [style.top.px]="clampedPos().y"
        (pointerdown)="$event.stopPropagation()"
        (keydown)="onKeyDown($event)"
      >
        <div class="nf-quick-add__head">
          <input
            type="text"
            class="nf-quick-add__input"
            [placeholder]="placeholder()"
            [value]="query()"
            (input)="onSearch($event)"
            aria-label="Search nodes to insert"
            autofocus
          />
          <button
            type="button"
            class="nf-quick-add__close"
            (click)="close()"
            aria-label="Close quick add menu"
          >
            &times;
          </button>
        </div>

        <div class="nf-quick-add__list" role="listbox">
          @for (item of filteredItems(); track item.id; let idx = $index) {
            <button
              type="button"
              role="option"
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
            <div class="nf-quick-add__empty">No matching nodes found.</div>
          }
        </div>

        <div class="nf-quick-add__foot">
          <span>&uarr;&darr; Navigate &middot; Enter Insert &middot; Esc Close</span>
        </div>
      </div>
    }
  `,
})
export class NFlowQuickAddComponent {
  protected readonly store = inject(NFlowStore);

  /** Catalog of node types available for search and insertion. */
  readonly items = input<readonly NFlowQuickAddItem[]>([]);
  /** Hint shown in the empty node search field. */
  readonly placeholder = input('Search nodes (Agent, Tool, Router...)');
  /** Emits the chosen catalog item and the newly created node. */
  readonly nodeSpawned = output<{ item: NFlowQuickAddItem; node: NFlowNode }>();

  protected readonly query = signal('');
  protected readonly activeIndex = signal(0);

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
      this.close();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (items.length > 0) {
        this.activeIndex.update((i) => (i + 1) % items.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (items.length > 0) {
        this.activeIndex.update((i) => (i - 1 + items.length) % items.length);
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const target = items[this.activeIndex()];
      if (target) {
        this.selectItem(target);
      }
    }
  }

  protected selectItem(item: NFlowQuickAddItem): void {
    const node = this.store.spawnQuickAddItem(item);
    this.query.set('');
    this.activeIndex.set(0);
    this.nodeSpawned.emit({ item, node });
  }

  protected close(): void {
    this.query.set('');
    this.activeIndex.set(0);
    this.store.closeQuickAdd();
  }
}
