import {
  AfterContentInit,
  afterNextRender,
  APP_ID,
  booleanAttribute,
  Component,
  ContentChildren,
  ElementRef,
  inject,
  InjectionToken,
  input,
  OnDestroy,
  output,
  QueryList,
  signal,
  ViewChild,
} from '@angular/core';

import { matchesQuery } from '../forms/option-groups.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { NCommandPaletteGroup } from './command-palette-group.component.js';
import { NCommandPaletteItem } from './command-palette-item.component.js';
import type { NCommandPaletteItemClickEvent } from './command-palette.types.js';

const COMMAND_PALETTE_IDS = new InjectionToken('Neural command palette IDs', {
  providedIn: 'root',
  factory: () => ({ next: 0 }),
});

/** Searchable list of commands that can be used from the keyboard. */
@Component({
  selector: 'n-command-palette',
  standalone: true,
  imports: [NIcon],
  template: `
    <div class="n-command-palette">
      <div class="n-command-palette__search">
        <n-icon name="search" size="sm" class="n-command-palette__search-icon" />
        <input
          #searchInput
          type="text"
          [placeholder]="placeholder()"
          class="n-command-palette__input"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          [attr.aria-label]="placeholder()"
          [attr.aria-controls]="listId"
          [attr.aria-activedescendant]="activeItemId()"
          (input)="onSearchChange(searchInput.value)"
          (keydown)="onKeyDown($event)"
        />
        <kbd class="n-command-palette__kb">⎋ esc</kbd>
      </div>

      <div
        class="n-command-palette__list"
        role="listbox"
        [id]="listId"
        [attr.aria-label]="placeholder()"
        #listContainer
        (mousedown)="$event.preventDefault()"
        (pointermove)="activateUnderPointer($event)"
      >
        <ng-content />
      </div>
      <div class="n-command-palette__status" role="status">
        @if (empty()) {
          <p class="n-command-palette__empty">{{ emptyText() }}</p>
        }
      </div>

      <div class="n-command-palette__footer">
        <span class="n-command-palette__footer-hint">
          <kbd class="n-command-palette__kb-sm">↑↓</kbd>{{ t.commandNavigate }}
        </span>
        <span class="n-command-palette__footer-hint">
          <kbd class="n-command-palette__kb-sm">↵</kbd>{{ t.commandSelect }}
        </span>
        <span class="n-command-palette__footer-hint">
          <kbd class="n-command-palette__kb-sm">esc</kbd>{{ t.commandClose }}
        </span>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        max-width: 500px;
        width: 100%;
        box-sizing: border-box;
      }

      .n-command-palette {
        border-radius: 16px;
        overflow: hidden;
        border: 1px solid transparent;
        background:
          linear-gradient(var(--n-surface-2), var(--n-surface-2)) padding-box,
          var(--n-gradient-border) border-box;
        box-shadow: var(--n-elevation-5);
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
      }

      .n-command-palette__search {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 13px 16px;
        border-bottom: 1px solid var(--n-border-0);
      }

      .n-command-palette__search-icon {
        flex-shrink: 0;
        color: var(--n-text-3);
      }

      .n-command-palette__input {
        flex: 1;
        min-width: 0;
        height: auto;
        padding: 0;
        background: transparent;
        border: none;
        border-radius: 0;
        box-shadow: none;
        outline: none;
        font-family: var(--n-font-body);
        font-size: 14px;
        color: var(--n-text-1);
        caret-color: var(--n-color-primary);
      }

      .n-command-palette__input:hover:not(:disabled),
      .n-command-palette__input:focus-visible {
        background: transparent;
        border: none;
        box-shadow: none;
      }

      .n-command-palette__kb {
        font-family: var(--n-font-mono);
        font-size: 9.5px;
        padding: 2px 6px;
        border-radius: 5px;
        background: rgb(var(--n-ink) / 0.06);
        border: 1px solid var(--n-border-2);
        color: var(--n-text-3);
        white-space: nowrap;
        flex-shrink: 0;
        line-height: 1;
      }

      .n-command-palette__empty {
        margin: 0;
        padding: 18px 16px 24px;
        color: var(--n-text-3);
        font-size: 13px;
        text-align: center;
      }

      .n-command-palette__list {
        position: relative;
        padding: 5px;
        max-height: 310px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .n-command-palette__footer {
        display: flex;
        gap: 12px;
        padding: 8px 14px;
        border-top: 1px solid var(--n-border-0);
      }

      .n-command-palette__footer-hint {
        font-family: var(--n-font-mono);
        font-size: 9.5px;
        color: var(--n-text-3);
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .n-command-palette__kb-sm {
        font-family: var(--n-font-mono);
        font-size: 9px;
        padding: 1px 5px;
        border-radius: 4px;
        background: rgb(var(--n-ink) / 0.06);
        border: 1px solid var(--n-border-1);
        color: var(--n-text-3);
        line-height: 1;
      }
    `,
  ],
})
export class NCommandPalette implements AfterContentInit, OnDestroy {
  protected readonly t = injectNeuralMessages();
  protected readonly listId = `n-command-palette-${inject(APP_ID)}-${++inject(COMMAND_PALETTE_IDS).next}`;

  /** Search input placeholder text. */
  readonly placeholder = input<string>(this.t.commandPlaceholder);
  /** Text shown when no command matches the search. */
  readonly emptyText = input<string>(this.t.noMatchingItems);
  /** Moves the focus to the search field when the palette appears. */
  readonly autoFocus = input(true, { transform: booleanAttribute });

  /** Emitted with the command that the user runs. */
  readonly selected = output<NCommandPaletteItemClickEvent>();
  /**
   * Emitted when the user asks to close the palette, for example with Escape.
   */
  readonly closed = output<void>();

  @ContentChildren(NCommandPaletteItem, { descendants: true }) items!: QueryList<NCommandPaletteItem>;
  @ContentChildren(NCommandPaletteGroup) groups!: QueryList<NCommandPaletteGroup>;

  @ViewChild('searchInput', { static: true })
  searchInput!: ElementRef<HTMLInputElement>;
  @ViewChild('listContainer', { static: true })
  listContainer!: ElementRef<HTMLElement>;

  protected readonly empty = signal(false);
  private query = '';
  private itemSubscriptions: { unsubscribe(): void }[] = [];

  constructor() {
    afterNextRender(() => {
      if (this.autoFocus()) {
        this.searchInput.nativeElement.focus();
      }
    });
  }

  ngAfterContentInit(): void {
    this.subscribeToItemTriggers();
    this.items.changes.subscribe(() => {
      this.subscribeToItemTriggers();
      this.applySearch();
    });
    this.applySearch();
  }

  ngOnDestroy(): void {
    this.unsubscribeFromItems();
  }

  onSearchChange(query: string): void {
    this.query = query;
    this.applySearch();
    this.setActive(this.getVisibleItems()[0]);
  }

  onKeyDown(event: KeyboardEvent): void {
    // Enter and the arrows belong to the input method while it composes a word.
    if (event.isComposing) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.closed.emit();
      return;
    }

    const items = this.getVisibleItems();
    if (items.length === 0) {
      return;
    }

    const index = items.findIndex((item) => item.active());
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.setActive(items[(index + 1) % items.length]);
        break;

      case 'ArrowUp':
        event.preventDefault();
        this.setActive(items.at(index <= 0 ? -1 : index - 1));
        break;

      case 'Enter':
        event.preventDefault();
        items[index]?.triggerAction();
        break;
    }
  }

  protected activeItemId(): string | null {
    return this.getVisibleItems().find((item) => item.active())?.id ?? null;
  }

  protected activateUnderPointer(event: Event): void {
    const target = event.target as Node;
    const item = this.getVisibleItems().find(({ element }) =>
      element.contains(target),
    );
    if (item && !item.active()) {
      this.setActive(item, false);
    }
  }

  private getVisibleItems(): NCommandPaletteItem[] {
    return this.items ? this.items.filter((item) => item.visible()) : [];
  }

  /** Shows the commands that match, also those that arrive after the search. */
  private applySearch(): void {
    this.items.forEach((item) => {
      item.query.set(this.query);
      item.visible.set(
        [item.label(), item.description() ?? '', item.value()].some((text) =>
          matchesQuery(text, this.query),
        ),
      );
    });
    this.groups.forEach((group) => {
      group.visible.set(group.items.some((item) => item.visible()));
    });

    const visible = this.getVisibleItems();
    this.empty.set(visible.length === 0);
    if (!visible.some((item) => item.active())) {
      this.setActive(visible[0]);
    }
  }

  private setActive(active: NCommandPaletteItem | undefined, scroll = true): void {
    this.items.forEach((item) => item.active.set(item === active));
    if (active && scroll) {
      this.scrollTo(active);
    }
  }

  private subscribeToItemTriggers(): void {
    this.unsubscribeFromItems();
    this.itemSubscriptions = this.items.map((item) =>
      item.trigger.subscribe((event) => this.selected.emit(event)),
    );
  }

  private unsubscribeFromItems(): void {
    this.itemSubscriptions.forEach((sub) => sub.unsubscribe());
    this.itemSubscriptions = [];
  }

  private scrollTo(item: NCommandPaletteItem): void {
    const list = this.listContainer.nativeElement;
    const { offsetTop, offsetHeight } = item.element;
    // The first command also shows the title of its group.
    const top = item === this.getVisibleItems()[0] ? 0 : offsetTop;

    if (top < list.scrollTop) {
      list.scrollTop = top;
    } else if (offsetTop + offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = offsetTop + offsetHeight - list.clientHeight;
    }
  }
}
