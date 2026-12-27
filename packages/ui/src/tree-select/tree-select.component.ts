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
  OnInit,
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
import { NMatchText } from '../forms/match-text.component.js';
import { matchesQuery } from '../forms/option-groups.js';
import { FIELD_PANEL_POSITIONS } from '../forms/panel-positions.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { logicalKey, provideHostDirection } from '../overlay/direction.js';
import type {
  NTreeSelectDisplay,
  NTreeSelectMode,
  NTreeSelectNode,
} from './tree-select.types.js';

interface FlattenedTreeNode<T> {
  node: NTreeSelectNode<T>;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
}

/**
 * Dropdown that selects one or several nodes of a tree. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-tree-select',
  standalone: true,
  imports: [
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    NFieldMessage,
    NIcon,
    NMatchText,
    NRequiredMark,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NTreeSelect),
      multi: true,
    },
    provideHostDirection(),
  ],
  template: `
    <div
      class="n-tree-select"
      [class.n-tree-select--open]="isOpen()"
      [class.n-tree-select--disabled]="isDisabled()"
      [class.n-tree-select--invalid]="!!fieldError()"
      [class.n-tree-select--clearable]="canClear()"
    >
      @if (label()) {
        <label class="n-tree-select__label" [for]="triggerId">
          {{ label() }}@if (required()) {<n-required-mark />}
        </label>
      }

      <div
        class="n-tree-select__shell"
        cdkOverlayOrigin
        #origin="cdkOverlayOrigin"
      >
        <button
          type="button"
          class="n-tree-select__trigger"
          role="combobox"
          [id]="triggerId"
          [disabled]="isDisabled()"
          [attr.aria-readonly]="readonly() ? 'true' : null"
          [attr.aria-expanded]="isOpen()"
          [attr.aria-haspopup]="'tree'"
          [attr.aria-controls]="isOpen() ? panelId : null"
          [attr.aria-activedescendant]="activeRowId()"
          [attr.aria-required]="required() ? 'true' : null"
          [attr.aria-invalid]="fieldError() ? 'true' : null"
          [attr.aria-describedby]="hint() || fieldError() ? messageId : null"
          [attr.aria-label]="label() ? null : ariaLabel()"
          (click)="toggleOpen()"
          (keydown)="onTriggerKeydown($event)"
        >
          <span class="n-tree-select__value-wrap">
            @if (selectedNodes().length === 0) {
              <span class="n-tree-select__placeholder">{{ placeholder() }}</span>
            } @else if (selectionMode() === 'multiple' && display() === 'chip') {
              <span class="n-tree-select__chips">
                @for (node of selectedNodes(); track node.key) {
                  <span class="n-tree-select__chip">
                    <span>{{ node.label }}</span>
                    @if (!isLocked()) {
                      <!-- A shortcut for the pointer. The tree deselects with the keyboard. -->
                      <span
                        class="n-tree-select__chip-x"
                        aria-hidden="true"
                        (click)="deselectNode(node, $event)"
                      >
                        <n-icon name="x" size="xs" />
                      </span>
                    }
                  </span>
                }
              </span>
            } @else {
              <span class="n-tree-select__text">{{ selectedSummary() }}</span>
            }
          </span>

          <n-icon
            name="chevron-down"
            size="sm"
            class="n-tree-select__chevron"
            aria-hidden="true"
          />
        </button>
        @if (canClear()) {
          <button
            type="button"
            class="n-tree-select__clear"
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
          [cdkConnectedOverlayPositions]="overlayPositions"
          [cdkConnectedOverlayMatchWidth]="true"
          [cdkConnectedOverlayPush]="true"
          [cdkConnectedOverlayLockPosition]="true"
          [cdkConnectedOverlayViewportMargin]="8"
          (backdropClick)="closePanel()"
          (detach)="onDetach()"
        >
          <div
            #panel
            class="n-tree-select__panel"
            (mousedown)="keepFocus($event)"
            (focusout)="onFocusOut($event)"
          >
            @if (filter()) {
              <div class="n-tree-select__search">
                <n-icon name="search" size="xs" class="n-tree-select__search-ico" aria-hidden="true" />
                <input
                  #filterInput
                  type="text"
                  class="n-tree-select__search-input"
                  [value]="filterQuery()"
                  [placeholder]="filterPlaceholder()"
                  [attr.aria-label]="t.filterTreeOptions"
                  [attr.aria-controls]="panelId"
                  [attr.aria-activedescendant]="activeRowId()"
                  (input)="filterQuery.set(filterInput.value)"
                  (keydown)="onPanelKeydown($event, true)"
                />
              </div>
            }

            <div
              class="n-tree-select__nodes"
              role="tree"
              [id]="panelId"
              [attr.aria-multiselectable]="selectionMode() === 'multiple' ? 'true' : null"
              [attr.aria-label]="label() || ariaLabel() || placeholder() || t.treeOptions"
            >
              @for (row of visibleRows(); track row.node.key) {
                @let selected = isSelected(row.node.key);
                <div
                  class="n-tree-select__row"
                  role="treeitem"
                  [id]="panelId + '-' + $index"
                  [class.n-tree-select__row--active]="row.node.key === activeKey()"
                  [attr.aria-level]="row.depth + 1"
                  [attr.aria-disabled]="row.node.disabled ? 'true' : null"
                  [class.n-tree-select__row--selected]="selected"
                  [class.n-tree-select__row--disabled]="!!row.node.disabled"
                  [style.padding-inline-start.px]="row.depth * 18 + 10"
                  [attr.aria-expanded]="row.hasChildren ? row.expanded : null"
                  [attr.aria-selected]="selected"
                  (click)="onRowClick(row)"
                >
                  @if (row.hasChildren) {
                    <button
                      type="button"
                      tabindex="-1"
                      class="n-tree-select__toggle"
                      [class.n-tree-select__toggle--open]="row.expanded"
                      [attr.aria-label]="row.expanded ? t.collapseItem(row.node.label) : t.expandItem(row.node.label)"
                      (click)="toggleNode(row.node.key, $event)"
                    >
                      <n-icon name="chevron-right" size="xs" aria-hidden="true" />
                    </button>
                  } @else {
                    <span class="n-tree-select__spacer" aria-hidden="true"></span>
                  }

                  @if (selectionMode() === 'multiple') {
                    <span
                      class="n-tree-select__check"
                      [class.n-tree-select__check--on]="selected"
                      aria-hidden="true"
                    >
                      @if (selected) {
                        <n-icon name="check" size="xs" />
                      }
                    </span>
                  }

                  @if (row.node.icon) {
                    <n-icon
                      [name]="row.node.icon"
                      size="sm"
                      class="n-tree-select__node-ico"
                      aria-hidden="true"
                    />
                  }

                  <span class="n-tree-select__node-label"><n-match-text [text]="row.node.label" [query]="filter() ? filterQuery() : ''" /></span>

                  @if (selectionMode() === 'single' && selected) {
                    <n-icon
                      name="check"
                      size="xs"
                      class="n-tree-select__single-check"
                      aria-hidden="true"
                    />
                  }
                </div>
              } @empty {
                <div class="n-tree-select__empty">{{ emptyMessage() }}</div>
              }
            </div>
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

      .n-tree-select {
        position: relative;
        width: 100%;
      }

      .n-tree-select__label {
        display: block;
        margin-bottom: var(--n-space-2, 8px);
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold, 600);
      }

      .n-tree-select__trigger {
        width: 100%;
        min-height: 44px;
        padding-block: 6px;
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

      @media (hover: hover) {
        .n-tree-select__trigger:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-tree-select__trigger:focus-visible,
      .n-tree-select--open .n-tree-select__trigger {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-tree-select--invalid .n-tree-select__trigger {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      .n-tree-select--disabled .n-tree-select__trigger {
        opacity: 0.56;
        cursor: not-allowed;
      }

      .n-tree-select__value-wrap {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
      }

      .n-tree-select--clearable .n-tree-select__value-wrap {
        padding-inline-end: max(28px, var(--n-touch-target, 0px));
      }

      .n-tree-select__placeholder {
        color: var(--n-field-placeholder);
      }

      .n-tree-select__text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-tree-select__chips {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }

      .n-tree-select__chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border-radius: var(--n-radius-full, 999px);
        background: color-mix(in srgb, var(--n-color-primary) 16%, transparent);
        border: 1px solid color-mix(in srgb, var(--n-color-primary) 34%, transparent);
        font-size: 12px;
        color: var(--n-text-1);
      }

      .n-tree-select__chip-x {
        display: inline-flex;
        align-items: center;
        color: var(--n-text-3);
        cursor: pointer;
      }

      @media (hover: hover) {
        .n-tree-select__chip-x:hover {
          color: var(--n-text-1);
        }
      }

      .n-tree-select__shell {
        position: relative;
      }

      .n-tree-select__clear {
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

      .n-tree-select__clear:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      @media (hover: hover) {
        .n-tree-select__clear:hover {
          color: var(--n-text-1);
        }
      }

      .n-tree-select__chevron {
        flex-shrink: 0;
        color: var(--n-text-2);
        transition: transform 160ms ease;
      }

      .n-tree-select--open .n-tree-select__chevron {
        transform: rotate(180deg);
      }

      .n-tree-select__panel {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        width: 100%;
        max-height: min(310px, 40dvh);
        border-radius: var(--n-radius-lg);
        background:
          linear-gradient(var(--n-surface-2), var(--n-surface-2)) padding-box,
          var(--n-gradient-border-primary, var(--n-gradient-border)) border-box;
        border: 1px solid transparent;
        box-shadow: var(--n-elevation-4, 0 14px 36px rgba(0, 0, 0, 0.55));
        overflow: hidden;
      }

      .n-tree-select__search {
        position: relative;
        flex: none;
        padding: 8px;
        border-bottom: 1px solid var(--n-border-0);
      }

      .n-tree-select__search-ico {
        position: absolute;
        inset-inline-start: 18px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--n-text-3);
        pointer-events: none;
      }

      .n-tree-select__search-input {
        width: 100%;
        height: 34px;
        padding: 0;
        padding-inline: 30px 10px;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-sm);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        font-size: 12.5px;
        outline: none;
        box-sizing: border-box;
      }

      .n-tree-select__search-input:focus {
        border-color: var(--n-field-border-focus);
      }

      .n-tree-select__nodes {
        max-height: 256px;
        min-height: 0;
        overflow-y: auto;
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .n-tree-select__row {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 7px 10px;
        border-radius: var(--n-radius-sm);
        font-size: 13px;
        color: var(--n-text-2);
        cursor: pointer;
        user-select: none;
        transition: background 120ms ease, color 120ms ease;
        min-height: var(--n-touch-target, auto);
        box-sizing: border-box;
      }

      @media (hover: hover) {
        .n-tree-select__row:hover:not(.n-tree-select__row--disabled) {
          background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
          color: var(--n-text-1);
        }
      }

      .n-tree-select__row--active {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: -2px;
      }

      .n-tree-select__row--selected {
        background: color-mix(in srgb, var(--n-color-secondary) 16%, transparent);
        color: var(--n-color-primary-bright);
        font-weight: 600;
      }

      .n-tree-select__row--disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .n-tree-select__toggle {
        border: 0;
        background: transparent;
        color: var(--n-text-3);
        width: 18px;
        height: 18px;
        padding: 0;
        border-radius: 4px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: transform 140ms ease, background 120ms ease;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .n-tree-select__toggle:hover {
          background: rgb(var(--n-ink) / 0.08);
          color: var(--n-text-1);
        }
      }

      .n-tree-select__toggle--open {
        transform: rotate(calc(90deg * var(--n-dir, 1)));
      }

      .n-tree-select__spacer {
        width: var(--n-touch-target, 18px);
        flex-shrink: 0;
      }

      .n-tree-select__check {
        width: 16px;
        height: 16px;
        border-radius: 4px;
        border: 1.5px solid var(--n-border-2);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        color: #fff;
        box-sizing: border-box;
      }

      .n-tree-select__check--on {
        background: var(
          --n-gradient-primary-secondary,
          linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)
        );
        border-color: transparent;
      }

      .n-tree-select__node-ico {
        color: var(--n-text-3);
        flex-shrink: 0;
      }

      .n-tree-select__node-label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-tree-select__single-check {
        color: var(--n-color-primary-bright);
        flex-shrink: 0;
      }

      .n-tree-select__empty {
        padding: 18px 12px;
        text-align: center;
        font-size: 12.5px;
        color: var(--n-text-3);
      }
    `,
  ],
})
export class NTreeSelect<T = unknown> implements OnInit, ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Hierarchical tree nodes with unique key and label. */
  readonly options = input<readonly NTreeSelectNode<T>[]>([]);
  /** Visible label of the field. */
  readonly label = input('');
  /** Accessible name when there is no visible `label`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Text shown while the field is empty. */
  readonly placeholder = input(this.t.selectNode);
  /** Single key or string[] multi-selection. */
  readonly selectionMode = input<NTreeSelectMode>('single');
  /** Trigger display format in multiple mode. */
  readonly display = input<NTreeSelectDisplay>('comma');
  /** Enables live subtree search input inside dropdown. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Text shown in the empty filter field. */
  readonly filterPlaceholder = input(this.t.filterNodes);
  /** Text shown when no node matches the filter. */
  readonly emptyMessage = input(this.t.noMatchingNodes);
  /** Shows a button that empties the field. Never shown in required fields. */
  readonly clearable = input(true, { transform: booleanAttribute });
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Opens the panel on first render. */
  readonly defaultOpen = input(false, { transform: booleanAttribute });

  /** Key of the selected node, or keys when `selectionMode` is `multiple`. */
  readonly value = model<string | string[] | null>(null);
  /** Emitted with the node that the user selects. */
  readonly nodeSelect = output<NTreeSelectNode<T>>();
  /** Emitted with the node that the user deselects. */
  readonly nodeUnselect = output<NTreeSelectNode<T>>();

  protected readonly triggerId = injectFieldId('tree-select');
  protected readonly panelId = `${this.triggerId}-panel`;
  protected readonly messageId = `${this.triggerId}-msg`;

  private readonly formValue = signal<string | string[] | null | undefined>(
    undefined,
  );
  private readonly formDisabled = signal(false);
  readonly isOpen = signal(false);
  readonly filterQuery = signal('');
  private readonly expandedKeys = signal<Set<string>>(new Set());
  private initialized = false;
  protected readonly overlayPositions = FIELD_PANEL_POSITIONS;
  private readonly overlay = viewChild(CdkConnectedOverlay);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  private onChange: (value: string | string[] | null) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );

  protected readonly selectedKeys = computed<string[]>(() => {
    const val = this.formValue() !== undefined ? this.formValue() : this.value();
    if (Array.isArray(val)) {
      return val;
    }
    return typeof val === 'string' && val.length > 0 ? [val] : [];
  });

  protected readonly nodeMap = computed<Map<string, NTreeSelectNode<T>>>(() => {
    const map = new Map<string, NTreeSelectNode<T>>();
    const visit = (nodes: readonly NTreeSelectNode<T>[]) => {
      for (const node of nodes) {
        map.set(node.key, node);
        if (node.children) {
          visit(node.children);
        }
      }
    };
    visit(this.options());
    return map;
  });

  protected readonly selectedNodes = computed<NTreeSelectNode<T>[]>(() => {
    const map = this.nodeMap();
    return this.selectedKeys()
      .map((key) => map.get(key))
      .filter((node): node is NTreeSelectNode<T> => !!node);
  });

  protected readonly canClear = computed(
    () =>
      this.clearable() &&
      !this.required() &&
      !this.isLocked() &&
      this.selectedNodes().length > 0,
  );

  protected readonly selectedSummary = computed(() =>
    this.selectedNodes()
      .map((node) => node.label)
      .join(', '),
  );

  protected readonly visibleRows = computed<FlattenedTreeNode<T>[]>(() => {
    const query = this.filter() ? this.filterQuery().trim() : '';
    const expanded = this.expandedKeys();
    const rows: FlattenedTreeNode<T>[] = [];

    const isVisible = (node: NTreeSelectNode<T>): boolean =>
      !query ||
      matchesQuery(node.label, query) ||
      (node.children ?? []).some((child) => isVisible(child));

    const flatten = (nodes: readonly NTreeSelectNode<T>[], depth: number) => {
      for (const node of nodes) {
        if (!isVisible(node)) {
          continue;
        }
        const hasChildren = !!node.children && node.children.length > 0;
        const isExpanded =
          query.length > 0 ? hasChildren : expanded.has(node.key);
        rows.push({ node, depth, hasChildren, expanded: isExpanded });
        if (hasChildren && isExpanded && node.children) {
          flatten(node.children, depth + 1);
        }
      }
    };

    flatten(this.options(), 0);
    return rows;
  });

  private readonly injector = inject(Injector);
  private readonly activeNodeKey = signal<string | null>(null);

  /** The row that keyboard commands act on: the last active one, the selection, or the first row. */
  protected readonly activeKey = computed<string | null>(() => {
    const keys = this.visibleRows().map((row) => row.node.key);
    const active = this.activeNodeKey();
    if (active !== null && keys.includes(active)) {
      return active;
    }
    return this.selectedKeys().find((key) => keys.includes(key)) ?? keys[0] ?? null;
  });

  protected readonly activeRowId = computed(() => {
    const index = this.visibleRows().findIndex(
      (row) => row.node.key === this.activeKey(),
    );
    return this.isOpen() && index >= 0 ? `${this.panelId}-${index}` : null;
  });

  constructor() {
    effect(() => {
      if (this.isLocked()) {
        this.isOpen.set(false);
        this.filterQuery.set('');
      }
    });
    // The panel needs the position of the field, which only exists on screen.
    afterNextRender(() => {
      if (this.defaultOpen() && !this.isLocked()) {
        this.isOpen.set(true);
      }
    });
    afterRenderEffect({
      mixedReadWrite: () => {
        // Chips change the height of the field, and the filter that of the list.
        this.selectedNodes();
        this.visibleRows();
        if (this.isOpen()) {
          this.overlay()?.overlayRef?.updatePosition();
        }
      },
    });
  }

  ngOnInit(): void {
    if (!this.initialized) {
      this.initialized = true;
      const initialExpanded = new Set<string>();
      const collectExpanded = (nodes: readonly NTreeSelectNode<T>[]) => {
        for (const node of nodes) {
          if (node.expanded) {
            initialExpanded.add(node.key);
          }
          if (node.children) {
            collectExpanded(node.children);
          }
        }
      };
      collectExpanded(this.options());
      this.expandedKeys.set(initialExpanded);
    }
  }

  writeValue(value: string | string[] | null): void {
    this.formValue.set(Array.isArray(value) ? [...value] : (value ?? null));
  }

  registerOnChange(fn: (value: string | string[] | null) => void): void {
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

  private openPanel(): void {
    this.activeNodeKey.set(null);
    this.isOpen.set(true);
    this.scrollToActiveRow();
    if (this.filter()) {
      afterNextRender(
        () =>
          this.panel()
            ?.nativeElement.querySelector<HTMLElement>(
              '.n-tree-select__search-input',
            )
            ?.focus({ preventScroll: true }),
        { injector: this.injector },
      );
    }
  }

  protected closePanel(): void {
    // Closing removes the filter, so return its focus to the trigger first.
    const panel = this.panel()?.nativeElement;
    if (panel?.contains(panel.ownerDocument.activeElement)) {
      this.focusTrigger();
    }
    this.isOpen.set(false);
    this.filterQuery.set('');
    this.onTouched();
  }

  /** The overlay also closes by itself, for example with Escape. */
  protected onDetach(): void {
    if (this.isOpen()) {
      this.closePanel();
    }
  }

  /** Keeps the focus in the field while the user clicks in the panel. */
  protected keepFocus(event: MouseEvent): void {
    if (!(event.target as HTMLElement).closest('input')) {
      event.preventDefault();
    }
  }

  protected isSelected(key: string): boolean {
    return this.selectedKeys().includes(key);
  }

  protected toggleNode(key: string, event: MouseEvent): void {
    event.stopPropagation();
    const next = new Set(this.expandedKeys());
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.expandedKeys.set(next);
  }

  protected onRowClick(row: FlattenedTreeNode<T>): void {
    this.activeNodeKey.set(row.node.key);
    if (row.node.disabled) {
      return;
    }
    if (row.node.selectable === false && row.hasChildren) {
      const next = new Set(this.expandedKeys());
      if (next.has(row.node.key)) {
        next.delete(row.node.key);
      } else {
        next.add(row.node.key);
      }
      this.expandedKeys.set(next);
      return;
    }

    if (this.selectionMode() === 'multiple') {
      const current = this.selectedKeys();
      const exists = current.includes(row.node.key);
      const next = exists
        ? current.filter((k) => k !== row.node.key)
        : [...current, row.node.key];
      this.commitValue(next);
      if (exists) {
        this.nodeUnselect.emit(row.node);
      } else {
        this.nodeSelect.emit(row.node);
      }
    } else {
      this.commitValue(row.node.key);
      this.nodeSelect.emit(row.node);
      this.closePanel();
    }
  }

  protected deselectNode(node: NTreeSelectNode<T>, event: MouseEvent): void {
    event.stopPropagation();
    if (this.isLocked()) {
      return;
    }
    const next = this.selectedKeys().filter((k) => k !== node.key);
    this.commitValue(this.selectionMode() === 'multiple' ? next : null);
    this.nodeUnselect.emit(node);
  }

  protected clear(event: MouseEvent): void {
    event.stopPropagation();
    if (this.isLocked()) {
      return;
    }
    // The button goes away with the value, so it cannot keep the focus.
    this.focusTrigger();
    this.commitValue(this.selectionMode() === 'multiple' ? [] : null);
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.isLocked()) {
      return;
    }
    if (this.isOpen()) {
      this.onPanelKeydown(event);
    } else if (
      event.key === 'ArrowDown' ||
      event.key === 'Enter' ||
      event.key === ' '
    ) {
      event.preventDefault();
      this.openPanel();
    }
  }

  protected onPanelKeydown(event: KeyboardEvent, typing = false): void {
    if (event.isComposing) {
      return;
    }
    // While typing in the filter, these keys edit the text. Without text, the
    // arrows still expand and collapse the tree.
    const isArrow = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    if (
      typing &&
      (isArrow
        ? this.filterQuery() !== ''
        : [' ', 'Home', 'End'].includes(event.key))
    ) {
      return;
    }

    const rows = this.visibleRows();
    const index = rows.findIndex((row) => row.node.key === this.activeKey());
    const row = rows[index];
    let next: FlattenedTreeNode<T> | undefined;

    switch (logicalKey(event, event.currentTarget as Element)) {
      case 'Escape':
        this.closePanel();
        this.focusTrigger();
        break;
      case 'ArrowDown':
        next = rows[index + 1];
        break;
      case 'ArrowUp':
        next = rows[index - 1];
        break;
      case 'Home':
        next = rows[0];
        break;
      case 'End':
        next = rows[rows.length - 1];
        break;
      case 'ArrowRight':
        if (row?.hasChildren && !row.expanded) {
          this.setExpanded(row.node.key, true);
        } else if (row?.hasChildren) {
          next = rows[index + 1];
        }
        break;
      case 'ArrowLeft':
        if (row?.hasChildren && row.expanded) {
          this.setExpanded(row.node.key, false);
        } else if (row) {
          next = rows
            .slice(0, index)
            .reverse()
            .find((candidate) => candidate.depth < row.depth);
        }
        break;
      case 'Enter':
      case ' ':
        if (row) {
          this.onRowClick(row);
          if (!this.isOpen()) {
            this.focusTrigger();
          }
        }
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
    if (next) {
      this.activeNodeKey.set(next.node.key);
      this.scrollToActiveRow();
    }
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

  private setExpanded(key: string, expanded: boolean): void {
    const next = new Set(this.expandedKeys());
    if (expanded) {
      next.add(key);
    } else {
      next.delete(key);
    }
    this.activeNodeKey.set(key);
    this.expandedKeys.set(next);
  }

  private focusTrigger(): void {
    this.host.nativeElement
      .querySelector<HTMLElement>('.n-tree-select__trigger')
      ?.focus();
  }

  private scrollToActiveRow(): void {
    afterNextRender(
      () =>
        this.panel()
          ?.nativeElement.querySelector('.n-tree-select__row--active')
          ?.scrollIntoView({ block: 'nearest' }),
      { injector: this.injector },
    );
  }

  private commitValue(next: string | string[] | null): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(next);
      this.onChange(next);
    }
    this.value.set(next);
  }
}
