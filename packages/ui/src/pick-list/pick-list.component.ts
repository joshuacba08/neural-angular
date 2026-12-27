import {
  booleanAttribute,
  Component,
  Input,
  Output,
  EventEmitter,
  ViewEncapsulation,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ElementRef,
  forwardRef,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NMatchText } from '../forms/match-text.component.js';
import { matchesQuery } from '../forms/option-groups.js';
import { NIcon } from '../icon/icon.component.js';

export interface NPickListItem<T = any> {
  label: string;
  icon?: string;
  iconStyle?: string;
  data?: T;
  selected?: boolean;
}

export interface NPickListValue<T = any> {
  source: NPickListItem<T>[];
  target: NPickListItem<T>[];
}

/**
 * Moves items between an available list and a selected list. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-pick-list',
  standalone: true,
  imports: [CommonModule, DragDropModule, NIcon, NMatchText],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NPickList),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    @let lists = currentLists();
    <div
      class="nn-pick-list-wrapper"
      cdkDropListGroup
      [cdkDropListGroupDisabled]="formDisabled()"
    >
      <!-- Source Panel -->
      <div class="nn-pl-panel">
        @if (sourceHeader) {
          <div class="nn-pl-hdr">
            <span>{{ sourceHeader }}</span>
            <span class="nn-pl-count">{{ lists.source.length }}</span>
          </div>
        }
        @if (filter) {
          <div class="nn-pl-filter">
            <input
              type="text"
              class="nn-pl-filter-input"
              [value]="sourceFilter()"
              [placeholder]="sourceFilterPlaceholder"
              [attr.aria-label]="t.filterSource"
              (input)="sourceFilter.set($any($event.target).value)"
            />
          </div>
        }

        <div
          class="nn-pl-list"
          cdkDropList
          [cdkDropListData]="lists.source"
          (cdkDropListDropped)="drop($event)"
        >
          @for (item of filteredSource(lists.source); track item) {
            <button
              type="button"
              class="nn-pl-item"
              [class.on]="item.selected"
              [attr.aria-pressed]="!!item.selected"
              [disabled]="formDisabled()"
              (click)="toggleSelection(item)"
              (dblclick)="quickTransferToTarget(item)"
              cdkDrag
              [cdkDragStartDelay]="dragDelay"
            >
              <!-- Custom Drag Preview -->
              <div class="nn-pl-preview" *cdkDragPreview>
                <ng-container
                  *ngTemplateOutlet="itemContent; context: { $implicit: item }"
                ></ng-container>
              </div>
              <ng-container
                *ngTemplateOutlet="itemContent; context: { $implicit: item, query: sourceFilter() }"
              ></ng-container>
            </button>
          } @empty {
            @if (sourceFilter().trim()) {
              <p class="nn-pl-empty">{{ t.noItemsMatchFilter }}</p>
            }
          }
        </div>
      </div>

      <!-- Controls -->
      <div class="nn-pl-controls">
        <button
          type="button"
          class="nn-pl-btn"
          [title]="t.move + ' →'"
          [attr.aria-label]="t.moveSelectedToTarget"
          [disabled]="formDisabled()"
          (click)="moveSelectedToTarget()"
        >
          <n-icon name="chevron-right" size="xs"></n-icon>
        </button>
        <button
          type="button"
          class="nn-pl-btn"
          [title]="t.moveAll + ' →'"
          [attr.aria-label]="t.moveAllToTarget"
          [disabled]="formDisabled()"
          (click)="moveAllToTarget()"
        >
          <n-icon name="chevrons-right" size="xs"></n-icon>
        </button>
        <button
          type="button"
          class="nn-pl-btn"
          [title]="'← ' + t.moveBack"
          [attr.aria-label]="t.moveSelectedToSource"
          [disabled]="formDisabled()"
          (click)="moveSelectedToSource()"
        >
          <n-icon name="chevron-left" size="xs"></n-icon>
        </button>
        <button
          type="button"
          class="nn-pl-btn"
          [title]="'← ' + t.moveAll"
          [attr.aria-label]="t.moveAllToSource"
          [disabled]="formDisabled()"
          (click)="moveAllToSource()"
        >
          <n-icon name="chevrons-left" size="xs"></n-icon>
        </button>
      </div>

      <!-- Target Panel -->
      <div class="nn-pl-panel">
        @if (targetHeader) {
          <div class="nn-pl-hdr">
            <span>{{ targetHeader }}</span>
            <span class="nn-pl-count">{{ lists.target.length }}</span>
          </div>
        }
        @if (filter) {
          <div class="nn-pl-filter">
            <input
              type="text"
              class="nn-pl-filter-input"
              [value]="targetFilter()"
              [placeholder]="targetFilterPlaceholder"
              [attr.aria-label]="t.filterTarget"
              (input)="targetFilter.set($any($event.target).value)"
            />
          </div>
        }

        <div
          class="nn-pl-list"
          cdkDropList
          [cdkDropListData]="lists.target"
          (cdkDropListDropped)="drop($event)"
        >
          @for (item of filteredTarget(lists.target); track item) {
            <button
              type="button"
              class="nn-pl-item"
              [class.on]="item.selected"
              [attr.aria-pressed]="!!item.selected"
              [disabled]="formDisabled()"
              (click)="toggleSelection(item)"
              (dblclick)="quickTransferToSource(item)"
              cdkDrag
              [cdkDragStartDelay]="dragDelay"
            >
              <div class="nn-pl-preview" *cdkDragPreview>
                <ng-container
                  *ngTemplateOutlet="itemContent; context: { $implicit: item }"
                ></ng-container>
              </div>
              <ng-container
                *ngTemplateOutlet="itemContent; context: { $implicit: item, query: targetFilter() }"
              ></ng-container>
            </button>
          } @empty {
            @if (targetFilter().trim()) {
              <p class="nn-pl-empty">{{ t.noItemsMatchFilter }}</p>
            }
          }
        </div>
      </div>
      <span class="nn-pl-status" role="status">{{ announcement() }}</span>
    </div>

    <!-- Reusable Template for Items -->
    <ng-template #itemContent let-item let-query="query">
      @if (item.icon) {
        <span
          [style]="item.iconStyle || 'color:var(--n-text-3)'"
          style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:12px;height:12px"
        >
          <n-icon [name]="item.icon" size="xs" style="width:100%;height:100%">
          </n-icon>
        </span>
      }
      <span><n-match-text [text]="item.label" [query]="query ?? ''" /></span>
    </ng-template>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .nn-pick-list-wrapper {
      position: relative;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      gap: 10px;
      align-items: center;
      max-width: 540px;
    }
    .nn-pl-controls {
      display: flex;
      flex-direction: column;
      gap: 6px;
      align-items: center;
    }
    .nn-pl-panel {
      border-radius: var(--n-radius-md, 12px);
      border: 1px solid var(--n-border-1);
      background: var(--n-surface-2);
      overflow: hidden;
      min-width: 0;
    }
    .nn-pl-hdr {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 7px 12px;
      background: var(--n-surface-3);
      border-bottom: 1px solid var(--n-border-0);
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: .08em;
      text-transform: uppercase;
      color: var(--n-text-3);
    }
    .nn-pl-count {
      font-family: var(--n-font-mono);
      font-size: 10px;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgb(var(--n-ink) / 0.06);
      color: var(--n-text-2);
    }
    .nn-pl-filter {
      padding: 6px 8px;
      border-bottom: 1px solid var(--n-border-0);
    }
    /* Two classes, so that the global input styles do not win. */
    .nn-pl-filter .nn-pl-filter-input {
      width: 100%;
      height: 28px;
      min-height: var(--n-touch-target, auto);
      padding: 0 8px;
      border-radius: 6px;
      border: 1px solid var(--n-field-border);
      background: var(--n-field-bg);
      color: var(--n-text-1);
      font: inherit;
      font-size: 12px;
      outline: none;
      box-sizing: border-box;
    }
    .nn-pl-filter .nn-pl-filter-input:focus {
      border-color: var(--n-field-border-focus);
      box-shadow: var(--n-focus-ring);
    }
    .nn-pl-list {
      display: flex;
      flex-direction: column;
      min-height: 100px;
      max-height: var(--n-pick-list-max-height, 320px);
      overflow-y: auto;
    }
    .nn-pl-empty {
      margin: auto;
      padding: 12px;
      color: var(--n-text-3);
      font-size: 12.5px;
      text-align: center;
    }
    .nn-pl-status {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .nn-pl-item {
      border: 0;
      background: transparent;
      font-family: inherit;
      text-align: start;
      padding: 8px 12px;
      font-size: 12.5px;
      color: var(--n-text-2);
      cursor: pointer;
      transition: background 120ms;
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1px solid var(--n-border-0);
      min-height: var(--n-touch-target, auto);
      box-sizing: border-box;
      flex-shrink: 0;
      overflow-wrap: anywhere;
    }
    .nn-pl-item:last-child {
      border-bottom: none;
    }
    @media (hover: hover) {
      .nn-pl-item:hover:not(:disabled) {
        background: rgb(var(--n-ink) / 0.04);
      }
    }
    .nn-pl-item.on {
      background: var(--n-color-primary-alpha-10, rgba(66,133,244,.1));
      color: var(--n-color-primary-bright);
    }
    .nn-pl-btn {
      width: 30px;
      height: 30px;
      border-radius: var(--n-radius-sm, 8px);
      background: var(--n-surface-3);
      border: 1px solid var(--n-border-2);
      color: var(--n-text-2);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 130ms;
      padding: 0;
      min-width: var(--n-touch-target, auto);
      min-height: var(--n-touch-target, auto);
    }
    @media (hover: hover) {
      .nn-pl-btn:hover:not(:disabled) {
        background: var(--n-color-primary-alpha-10, rgba(66,133,244,.1));
        border-color: color-mix(in srgb, var(--n-color-primary) 35%, transparent);
        color: var(--n-color-primary-bright);
      }
    }
    .nn-pl-item:focus-visible,
    .nn-pl-btn:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: -2px;
    }
    .nn-pl-item:disabled,
    .nn-pl-btn:disabled {
      opacity: 0.58;
      cursor: not-allowed;
    }
    .nn-pl-preview {
      box-sizing: border-box;
      border-radius: 6px;
      box-shadow: var(--n-elevation-3);
      background: var(--n-surface-3);
      padding: 6px 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--n-text-1);
    }
    .nn-pl-item.cdk-drag-placeholder {
      opacity: 0.3;
      border: 1px dashed var(--n-border-2);
    }
    .nn-pl-item.cdk-drag-animating,
    .nn-pl-preview.cdk-drag-animating {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }
    .nn-pl-list.cdk-drop-list-dragging .nn-pl-item:not(.cdk-drag-placeholder) {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }
    /* On a phone, one list goes below the other. */
    @media (max-width: 480px) {
      .nn-pick-list-wrapper {
        grid-template-columns: minmax(0, 1fr);
      }
      .nn-pl-controls {
        flex-direction: row;
        justify-content: center;
      }
      .nn-pl-btn n-icon {
        transform: rotate(calc(90deg * var(--n-dir, 1)));
      }
    }
  `],
})
export class NPickList<T = any> implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** Array of items available for selection. */
  @Input() source: NPickListItem<T>[] = [];
  /** Array of items that have been selected. */
  @Input() target: NPickListItem<T>[] = [];

  /** Header text for the source panel. */
  @Input() sourceHeader = this.t.availableItems;
  /** Header text for the target panel. */
  @Input() targetHeader = this.t.chosenItems;
  /** Enables independent live search filters on both panels. */
  @Input({ transform: booleanAttribute }) filter = false;
  /** Text shown in the empty filter field of the available list. */
  @Input() sourceFilterPlaceholder = this.t.filterAvailable;
  /** Text shown in the empty filter field of the selected list. */
  @Input() targetFilterPlaceholder = this.t.filterSelected;

  protected readonly sourceFilter = signal('');
  protected readonly targetFilter = signal('');
  protected readonly announcement = signal('');
  /** On a phone, a long press drags and a quick one scrolls the list. */
  protected readonly dragDelay = { touch: 250, mouse: 0 };

  protected filteredSource(list: NPickListItem<T>[]): NPickListItem<T>[] {
    const q = this.sourceFilter().trim();
    return q ? list.filter((i) => matchesQuery(i.label, q)) : list;
  }

  protected filteredTarget(list: NPickListItem<T>[]): NPickListItem<T>[] {
    const q = this.targetFilter().trim();
    return q ? list.filter((i) => matchesQuery(i.label, q)) : list;
  }

  protected quickTransferToTarget(item: NPickListItem<T>): void {
    if (this.formDisabled()) return;
    item.selected = true;
    this.moveSelectedToTarget();
  }

  protected quickTransferToSource(item: NPickListItem<T>): void {
    if (this.formDisabled()) return;
    item.selected = true;
    this.moveSelectedToSource();
  }

  /** Emitted with the available items after a move. */
  @Output() sourceChange = new EventEmitter<NPickListItem<T>[]>();
  /** Emitted with the selected items after a move. */
  @Output() targetChange = new EventEmitter<NPickListItem<T>[]>();

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formLists = signal<NPickListValue<T> | undefined>(undefined);
  protected readonly formDisabled = signal(false);
  private onChange: (value: NPickListValue<T>) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: NPickListValue<T> | null | undefined): void {
    this.formLists.set(this.copyLists(value));
  }

  registerOnChange(onChange: (value: NPickListValue<T>) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  protected currentLists(): NPickListValue<T> {
    return this.formLists() ?? { source: this.source, target: this.target };
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.onTouched();
    }
  }

  toggleSelection(item: NPickListItem<T>) {
    if (this.formDisabled()) {
      return;
    }
    item.selected = !item.selected;
    this.cdr.markForCheck();
  }

  moveSelectedToTarget() {
    this.move('source', 'target', true);
  }

  /** Moves the available items that the filter shows. */
  moveAllToTarget() {
    this.move('source', 'target', false);
  }

  moveSelectedToSource() {
    this.move('target', 'source', true);
  }

  /** Moves the chosen items that the filter shows. */
  moveAllToSource() {
    this.move('target', 'source', false);
  }

  drop(event: CdkDragDrop<NPickListItem<T>[]>) {
    if (this.formDisabled()) {
      return;
    }
    const lists = this.currentLists();
    const from = event.previousContainer.data;
    const to = event.container.data;
    // CDK indexes count rendered items only, so map them to the full lists.
    const visibleFrom = this.visibleItems(from, lists);
    const visibleTo = this.visibleItems(to, lists);
    const fromIndex = from.indexOf(visibleFrom[event.previousIndex]);

    if (event.previousContainer === event.container) {
      moveItemInArray(
        to,
        fromIndex,
        to.indexOf(visibleTo[event.currentIndex]),
      );
    } else {
      const next = visibleTo[event.currentIndex];
      const last = visibleTo[visibleTo.length - 1];
      const toIndex = next
        ? to.indexOf(next)
        : last
          ? to.indexOf(last) + 1
          : to.length;
      transferArrayItem(from, to, fromIndex, toIndex);
    }
    this.commit(lists);

    // CDK can move the dragged element out of the list before emitting the drop.
    const host = this.host.nativeElement;
    if (!host.contains(host.ownerDocument.activeElement)) {
      this.onTouched();
    }
  }

  private visibleItems(
    list: NPickListItem<T>[],
    lists: NPickListValue<T>,
  ): NPickListItem<T>[] {
    return list === lists.source
      ? this.filteredSource(list)
      : this.filteredTarget(list);
  }

  private move(
    from: keyof NPickListValue<T>,
    to: keyof NPickListValue<T>,
    selectedOnly: boolean,
  ): void {
    if (this.formDisabled()) {
      return;
    }
    const lists = this.currentLists();
    const moving = selectedOnly
      ? lists[from].filter((item) => item.selected)
      : this.visibleItems(lists[from], lists);
    if (moving.length === 0) {
      return;
    }
    const remaining = lists[from].filter((item) => !moving.includes(item));
    this.announcement.set(
      this.t.movedToList(
        moving.length,
        to === 'target' ? this.targetHeader : this.sourceHeader,
      ),
    );
    moving.forEach((item) => {
      item.selected = false;
    });
    this.commit({
      ...lists,
      [from]: remaining,
      [to]: [...lists[to], ...moving],
    });
  }

  private commit(lists: NPickListValue<T>): void {
    if (this.formLists() !== undefined) {
      this.formLists.set(lists);
      this.onChange(this.copyLists(lists));
    } else {
      this.source = lists.source;
      this.target = lists.target;
    }
    this.sourceChange.emit(lists.source);
    this.targetChange.emit(lists.target);
    this.cdr.markForCheck();
  }

  private copyLists(
    value: NPickListValue<T> | null | undefined,
  ): NPickListValue<T> {
    return {
      source: Array.isArray(value?.source)
        ? value.source.map((item) => ({ ...item }))
        : [],
      target: Array.isArray(value?.target)
        ? value.target.map((item) => ({ ...item }))
        : [],
    };
  }
}
