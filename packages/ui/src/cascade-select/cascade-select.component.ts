import {
  afterNextRender,
  APP_ID,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  HostListener,
  inject,
  InjectionToken,
  Injector,
  input,
  model,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { NRequiredMark } from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type {
  NCascadeOption,
  NCascadeSelectChange,
} from './cascade-select.types.js';

const CASCADE_SELECT_IDS = new InjectionToken('Neural cascade select IDs', {
  providedIn: 'root',
  factory: () => ({ next: 0 }),
});

/**
 * Selects a value from nested options, one column per level. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-cascade-select',
  standalone: true,
  imports: [NIcon, NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NCascadeSelect),
      multi: true,
    },
  ],
  template: `
    <div
      class="n-cascade"
      [class.n-cascade--open]="isOpen()"
      [class.n-cascade--disabled]="isDisabled()"
      [class.n-cascade--invalid]="!!error()"
      [class.n-cascade--sm]="size() === 'sm'"
      [class.n-cascade--lg]="size() === 'lg'"
    >
      @if (label()) {
        <label class="n-cascade__label" [for]="triggerId">
          {{ label() }}@if (required()) {<n-required-mark />}
        </label>
      }

      <button
        type="button"
        class="n-cascade__trigger"
        role="combobox"
        [id]="triggerId"
        [disabled]="isDisabled()"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-haspopup]="'tree'"
        [attr.aria-controls]="isOpen() ? panelId : null"
        [attr.aria-required]="required() ? 'true' : null"
        [attr.aria-invalid]="error() ? 'true' : null"
        [attr.aria-describedby]="hint() || error() ? messageId : null"
        (click)="toggleOpen()"
        (keydown)="onTriggerKeydown($event)"
      >
        <span
          class="n-cascade__value"
          [class.n-cascade__value--placeholder]="!selectedLabel()"
        >
          {{ selectedLabel() || placeholder() }}
        </span>

        <span class="n-cascade__actions">
          @if (clearable() && hasValue() && !isDisabled()) {
            <span
              class="n-cascade__clear"
              role="button"
              tabindex="-1"
              [attr.aria-label]="t.clearSelection"
              (click)="clear($event)"
            >
              <n-icon name="x" size="xs" aria-hidden="true" />
            </span>
          }
          <n-icon
            name="chevron-down"
            size="sm"
            class="n-cascade__chevron"
            aria-hidden="true"
          />
        </span>
      </button>

      @if (isOpen()) {
        <div
          class="n-cascade__panel"
          [id]="panelId"
          role="tree"
          [attr.aria-label]="label() || placeholder() || t.cascadingOptions"
          (keydown)="onPanelKeydown($event)"
        >
          @for (level of levels(); track levelIndex; let levelIndex = $index) {
            <div class="n-cascade__column" role="group">
              @for (item of level; track item.label + '-' + $index) {
                @let hasKids = hasChildren(item);
                @let expanded = isExpandedAt(levelIndex, item);
                @let selected = !hasKids && isLeafSelected(item);
                <button
                  type="button"
                  class="n-cascade__option"
                  role="treeitem"
                  tabindex="-1"
                  [attr.aria-level]="levelIndex + 1"
                  [class.n-cascade__option--active]="expanded"
                  [class.n-cascade__option--selected]="selected"
                  [class.n-cascade__option--disabled]="!!item.disabled"
                  [disabled]="!!item.disabled"
                  [attr.aria-expanded]="hasKids ? expanded : null"
                  [attr.aria-selected]="selected"
                  (mouseenter)="onOptionHover(levelIndex, item)"
                  (click)="onOptionClick(levelIndex, item)"
                >
                  <span class="n-cascade__option-main">
                    @if (item.icon) {
                      <n-icon
                        [name]="item.icon"
                        size="sm"
                        class="n-cascade__option-ico"
                        aria-hidden="true"
                      />
                    }
                    <span class="n-cascade__option-label">{{ item.label }}</span>
                  </span>

                  @if (hasKids) {
                    <n-icon
                      name="chevron-right"
                      size="xs"
                      class="n-cascade__branch-ico"
                      aria-hidden="true"
                    />
                  } @else if (selected) {
                    <n-icon
                      name="check"
                      size="xs"
                      class="n-cascade__check-ico"
                      aria-hidden="true"
                    />
                  }
                </button>
              }
            </div>
          }
        </div>
      }

      @if (error() || hint()) {
        <div
          class="n-cascade__message"
          [class.n-cascade__message--error]="!!error()"
          [id]="messageId"
        >
          {{ error() || hint() }}
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        position: relative;
      }

      .n-cascade {
        position: relative;
        width: 100%;
      }

      .n-cascade__label {
        display: block;
        margin-bottom: var(--n-space-2, 8px);
        color: var(--n-text-2);
        font-size: var(--n-font-size-14, 0.875rem);
        font-weight: var(--n-font-weight-semibold, 600);
      }

      .n-cascade__trigger {
        width: 100%;
        min-height: 44px;
        padding: 0 12px 0 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        font-size: var(--n-font-size-14, 0.875rem);
        text-align: left;
        cursor: pointer;
        outline: none;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      .n-cascade--sm .n-cascade__trigger {
        min-height: 36px;
        padding: 0 10px 0 12px;
        font-size: var(--n-font-size-13, 0.8125rem);
      }

      .n-cascade--lg .n-cascade__trigger {
        min-height: 50px;
        padding: 0 14px 0 16px;
        font-size: var(--n-font-size-15, 0.9375rem);
      }

      @media (hover: hover) {
        .n-cascade__trigger:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-cascade__trigger:focus-visible,
      .n-cascade--open .n-cascade__trigger {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-cascade--invalid .n-cascade__trigger {
        border-color: var(--n-color-danger);
      }

      .n-cascade--disabled .n-cascade__trigger {
        opacity: 0.56;
        cursor: not-allowed;
      }

      .n-cascade__value {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-cascade__value--placeholder {
        color: var(--n-text-3);
      }

      .n-cascade__actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
        color: var(--n-text-3);
      }

      .n-cascade__clear {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        border-radius: var(--n-radius-full, 999px);
        color: var(--n-text-3);
        transition: background var(--n-transition-fast), color var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-cascade__clear:hover {
          background: var(--n-surface-4);
          color: var(--n-text-1);
        }
      }

      .n-cascade__chevron {
        transition: transform 160ms ease;
      }

      .n-cascade--open .n-cascade__chevron {
        transform: rotate(180deg);
      }

      .n-cascade__panel {
        position: absolute;
        top: calc(100% + 6px);
        left: 0;
        z-index: var(--n-z-dropdown, 30);
        display: flex;
        align-items: stretch;
        max-width: min(92vw, 680px);
        overflow-x: auto;
        border-radius: var(--n-radius-lg);
        background:
          linear-gradient(var(--n-surface-2), var(--n-surface-2)) padding-box,
          var(--n-gradient-border-primary, var(--n-gradient-border)) border-box;
        border: 1px solid transparent;
        box-shadow: var(--n-elevation-4, 0 14px 36px rgba(0, 0, 0, 0.55));
      }

      .n-cascade__column {
        min-width: 184px;
        max-height: 260px;
        overflow-y: auto;
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        box-sizing: border-box;
      }

      .n-cascade__column + .n-cascade__column {
        border-left: 1px solid var(--n-border-0);
        background: var(--n-surface-1);
      }

      .n-cascade__option {
        width: 100%;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-2);
        font: inherit;
        font-size: 13px;
        padding: 8px 10px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        cursor: pointer;
        text-align: left;
        transition: background 120ms ease, color 120ms ease;
        min-height: var(--n-touch-target, auto);
      }

      .n-cascade__option--active {
        background: rgba(66, 133, 244, 0.12);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-cascade__option:hover:not(:disabled) {
          background: rgba(66, 133, 244, 0.12);
          color: var(--n-text-1);
        }
      }

      .n-cascade__option--selected {
        background: rgba(123, 92, 246, 0.16);
        color: var(--n-color-primary-bright);
        font-weight: 600;
      }

      .n-cascade__option--disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .n-cascade__option-main {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }

      .n-cascade__option-label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-cascade__option-ico,
      .n-cascade__branch-ico {
        color: var(--n-text-3);
        flex-shrink: 0;
      }

      .n-cascade__check-ico {
        color: var(--n-color-primary-bright);
        flex-shrink: 0;
      }

      .n-cascade__message {
        margin-top: 6px;
        font-size: var(--n-font-size-12, 0.75rem);
        color: var(--n-text-3);
      }

      .n-cascade__message--error {
        color: var(--n-color-danger);
      }
    `,
  ],
})
export class NCascadeSelect<T = unknown> implements OnInit, ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Nested tree of cascade options. */
  readonly options = input<readonly NCascadeOption<T>[]>([]);
  /** Field label. */
  readonly label = input('');
  /** Placeholder when no leaf is selected. */
  readonly placeholder = input(this.t.selectOption);
  /** Trigger height density. */
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Shows inline clear action when a value is selected. */
  readonly clearable = input(true, { transform: booleanAttribute });
  /** Displays full ancestor breadcrumb path in trigger. */
  readonly showPath = input(true, { transform: booleanAttribute });
  /** Text between the levels of the displayed path. */
  readonly pathSeparator = input(' / ');
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  /** Opens the panel on first render. */
  readonly defaultOpen = input(false, { transform: booleanAttribute });

  /** Value of the selected leaf option. */
  readonly value = model<T | null>(null);
  /** Emits leaf value, option, and full ancestor path. */
  readonly selectionChange = output<NCascadeSelectChange<T> | null>();

  protected readonly triggerId = `n-cascade-${inject(APP_ID)}-${++inject(CASCADE_SELECT_IDS).next}`;
  protected readonly panelId = `${this.triggerId}-panel`;
  protected readonly messageId = `${this.triggerId}-msg`;

  private readonly injector = inject(Injector);
  private readonly formDisabled = signal(false);
  private readonly formValue = signal<T | null | undefined>(undefined);
  readonly isOpen = signal(false);
  readonly expandedPath = signal<readonly NCascadeOption<T>[]>([]);

  private onChange: (value: T | null) => void = () => {};
  private onTouched: () => void = () => {};
  private initializedDefaultOpen = false;

  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );

  protected readonly currentValue = computed<T | null>(() => {
    const fv = this.formValue();
    return fv !== undefined ? fv : this.value();
  });

  protected readonly hasValue = computed(
    () => this.currentValue() !== null && this.currentValue() !== undefined,
  );

  protected readonly selectedPath = computed<readonly NCascadeOption<T>[]>(() => {
    const val = this.currentValue();
    if (val === null || val === undefined) {
      return [];
    }
    return this.findPathByValue(this.options(), val) ?? [];
  });

  protected readonly selectedLabel = computed(() => {
    const path = this.selectedPath();
    if (path.length === 0) {
      return '';
    }
    return this.showPath()
      ? path.map((node) => node.label).join(this.pathSeparator())
      : path[path.length - 1].label;
  });

  protected readonly levels = computed<(readonly NCascadeOption<T>[])[]>(() => {
    const cols: (readonly NCascadeOption<T>[])[] = [this.options()];
    for (const node of this.expandedPath()) {
      if (node.children && node.children.length > 0) {
        cols.push(node.children);
      } else {
        break;
      }
    }
    return cols;
  });

  ngOnInit(): void {
    if (this.defaultOpen() && !this.initializedDefaultOpen) {
      this.initializedDefaultOpen = true;
      this.openPanel();
    }
  }

  writeValue(value: T | null): void {
    this.formValue.set(value ?? null);
  }

  registerOnChange(fn: (value: T | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
    if (disabled) {
      this.isOpen.set(false);
    }
  }

  toggleOpen(): void {
    if (this.isDisabled()) {
      return;
    }
    if (this.isOpen()) {
      this.closePanel();
    } else {
      this.openPanel();
    }
  }

  openPanel(): void {
    if (this.isDisabled()) {
      return;
    }
    const existing = this.selectedPath();
    if (existing.length > 1) {
      this.expandedPath.set(existing.slice(0, -1));
    } else if (
      this.expandedPath().length === 0 &&
      this.options().length > 0 &&
      this.hasChildren(this.options()[0])
    ) {
      this.expandedPath.set([this.options()[0]]);
    }
    this.isOpen.set(true);
  }

  closePanel(): void {
    // Closing removes the focused option, so return focus to the trigger first.
    const panel = this.host.nativeElement.querySelector('.n-cascade__panel');
    if (panel?.contains(panel.ownerDocument.activeElement)) {
      this.host.nativeElement
        .querySelector<HTMLElement>('.n-cascade__trigger')
        ?.focus();
    }
    this.isOpen.set(false);
    this.onTouched();
  }

  clear(event: MouseEvent): void {
    event.stopPropagation();
    if (this.isDisabled()) {
      return;
    }
    if (this.formValue() !== undefined) {
      this.formValue.set(null);
      this.onChange(null);
    }
    this.value.set(null);
    this.selectionChange.emit(null);
    this.expandedPath.set([]);
  }

  protected hasChildren(item: NCascadeOption<T>): boolean {
    return Array.isArray(item.children) && item.children.length > 0;
  }

  protected isExpandedAt(levelIndex: number, item: NCascadeOption<T>): boolean {
    return this.expandedPath()[levelIndex] === item;
  }

  protected isLeafSelected(item: NCascadeOption<T>): boolean {
    const val = this.currentValue();
    return val !== null && val !== undefined && this.optionValue(item) === val;
  }

  protected onOptionHover(levelIndex: number, item: NCascadeOption<T>): void {
    if (item.disabled) {
      return;
    }
    if (this.hasChildren(item)) {
      const next = this.expandedPath().slice(0, levelIndex);
      next[levelIndex] = item;
      this.expandedPath.set(next);
    }
  }

  protected onOptionClick(levelIndex: number, item: NCascadeOption<T>): void {
    if (item.disabled) {
      return;
    }
    const nextPath = this.expandedPath().slice(0, levelIndex);
    nextPath[levelIndex] = item;

    if (this.hasChildren(item)) {
      this.expandedPath.set(nextPath);
      return;
    }

    const leafValue = this.optionValue(item);
    if (this.formValue() !== undefined) {
      this.formValue.set(leafValue);
      this.onChange(leafValue);
    }
    this.value.set(leafValue);
    this.selectionChange.emit({
      value: leafValue,
      option: item,
      path: nextPath,
    });
    this.closePanel();
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }
    if (event.key === 'Escape' && this.isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      this.closePanel();
    } else if (
      event.key === 'ArrowDown' ||
      ((event.key === 'Enter' || event.key === ' ') && !this.isOpen())
    ) {
      event.preventDefault();
      this.openPanel();
      const path = this.selectedPath();
      const level = Math.max(0, path.length - 1);
      this.focusOption(level, path[level]);
    }
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    const option = (event.target as HTMLElement).closest('[role="treeitem"]');
    const columns = this.columns();
    const level = columns.findIndex((column) =>
      column.some((entry) => entry === option),
    );
    if (level < 0) {
      return;
    }
    const enabled = columns[level].filter((entry) => !entry.disabled);
    const index = enabled.findIndex((entry) => entry === option);

    switch (event.key) {
      case 'ArrowDown':
        enabled[(index + 1) % enabled.length].focus();
        break;
      case 'ArrowUp':
        enabled[(index - 1 + enabled.length) % enabled.length].focus();
        break;
      case 'Home':
        enabled[0].focus();
        break;
      case 'End':
        enabled[enabled.length - 1].focus();
        break;
      case 'ArrowRight': {
        const item = this.levels()[level][columns[level].indexOf(enabled[index])];
        if (this.hasChildren(item)) {
          this.onOptionHover(level, item);
          this.focusOption(level + 1);
        }
        break;
      }
      case 'ArrowLeft':
        if (level > 0) {
          this.focusOption(level - 1, this.expandedPath()[level - 1]);
        }
        break;
      case 'Escape':
        this.closePanel();
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  @HostListener('focusout', ['$event'])
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (this.isOpen() && next && !this.host.nativeElement.contains(next)) {
      this.closePanel();
    }
  }

  private columns(): HTMLButtonElement[][] {
    return Array.from(
      this.host.nativeElement.querySelectorAll('.n-cascade__column'),
      (column) =>
        Array.from(column.querySelectorAll<HTMLButtonElement>('[role="treeitem"]')),
    );
  }

  private focusOption(level: number, item?: NCascadeOption<T>): void {
    afterNextRender(
      () => {
        const column = this.columns()[level] ?? [];
        const index = item ? (this.levels()[level]?.indexOf(item) ?? -1) : -1;
        (column[index] ?? column.find((entry) => !entry.disabled))?.focus();
      },
      { injector: this.injector },
    );
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (
      this.isOpen() &&
      !this.host.nativeElement.contains(event.target as Node | null)
    ) {
      this.closePanel();
    }
  }

  private optionValue(item: NCascadeOption<T>): T {
    return (item.value !== undefined ? item.value : item.label) as T;
  }

  private findPathByValue(
    nodes: readonly NCascadeOption<T>[],
    target: T,
  ): readonly NCascadeOption<T>[] | null {
    for (const node of nodes) {
      if (!this.hasChildren(node) && this.optionValue(node) === target) {
        return [node];
      }
      if (node.children) {
        const sub = this.findPathByValue(node.children, target);
        if (sub) {
          return [node, ...sub];
        }
      }
    }
    return null;
  }
}
