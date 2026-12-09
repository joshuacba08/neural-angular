import {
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

@Component({
  selector: 'n-pick-list',
  standalone: true,
  imports: [CommonModule, DragDropModule, NIcon],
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
        <div class="nn-pl-hdr" *ngIf="sourceHeader">{{ sourceHeader }}</div>

        <div
          class="nn-pl-list"
          cdkDropList
          [cdkDropListData]="lists.source"
          (cdkDropListDropped)="drop($event)"
          style="min-height: 100px;"
        >
          <button
            *ngFor="let item of lists.source"
            type="button"
            class="nn-pl-item"
            [class.on]="item.selected"
            [attr.aria-pressed]="!!item.selected"
            [disabled]="formDisabled()"
            (click)="toggleSelection(item)"
            cdkDrag
          >
            <!-- Custom Drag Preview -->
            <div class="cdk-drag-preview" *cdkDragPreview>
              <ng-container
                *ngTemplateOutlet="itemContent; context: { $implicit: item }"
              ></ng-container>
            </div>
            <ng-container
              *ngTemplateOutlet="itemContent; context: { $implicit: item }"
            ></ng-container>
          </button>
        </div>
      </div>

      <!-- Controls -->
      <div class="nn-pl-controls">
        <button
          type="button"
          class="nn-pl-btn"
          title="Move →"
          aria-label="Move selected to target"
          [disabled]="formDisabled()"
          (click)="moveSelectedToTarget()"
        >
          <n-icon name="chevron-right" size="xs"></n-icon>
        </button>
        <button
          type="button"
          class="nn-pl-btn"
          title="Move all →"
          aria-label="Move all to target"
          [disabled]="formDisabled()"
          (click)="moveAllToTarget()"
        >
          <n-icon name="chevrons-right" size="xs"></n-icon>
        </button>
        <button
          type="button"
          class="nn-pl-btn"
          title="← Move back"
          aria-label="Move selected to source"
          [disabled]="formDisabled()"
          (click)="moveSelectedToSource()"
        >
          <n-icon name="chevron-left" size="xs"></n-icon>
        </button>
        <button
          type="button"
          class="nn-pl-btn"
          title="← Move all"
          aria-label="Move all to source"
          [disabled]="formDisabled()"
          (click)="moveAllToSource()"
        >
          <n-icon name="chevrons-left" size="xs"></n-icon>
        </button>
      </div>

      <!-- Target Panel -->
      <div class="nn-pl-panel">
        <div class="nn-pl-hdr" *ngIf="targetHeader">{{ targetHeader }}</div>

        <div
          class="nn-pl-list"
          cdkDropList
          [cdkDropListData]="lists.target"
          (cdkDropListDropped)="drop($event)"
          style="min-height: 100px;"
        >
          <button
            *ngFor="let item of lists.target"
            type="button"
            class="nn-pl-item"
            [class.on]="item.selected"
            [attr.aria-pressed]="!!item.selected"
            [disabled]="formDisabled()"
            (click)="toggleSelection(item)"
            cdkDrag
          >
            <div class="cdk-drag-preview" *cdkDragPreview>
              <ng-container
                *ngTemplateOutlet="itemContent; context: { $implicit: item }"
              ></ng-container>
            </div>
            <ng-container
              *ngTemplateOutlet="itemContent; context: { $implicit: item }"
            ></ng-container>
          </button>
        </div>
      </div>
    </div>

    <!-- Reusable Template for Items -->
    <ng-template #itemContent let-item>
      <span
        *ngIf="item.icon"
        [style]="item.iconStyle || 'color:var(--nn-t3)'"
        style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:12px;height:12px"
      >
        <n-icon [name]="item.icon" size="xs" style="width:100%;height:100%">
        </n-icon>
      </span>
      <span>{{ item.label }}</span>
    </ng-template>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .nn-pick-list-wrapper {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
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
      border-radius: var(--nn-r-md, 12px);
      border: 1px solid var(--nn-b1, rgba(255,255,255,.08));
      background: var(--nn-surface-2, #141426);
      overflow: hidden;
      min-width: 160px;
    }
    .nn-pl-hdr {
      padding: 7px 12px;
      background: var(--nn-surface-3, #1c1c36);
      border-bottom: 1px solid var(--nn-b0, rgba(255,255,255,.04));
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: .08em;
      text-transform: uppercase;
      color: var(--nn-t3, rgba(255,255,255,.38));
    }
    .nn-pl-list {
      display: flex;
      flex-direction: column;
    }
    .nn-pl-item {
      border: 0;
      background: transparent;
      font-family: inherit;
      text-align: start;
      padding: 8px 12px;
      font-size: 12.5px;
      color: var(--nn-t2, rgba(255,255,255,.64));
      cursor: pointer;
      transition: background 120ms;
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1px solid var(--nn-b0, rgba(255,255,255,.04));
    }
    .nn-pl-item:last-child {
      border-bottom: none;
    }
    .nn-pl-item:hover:not(:disabled) {
      background: rgba(255,255,255,.04);
    }
    .nn-pl-item.on {
      background: rgba(66,133,244,.1);
      color: var(--nn-blue-bright, #669DF6);
    }
    .nn-pl-btn {
      width: 30px;
      height: 30px;
      border-radius: var(--nn-r-sm, 8px);
      background: var(--nn-surface-3, #1c1c36);
      border: 1px solid var(--nn-b2, rgba(255,255,255,.16));
      color: var(--nn-t2, rgba(255,255,255,.64));
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 130ms;
      padding: 0;
    }
    .nn-pl-btn:hover:not(:disabled) {
      background: var(--nn-blue-10, rgba(66,133,244,.1));
      border-color: rgba(66,133,244,.3);
      color: var(--nn-blue-bright, #669DF6);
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
    .cdk-drag-preview {
      box-sizing: border-box;
      border-radius: 6px;
      box-shadow: var(--nn-elev-3, var(--n-elevation-3));
      background: var(--nn-surface-3);
      padding: 6px 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--nn-t1);
    }
    .cdk-drag-placeholder {
      opacity: 0.3;
      border: 1px dashed var(--nn-b2);
    }
    .cdk-drag-animating {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }
    .nn-pl-list.cdk-drop-list-dragging .nn-pl-item:not(.cdk-drag-placeholder) {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }
  `],
})
export class NPickList<T = any> implements ControlValueAccessor {
  @Input() source: NPickListItem<T>[] = [];
  @Input() target: NPickListItem<T>[] = [];

  @Input() sourceHeader = 'Available';
  @Input() targetHeader = 'Queue';

  @Output() sourceChange = new EventEmitter<NPickListItem<T>[]>();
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

  moveAllToTarget() {
    this.move('source', 'target', false);
  }

  moveSelectedToSource() {
    this.move('target', 'source', true);
  }

  moveAllToSource() {
    this.move('target', 'source', false);
  }

  drop(event: CdkDragDrop<NPickListItem<T>[]>) {
    if (this.formDisabled()) {
      return;
    }
    if (event.previousContainer === event.container) {
      moveItemInArray(
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
    } else {
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
    }
    this.commit(this.currentLists());

    // CDK can move the dragged element out of the list before emitting the drop.
    const host = this.host.nativeElement;
    if (!host.contains(host.ownerDocument.activeElement)) {
      this.onTouched();
    }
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
      : lists[from];
    if (selectedOnly && moving.length === 0) {
      return;
    }
    const remaining = selectedOnly
      ? lists[from].filter((item) => !moving.includes(item))
      : [];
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
