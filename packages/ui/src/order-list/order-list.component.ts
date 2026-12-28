import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  ContentChild,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  type CdkDragDrop,
  DragDropModule,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NMatchText } from '../forms/match-text.component.js';
import { matchesQuery } from '../forms/option-groups.js';
import { NIcon } from '../icon/icon.component.js';

/**
 * Template for each item of an `n-order-list`. Receives the item, `index` and
 * `selected`.
 */
@Directive({
  selector: '[nOrderListItem]',
  standalone: true,
})
export class NOrderListItemTemplate {
  /** The template itself. */
  readonly templateRef = inject<TemplateRef<any>>(TemplateRef);
}

/**
 * List that users reorder by dragging, with buttons or with the keyboard. Works
 * with Angular forms.
 */
@Component({
  selector: 'n-order-list',
  standalone: true,
  imports: [CommonModule, DragDropModule, NIcon, NMatchText],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NOrderList),
      multi: true,
    },
  ],
  template: `
    <div
      class="n-order-list"
      [class.n-order-list--disabled]="isDisabled()"
      [class.n-order-list--controls-end]="controlsPosition() === 'end'"
    >
      <div
        class="n-order-list__controls"
        role="toolbar"
        [attr.aria-label]="t.reorderControls"
      >
        <button
          type="button"
          class="n-order-list__btn"
          [title]="t.moveToTop"
          [attr.aria-label]="t.moveSelectedToTop"
          [disabled]="isDisabled()"
          [attr.aria-disabled]="canMoveUp() ? null : 'true'"
          (click)="moveTop()"
        >
          <n-icon
            name="chevrons-left"
            [flipRtl]="false"
            size="xs"
            class="n-ol-rot90"
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          class="n-order-list__btn"
          [title]="t.moveUpHint"
          [attr.aria-label]="t.moveSelectedUp"
          [disabled]="isDisabled()"
          [attr.aria-disabled]="canMoveUp() ? null : 'true'"
          (click)="moveUp()"
        >
          <n-icon name="chevron-up" size="xs" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="n-order-list__btn"
          [title]="t.moveDownHint"
          [attr.aria-label]="t.moveSelectedDown"
          [disabled]="isDisabled()"
          [attr.aria-disabled]="canMoveDown() ? null : 'true'"
          (click)="moveDown()"
        >
          <n-icon name="chevron-down" size="xs" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="n-order-list__btn"
          [title]="t.moveToBottom"
          [attr.aria-label]="t.moveSelectedToBottom"
          [disabled]="isDisabled()"
          [attr.aria-disabled]="canMoveDown() ? null : 'true'"
          (click)="moveBottom()"
        >
          <n-icon
            name="chevrons-right"
            [flipRtl]="false"
            size="xs"
            class="n-ol-rot90"
            aria-hidden="true"
          />
        </button>
        @if (showUndo() && previousSnapshot()) {
          <button
            type="button"
            class="n-order-list__btn n-order-list__btn--undo"
            [title]="t.undoReorder"
            [attr.aria-label]="t.undoReorder"
            [disabled]="isDisabled()"
            (click)="undoLastMove()"
          >
            <n-icon name="rotate-ccw" size="xs" aria-hidden="true" />
          </button>
        }
      </div>

      <div class="n-order-list__panel">
        @if (header() || filter()) {
          <div class="n-order-list__header">
            @if (header()) {
              <div class="n-order-list__header-row">
                <span class="n-order-list__title">{{ header() }}</span>
                <span class="n-order-list__badge">{{
                  currentItems().length
                }}</span>
              </div>
            }
            @if (filter()) {
              <div class="n-order-list__search">
                <n-icon
                  name="search"
                  size="xs"
                  class="n-order-list__search-ico"
                  aria-hidden="true"
                />
                <input
                  #filterInput
                  type="text"
                  class="n-order-list__search-input"
                  [value]="filterQuery()"
                  [placeholder]="filterPlaceholder()"
                  [attr.aria-label]="t.filterItems"
                  (input)="filterQuery.set(filterInput.value)"
                />
              </div>
            }
          </div>
        }

        <div
          #list
          class="n-order-list__list"
          role="listbox"
          [attr.aria-label]="header() || t.orderableList"
          [attr.aria-multiselectable]="multiple() ? 'true' : null"
          cdkDropList
          [cdkDropListDisabled]="
            isDisabled() || !dragDrop() || filterQuery().length > 0
          "
          (cdkDropListDropped)="onDrop($event)"
        >
          @for (item of visibleItems(); track trackItem(item, $index)) {
            @let selected = isSelected(item);
            @let fullIdx = indexOfItem(item);
            <div
              class="n-order-list__item"
              role="option"
              [attr.tabindex]="item === tabStop() ? 0 : -1"
              [class.n-order-list__item--selected]="selected"
              [attr.aria-selected]="selected"
              cdkDrag
              [cdkDragStartDelay]="dragDelay"
              (focus)="focusedItem.set(item)"
              [cdkDragDisabled]="
                isDisabled() || !dragDrop() || filterQuery().length > 0
              "
              (click)="toggleSelect(item, $event)"
              (keydown)="onItemKeydown($event, item)"
            >
              @if (showRankIndex()) {
                <span class="n-order-list__rank">{{
                  formatRank(fullIdx)
                }}</span>
              }

              <div class="n-order-list__item-body">
                @if (itemTemplate) {
                  <ng-container
                    *ngTemplateOutlet="
                      itemTemplate.templateRef;
                      context: {
                        $implicit: item,
                        index: fullIdx,
                        selected: selected,
                      }
                    "
                  />
                } @else {
                  <span class="n-order-list__item-label"
                    ><n-match-text
                      [text]="itemLabel(item)"
                      [query]="filterQuery()"
                  /></span>
                }
              </div>

              @if (dragDrop() && filterQuery().length === 0) {
                <span class="n-order-list__grip" aria-hidden="true">⋮⋮</span>
              }
            </div>
          } @empty {
            <div class="n-order-list__empty">{{ t.noItemsMatchFilter }}</div>
          }
        </div>
      </div>

      <span class="n-order-list__sr-only" aria-live="polite" role="status">
        {{ liveAnnouncement() }}
      </span>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-order-list {
        display: flex;
        align-items: stretch;
        gap: 12px;
        width: 100%;
        box-sizing: border-box;
      }

      .n-order-list--controls-end {
        flex-direction: row-reverse;
      }

      .n-order-list--disabled {
        opacity: 0.56;
      }

      .n-order-list__controls {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 6px;
        flex-shrink: 0;
      }

      .n-order-list__btn {
        width: 34px;
        height: 34px;
        border-radius: var(--n-radius-sm);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
        color: var(--n-text-2);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition:
          background 140ms ease,
          color 140ms ease,
          border-color 140ms ease;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .n-order-list__btn:hover:not(:disabled, [aria-disabled='true']) {
          background: color-mix(in srgb, var(--n-color-primary) 14%, transparent);
          border-color: var(--n-color-primary);
          color: var(--n-text-1);
        }
      }

      .n-order-list__btn:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      .n-order-list__btn:disabled,
      .n-order-list__btn[aria-disabled='true'] {
        opacity: 0.35;
        cursor: not-allowed;
      }

      .n-order-list__btn--undo {
        margin-top: 6px;
        border-color: color-mix(in srgb, var(--n-color-secondary) 40%, transparent);
        color: var(--n-color-primary-bright);
      }

      .n-ol-rot90 {
        transform: rotate(90deg);
      }

      .n-order-list__panel {
        flex: 1;
        min-width: 0;
        border-radius: var(--n-radius-lg);
        border: 1px solid var(--n-field-border);
        background: var(--n-surface-2);
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }

      .n-order-list__header {
        padding: 12px 14px;
        border-bottom: 1px solid var(--n-border-0);
        background: var(--n-surface-3);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .n-order-list__header-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .n-order-list__title {
        font-size: 13px;
        font-weight: 600;
        color: var(--n-text-1);
      }

      .n-order-list__badge {
        font-family: var(--n-font-mono);
        font-size: 11px;
        padding: 2px 7px;
        border-radius: var(--n-radius-full, 999px);
        background: var(--n-surface-2);
        border: 1px solid var(--n-border-1);
        color: var(--n-text-3);
      }

      .n-order-list__search {
        position: relative;
      }

      .n-order-list__search-ico {
        position: absolute;
        inset-inline-start: 10px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--n-text-3);
        pointer-events: none;
      }

      .n-order-list__search-input {
        width: 100%;
        height: 32px;
        padding: 0;
        padding-inline: 30px 10px;
        border-radius: var(--n-radius-sm);
        border: 1px solid var(--n-field-border);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        font-size: 12.5px;
        outline: none;
        box-sizing: border-box;
      }

      .n-order-list__search-input:focus {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-order-list__list {
        max-height: 290px;
        overflow-y: auto;
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .n-order-list__item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 12px;
        border-radius: var(--n-radius-md);
        border: 1px solid transparent;
        background: var(--n-surface-1);
        color: var(--n-text-2);
        font-size: 13px;
        cursor: pointer;
        user-select: none;
        transition:
          background 120ms ease,
          border-color 120ms ease,
          color 120ms ease;
        min-height: var(--n-touch-target, auto);
        box-sizing: border-box;
      }

      @media (hover: hover) {
        .n-order-list__item:hover {
          background: color-mix(in srgb, var(--n-color-primary) 8%, transparent);
          color: var(--n-text-1);
        }
      }

      .n-order-list__item:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      .n-order-list__item.cdk-drag-placeholder {
        opacity: 0.3;
      }

      .n-order-list__item.cdk-drag-preview {
        box-shadow: var(--n-elevation-3);
      }

      .n-order-list__item.cdk-drag-animating,
      .cdk-drop-list-dragging
        .n-order-list__item:not(.cdk-drag-placeholder) {
        transition: transform 200ms cubic-bezier(0, 0, 0.2, 1);
      }

      .n-order-list__item--selected {
        background: color-mix(in srgb, var(--n-color-secondary) 16%, transparent);
        border-color: color-mix(in srgb, var(--n-color-secondary) 38%, transparent);
        color: var(--n-text-1);
      }

      .n-order-list__rank {
        font-family: var(--n-font-mono);
        font-size: 11px;
        font-weight: 700;
        color: var(--n-color-primary-bright);
        min-width: 22px;
      }

      .n-order-list__item-body {
        flex: 1;
        min-width: 0;
      }

      .n-order-list__item-label {
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-order-list__grip {
        color: var(--n-text-4);
        font-size: 12px;
        letter-spacing: -1px;
        cursor: grab;
      }

      .n-order-list__empty {
        padding: 20px;
        text-align: center;
        font-size: 12.5px;
        color: var(--n-text-3);
      }

      .n-order-list__sr-only {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `,
  ],
})
export class NOrderList<T = any> implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** Panel heading with live item count badge. */
  readonly header = input('');
  /** Display property for object items. */
  readonly field = input<string>('label');
  /** Property that identifies each item when items are objects. */
  readonly dataKey = input<string>('id');
  /** Enables CDK Drag & Drop reordering. */
  readonly dragDrop = input(true, { transform: booleanAttribute });
  /** Shows live search input inside header. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Text shown in the empty filter field. */
  readonly filterPlaceholder = input(this.t.filterItemsPlaceholder);
  /** Allows selecting several items: with Ctrl or Cmd, Space or a tap. */
  readonly multiple = input(true, { transform: booleanAttribute });
  /** Displays zero-padded 01..N execution order indices. */
  readonly showRankIndex = input(true, { transform: booleanAttribute });
  /** Reveals one-click undo button after any move. */
  readonly showUndo = input(true, { transform: booleanAttribute });
  /** Side of the list where the move buttons appear. */
  readonly controlsPosition = input<'start' | 'end'>('start');
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Ordered array of items (also CVA-bound). */
  readonly value = model<T[]>([]);
  /** Emitted with the items in their new order. */
  readonly reorder = output<T[]>();
  /** Selected items. */
  readonly selection = model<T[]>([]);

  @ContentChild(NOrderListItemTemplate) itemTemplate?: NOrderListItemTemplate;

  private readonly formValue = signal<T[] | undefined>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly filterQuery = signal('');
  protected readonly previousSnapshot = signal<T[] | null>(null);
  protected readonly liveAnnouncement = signal('');
  protected readonly focusedItem = signal<T | null>(null);
  /** On a phone, a long press drags and a quick one scrolls the list. */
  protected readonly dragDelay = { touch: 250, mouse: 0 };
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly injector = inject(Injector);

  private onChange: (value: T[]) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );

  protected readonly currentItems = computed<T[]>(
    () => this.formValue() ?? this.value(),
  );

  protected readonly visibleItems = computed<T[]>(() => {
    const q = this.filterQuery().trim();
    const list = this.currentItems();
    if (!q) {
      return list;
    }
    return list.filter((item) => matchesQuery(this.itemLabel(item), q));
  });

  /** The only item in the tab order. The arrow keys reach the others. */
  protected readonly tabStop = computed<T | undefined>(() => {
    const items = this.visibleItems();
    const focused = this.focusedItem();
    return focused !== null && items.includes(focused)
      ? focused
      : (items.find((item) => this.isSelected(item)) ?? items[0]);
  });

  protected readonly canMoveUp = computed(() => {
    const sel = new Set(this.selection());
    const items = this.currentItems();
    return items.some(
      (item, index) => index > 0 && sel.has(item) && !sel.has(items[index - 1]),
    );
  });

  protected readonly canMoveDown = computed(() => {
    const sel = new Set(this.selection());
    const items = this.currentItems();
    return items.some(
      (item, index) =>
        index < items.length - 1 && sel.has(item) && !sel.has(items[index + 1]),
    );
  });

  writeValue(value: T[] | null): void {
    this.formValue.set(Array.isArray(value) ? [...value] : []);
  }

  registerOnChange(fn: (value: T[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  protected trackItem(item: T, index: number): unknown {
    if (item && typeof item === 'object' && this.dataKey() in (item as any)) {
      return (item as any)[this.dataKey()];
    }
    return index;
  }

  protected itemLabel(item: T): string {
    if (item && typeof item === 'object') {
      const val = (item as any)[this.field()];
      if (val !== undefined) {
        return String(val);
      }
    }
    return String(item ?? '');
  }

  protected formatRank(index: number): string {
    return String(index + 1).padStart(2, '0');
  }

  protected indexOfItem(item: T): number {
    return this.currentItems().indexOf(item);
  }

  protected isSelected(item: T): boolean {
    return this.selection().includes(item);
  }

  protected toggleSelect(item: T, event: MouseEvent | KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }
    const multi =
      this.multiple() &&
      (event.ctrlKey ||
        event.metaKey ||
        // The Space key and a tap have no other way to add an item.
        event.type === 'keydown' ||
        (event as PointerEvent).pointerType === 'touch' ||
        this.selection().includes(item));
    let next: T[];
    if (multi) {
      next = this.isSelected(item)
        ? this.selection().filter((i) => i !== item)
        : [...this.selection(), item];
    } else {
      next = [item];
    }
    this.selection.set(next);
    this.onTouched();
  }

  protected onItemKeydown(event: KeyboardEvent, item: T): void {
    if (this.isDisabled()) {
      return;
    }
    if (event.altKey && event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.isSelected(item)) {
        this.selection.set([item]);
      }
      this.moveUp();
    } else if (event.altKey && event.key === 'ArrowDown') {
      event.preventDefault();
      if (!this.isSelected(item)) {
        this.selection.set([item]);
      }
      this.moveDown();
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      this.toggleSelect(item, event);
    } else if (!event.altKey && !event.ctrlKey && !event.metaKey) {
      const items = this.visibleItems();
      const index = items.indexOf(item);
      const next = {
        ArrowUp: index - 1,
        ArrowDown: index + 1,
        Home: 0,
        End: items.length - 1,
      }[event.key];
      if (next !== undefined) {
        event.preventDefault();
        this.focusItem(items[next]);
      }
    }
  }

  private focusItem(item: T | undefined): void {
    const index = item === undefined ? -1 : this.visibleItems().indexOf(item);
    this.list()
      .nativeElement.querySelectorAll<HTMLElement>('[role="option"]')
      [index]?.focus();
  }

  protected onDrop(event: CdkDragDrop<T[]>): void {
    if (this.isDisabled() || event.previousIndex === event.currentIndex) {
      return;
    }
    const next = [...this.currentItems()];
    moveItemInArray(next, event.previousIndex, event.currentIndex);
    this.commitOrder(
      next,
      this.t.movedToPosition(
        this.itemLabel(next[event.currentIndex]),
        event.currentIndex + 1,
        next.length,
      ),
    );
  }

  /** Moves the selected items one position up. */
  moveUp(): void {
    const items = [...this.currentItems()];
    const sel = new Set(this.selection());
    if (sel.size === 0) return;
    let movedItem: T | null = null;
    let movedTo = -1;
    for (let i = 1; i < items.length; i++) {
      if (sel.has(items[i]) && !sel.has(items[i - 1])) {
        [items[i - 1], items[i]] = [items[i], items[i - 1]];
        movedItem = items[i - 1];
        movedTo = i;
      }
    }
    if (movedItem) {
      this.commitOrder(
        items,
        this.t.movedToPosition(
          this.itemLabel(movedItem),
          movedTo,
          items.length,
        ),
      );
    }
  }

  /** Moves the selected items one position down. */
  moveDown(): void {
    const items = [...this.currentItems()];
    const sel = new Set(this.selection());
    if (sel.size === 0) return;
    let movedItem: T | null = null;
    let movedTo = -1;
    for (let i = items.length - 2; i >= 0; i--) {
      if (sel.has(items[i]) && !sel.has(items[i + 1])) {
        [items[i + 1], items[i]] = [items[i], items[i + 1]];
        movedItem = items[i + 1];
        movedTo = i + 2;
      }
    }
    if (movedItem) {
      this.commitOrder(
        items,
        this.t.movedToPosition(
          this.itemLabel(movedItem),
          movedTo,
          items.length,
        ),
      );
    }
  }

  /** Moves the selected items to the top. */
  moveTop(): void {
    const items = [...this.currentItems()];
    const sel = new Set(this.selection());
    if (!this.canMoveUp()) return;
    const next = [
      ...items.filter((i) => sel.has(i)),
      ...items.filter((i) => !sel.has(i)),
    ];
    this.commitOrder(next, this.t.movedToTop(sel.size));
  }

  /** Moves the selected items to the bottom. */
  moveBottom(): void {
    const items = [...this.currentItems()];
    const sel = new Set(this.selection());
    if (!this.canMoveDown()) return;
    const next = [
      ...items.filter((i) => !sel.has(i)),
      ...items.filter((i) => sel.has(i)),
    ];
    this.commitOrder(next, this.t.movedToBottom(sel.size));
  }

  /** Reverts the last move. */
  undoLastMove(): void {
    const snap = this.previousSnapshot();
    if (!snap) return;
    this.commitOrder(snap, this.t.reorderReverted);
    this.previousSnapshot.set(null);
  }

  private commitOrder(next: T[], announcement: string): void {
    // An element that moves in the page loses the focus.
    const list = this.list().nativeElement;
    const focused = this.focusedItem();
    if (
      focused !== null &&
      list.contains(list.ownerDocument.activeElement)
    ) {
      afterNextRender(() => this.focusItem(focused), {
        injector: this.injector,
      });
    }
    this.previousSnapshot.set([...this.currentItems()]);
    if (this.formValue() !== undefined) {
      this.formValue.set(next);
      this.onChange(next);
    }
    this.value.set(next);
    this.reorder.emit(next);
    this.liveAnnouncement.set(announcement);
  }
}
