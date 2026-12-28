import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  HostListener,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import {
  injectFieldId,
  NFieldMessage,
  NRequiredMark,
} from '../forms/field-parts.js';
import { FIELD_PANEL_POSITIONS } from '../forms/panel-positions.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { logicalKey, provideHostDirection } from '../overlay/direction.js';
import type {
  NCascadeOption,
  NCascadeSelectChange,
} from './cascade-select.types.js';

/** Smallest width of a column in pixels, as in the styles. */
const COLUMN_WIDTH = 184;

/**
 * Selects a value from nested options, one column per level. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-cascade-select',
  standalone: true,
  imports: [
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    NFieldMessage,
    NIcon,
    NRequiredMark,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NCascadeSelect),
      multi: true,
    },
    provideHostDirection(),
  ],
  template: `
    <div
      class="n-cascade"
      [class.n-cascade--open]="isOpen()"
      [class.n-cascade--disabled]="isDisabled()"
      [class.n-cascade--invalid]="!!fieldError()"
      [class.n-cascade--sm]="size() === 'sm'"
      [class.n-cascade--lg]="size() === 'lg'"
      [class.n-cascade--clearable]="canClear()"
    >
      @if (label()) {
        <label class="n-cascade__label" [for]="triggerId">
          {{ label() }}@if (required()) {<n-required-mark />}
        </label>
      }

      <div
        class="n-cascade__shell"
        cdkOverlayOrigin
        #origin="cdkOverlayOrigin"
      >
        <button
          type="button"
          class="n-cascade__trigger"
          role="combobox"
          [id]="triggerId"
          [disabled]="isDisabled()"
          [attr.aria-readonly]="readonly() ? 'true' : null"
          [attr.aria-expanded]="isOpen()"
          [attr.aria-haspopup]="'tree'"
          [attr.aria-controls]="isOpen() ? panelId : null"
          [attr.aria-required]="required() ? 'true' : null"
          [attr.aria-invalid]="fieldError() ? 'true' : null"
          [attr.aria-describedby]="hint() || fieldError() ? messageId : null"
          [attr.aria-label]="label() ? null : ariaLabel()"
          (click)="toggleOpen()"
          (keydown)="onTriggerKeydown($event)"
        >
          <span
            class="n-cascade__value"
            [class.n-cascade__value--placeholder]="!selectedLabel()"
          >
            {{ selectedLabel() || placeholder() }}
          </span>

          <n-icon
            name="chevron-down"
            size="sm"
            class="n-cascade__chevron"
            aria-hidden="true"
          />
        </button>
        @if (canClear()) {
          <button
            type="button"
            class="n-cascade__clear"
            [attr.aria-label]="t.clearSelection"
            (click)="clear($event)"
          >
            <n-icon name="x" size="xs" aria-hidden="true" />
          </button>
        }

        <ng-template
          cdkConnectedOverlay
          [cdkConnectedOverlayOpen]="isOpen()"
          [cdkConnectedOverlayOrigin]="origin"
          [cdkConnectedOverlayHasBackdrop]="true"
          [cdkConnectedOverlayBackdropClass]="'cdk-overlay-transparent-backdrop'"
          [cdkConnectedOverlayPanelClass]="'n-cascade-overlay-panel'"
          [cdkConnectedOverlayMinWidth]="fullWidth()"
          [cdkConnectedOverlayPositions]="overlayPositions"
          [cdkConnectedOverlayPush]="true"
          [cdkConnectedOverlayLockPosition]="true"
          [cdkConnectedOverlayViewportMargin]="8"
          (backdropClick)="closePanel()"
          (detach)="onDetach()"
        >
          <div
            #panel
            class="n-cascade__panel"
            [id]="panelId"
            role="tree"
            tabindex="-1"
            [attr.aria-label]="
              label() || ariaLabel() || placeholder() || t.cascadingOptions
            "
            (keydown)="onPanelKeydown($event)"
            (focusout)="onFocusOut($event)"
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
        </ng-template>
      </div>

      @if (fieldError() || hint()) {
        <n-field-message [id]="messageId" [hint]="hint()" [error]="fieldError()" />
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
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold, 600);
      }

      .n-cascade__trigger {
        width: 100%;
        min-height: 44px;
        padding: 0;
        padding-inline: 14px 12px;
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
        text-align: start;
        cursor: pointer;
        outline: none;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      .n-cascade--sm .n-cascade__trigger {
        min-height: max(34px, var(--n-touch-target, 0px));
        padding: 0 12px;
        font-size: var(--n-font-size-13, 0.8125rem);
      }

      .n-cascade--lg .n-cascade__trigger {
        min-height: 50px;
        padding: 0;
        padding-inline: 16px 14px;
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
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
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

      .n-cascade--clearable .n-cascade__value {
        padding-inline-end: max(28px, var(--n-touch-target, 0px));
      }

      .n-cascade__value--placeholder {
        color: var(--n-field-placeholder);
      }

      .n-cascade__shell {
        position: relative;
      }

      .n-cascade__clear {
        position: absolute;
        inset-block: 0;
        inset-inline-end: 38px;
        display: grid;
        place-items: center;
        width: max(28px, var(--n-touch-target, 0px));
        padding: 0;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-2);
        cursor: pointer;
      }

      .n-cascade__clear:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      @media (hover: hover) {
        .n-cascade__clear:hover {
          color: var(--n-text-1);
        }
      }

      .n-cascade__chevron {
        flex-shrink: 0;
        color: var(--n-text-2);
        transition: transform 160ms ease;
      }

      .n-cascade--open .n-cascade__chevron {
        transform: rotate(180deg);
      }

      .n-cascade__panel {
        box-sizing: border-box;
        display: flex;
        align-items: stretch;
        max-width: min(92vw, 680px);
        overflow-x: auto;
        outline: none;
        pointer-events: auto;
        border-radius: var(--n-radius-lg);
        background:
          linear-gradient(var(--n-surface-2), var(--n-surface-2)) padding-box,
          var(--n-gradient-border-primary, var(--n-gradient-border)) border-box;
        border: 1px solid transparent;
        box-shadow: var(--n-elevation-4, 0 14px 36px rgba(0, 0, 0, 0.55));
      }

      .n-cascade__column {
        min-width: 184px;
        max-height: min(260px, 40dvh);
        overflow-y: auto;
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        box-sizing: border-box;
      }

      .n-cascade__column + .n-cascade__column {
        border-inline-start: 1px solid var(--n-border-0);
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
        text-align: start;
        transition: background 120ms ease, color 120ms ease;
        min-height: var(--n-touch-target, auto);
      }

      .n-cascade__option--active {
        background: color-mix(in srgb, var(--n-color-primary) 12%, transparent);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-cascade__option:hover:not(:disabled) {
          background: color-mix(in srgb, var(--n-color-primary) 12%, transparent);
          color: var(--n-text-1);
        }
      }

      .n-cascade__option--selected {
        background: color-mix(in srgb, var(--n-color-secondary) 16%, transparent);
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
    `,
  ],
})
export class NCascadeSelect<T = unknown> implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Nested tree of cascade options. */
  readonly options = input<readonly NCascadeOption<T>[]>([]);
  /** Field label. */
  readonly label = input('');
  /** Accessible name when there is no visible `label`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Placeholder when no leaf is selected. */
  readonly placeholder = input(this.t.selectOption);
  /** Trigger height density. */
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Shows a button that empties the field. Never shown in required fields. */
  readonly clearable = input(true, { transform: booleanAttribute });
  /** Displays full ancestor breadcrumb path in trigger. */
  readonly showPath = input(true, { transform: booleanAttribute });
  /** Text between the levels of the displayed path. */
  readonly pathSeparator = input(' / ');
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Opens the panel on first render. */
  readonly defaultOpen = input(false, { transform: booleanAttribute });

  /** Value of the selected leaf option. */
  readonly value = model<T | null>(null);
  /** Emits leaf value, option, and full ancestor path. */
  readonly selectionChange = output<NCascadeSelectChange<T> | null>();

  protected readonly triggerId = injectFieldId('cascade');
  protected readonly panelId = `${this.triggerId}-panel`;
  protected readonly messageId = `${this.triggerId}-msg`;

  protected readonly overlayPositions = FIELD_PANEL_POSITIONS;

  private readonly overlay = viewChild(CdkConnectedOverlay);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly injector = inject(Injector);
  private readonly formDisabled = signal(false);
  private readonly formValue = signal<T | null | undefined>(undefined);
  readonly isOpen = signal(false);
  readonly expandedPath = signal<readonly NCascadeOption<T>[]>([]);

  private onChange: (value: T | null) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );

  protected readonly currentValue = computed<T | null>(() => {
    const fv = this.formValue();
    return fv !== undefined ? fv : this.value();
  });

  protected readonly hasValue = computed(
    () => this.currentValue() !== null && this.currentValue() !== undefined,
  );

  protected readonly canClear = computed(
    () =>
      this.clearable() &&
      !this.required() &&
      !this.isLocked() &&
      this.hasValue(),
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

  /**
   * Width of the panel with every level open. The overlay reserves it, so the
   * columns never move under the pointer while they open.
   */
  protected readonly fullWidth = computed(() => {
    const depth = (nodes: readonly NCascadeOption<T>[]): number =>
      1 +
      Math.max(
        0,
        ...nodes.map(({ children }) => (children?.length ? depth(children) : 0)),
      );
    // Two pixels for the borders of the panel.
    return `min(${depth(this.options()) * COLUMN_WIDTH + 2}px, 92vw, 680px)`;
  });

  constructor() {
    effect(() => {
      if (this.isLocked()) {
        this.isOpen.set(false);
      }
    });
    // The panel needs the position of the field, which only exists on screen.
    afterNextRender(() => {
      if (this.defaultOpen()) {
        this.openPanel();
      }
    });
    afterRenderEffect({
      mixedReadWrite: () => {
        // Long labels and taller columns can change the size of the panel.
        this.levels();
        if (this.isOpen()) {
          this.overlay()?.overlayRef?.updatePosition();
        }
      },
    });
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
  }

  toggleOpen(): void {
    if (this.isLocked()) {
      return;
    }
    if (this.isOpen()) {
      this.closePanel();
    } else {
      this.openPanel();
    }
  }

  openPanel(): void {
    if (this.isLocked()) {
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
    const panel = this.panel()?.nativeElement;
    if (panel?.contains(panel.ownerDocument.activeElement)) {
      this.focusTrigger();
    }
    this.isOpen.set(false);
    this.onTouched();
  }

  /** The overlay also closes by itself, for example with Escape. */
  protected onDetach(): void {
    if (this.isOpen()) {
      this.closePanel();
    }
  }

  clear(event: MouseEvent): void {
    event.stopPropagation();
    if (this.isLocked()) {
      return;
    }
    // The button goes away with the value, so it cannot keep the focus.
    this.focusTrigger();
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
    if (this.isLocked()) {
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
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.closePanel();
      }
      return;
    }
    const enabled = columns[level].filter((entry) => !entry.disabled);
    const index = enabled.findIndex((entry) => entry === option);

    switch (logicalKey(event, option)) {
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
      case 'Tab':
        // The focus goes back to the field, and from there to the next one.
        this.closePanel();
        return;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  @HostListener('focusout', ['$event'])
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (
      next &&
      (this.host.nativeElement.contains(next) ||
        this.panel()?.nativeElement.contains(next))
    ) {
      return;
    }
    if (!this.isOpen()) {
      this.onTouched();
    } else if (next) {
      this.closePanel();
    }
  }

  private focusTrigger(): void {
    this.host.nativeElement
      .querySelector<HTMLElement>('.n-cascade__trigger')
      ?.focus();
  }

  private columns(): HTMLButtonElement[][] {
    return Array.from(
      this.panel()?.nativeElement.querySelectorAll('.n-cascade__column') ?? [],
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
