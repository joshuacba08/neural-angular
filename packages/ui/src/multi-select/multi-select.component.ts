import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import {
  afterNextRender,
  afterRenderEffect,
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
  numberAttribute,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import { NFieldMessage, NRequiredMark } from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { FIELD_PANEL_POSITIONS } from '../forms/panel-positions.js';
import { NMatchText } from '../forms/match-text.component.js';
import { groupOptions, matchesQuery } from '../forms/option-groups.js';
import { OptionTypeahead } from '../forms/option-typeahead.js';
import { NIcon } from '../icon/icon.component.js';
import { provideHostDirection } from '../overlay/direction.js';

const MULTI_SELECT_IDS = new InjectionToken('Neural multi-select IDs', {
  providedIn: 'root',
  factory: () => ({ next: 0 }),
});

/**
 * Dropdown that selects several options and shows them as chips. Works with
 * Angular forms.
 */
@Component({
  selector: 'n-multi-select',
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
      useExisting: forwardRef(() => NMultiSelect),
      multi: true,
    },
    provideHostDirection(),
  ],
  host: {
    '(focusout)': 'handleFocusOut($event)',
    '(keydown.escape)': 'handleEscape($event)',
  },
  template: `
    <div
      class="n-multi-select"
      [class.n-multi-select--disabled]="isDisabled()"
      [class.n-multi-select--invalid]="!!fieldError()"
    >
      @if (label()) {
        <div class="n-multi-select__label">
          {{ label() }}
          @if (required()) {
            <n-required-mark />
          }
        </div>
      }
      <div
        class="nn-msel-chips"
        cdkOverlayOrigin
        #origin="cdkOverlayOrigin"
        (mousedown)="keepFocusInChips($event)"
        (click)="trigger.focus(); toggleDropdown()"
      >
        @for (item of selectedItems(); track $index) {
          <div class="nn-msel-chip" (click)="$event.stopPropagation()">
            <span>{{ getLabel(item) }}</span>
            <button
              type="button"
              class="nn-msel-chip-close"
              [attr.aria-label]="t.removeItem(getLabel(item))"
              [disabled]="isLocked()"
              (click)="trigger.focus(); removeItem(item)"
            >
              ×
            </button>
          </div>
        }
        <button
          #trigger
          type="button"
          class="nn-msel-trigger"
          [class.nn-msel-placeholder]="!selectedItems().length"
          [class.nn-msel-add]="selectedItems().length > 0"
          [attr.aria-haspopup]="filter() ? 'dialog' : 'listbox'"
          [attr.aria-label]="triggerName()"
          [attr.aria-expanded]="popupVisible()"
          [attr.aria-controls]="
            popupVisible() ? (filter() ? panelId : listboxId) : null
          "
          [attr.aria-describedby]="
            selectionStatusId + (descriptionId() ? ' ' + messageId : '')
          "
          [disabled]="isDisabled()"
          [attr.aria-disabled]="readonly() ? 'true' : null"
          (keydown)="handleTriggerKeydown($event)"
        >
          {{ triggerText() }}
        </button>
        @if (canClear()) {
          <button
            type="button"
            class="nn-msel-clear"
            [attr.aria-label]="t.clearSelection"
            (click)="$event.stopPropagation(); clear()"
          >
            <n-icon name="x" size="xs" aria-hidden="true" />
          </button>
        }
      </div>

      <span
        class="n-multi-select__status"
        [id]="selectionStatusId"
        role="status"
      >
        {{ t.selectedCount(selectedItems().length) }}
      </span>

      <!-- Without a backdrop, so the user can keep removing chips. -->
      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOpen]="popupVisible()"
        [cdkConnectedOverlayOrigin]="origin"
        [cdkConnectedOverlayPositions]="overlayPositions"
        [cdkConnectedOverlayMatchWidth]="true"
        [cdkConnectedOverlayPush]="true"
        [cdkConnectedOverlayViewportMargin]="8"
        [cdkConnectedOverlayDisableClose]="true"
      >
        <div
          #panel
          tabindex="-1"
          class="nn-msel-drop"
          (focusout)="handleFocusOut($event)"
          (keydown.escape)="handleEscape($event)"
          [id]="panelId"
          [attr.role]="filter() ? 'dialog' : null"
          [attr.aria-label]="filter() ? listboxName() : null"
        >
          @if (filter()) {
            <div class="nn-msel-search">
              <n-icon
                class="nn-msel-search-icon"
                name="search"
                size="xs"
                aria-hidden="true"
              />
              <input
                #filterInput
                type="text"
                class="nn-msel-search-input"
                autocomplete="off"
                [value]="query()"
                [placeholder]="filterPlaceholder()"
                [attr.aria-label]="t.filterItems"
                [attr.aria-controls]="listboxId"
                (input)="setQuery(filterInput.value)"
                (keydown)="handleFilterKeydown($event)"
              />
            </div>
          }
          <div
            class="nn-msel-list"
            [id]="listboxId"
            role="listbox"
            aria-multiselectable="true"
            [attr.aria-label]="listboxName()"
            (keydown)="handleOptionsKeydown($event)"
          >
            @for (group of visibleGroups(); track group.label) {
              @let headingId = listboxId + '-group-' + $index;
              <div
                class="nn-msel-group"
                [attr.role]="group.label ? 'group' : 'presentation'"
                [attr.aria-labelledby]="group.label ? headingId : null"
              >
                @if (group.label) {
                  <div class="nn-msel-group-label" [id]="headingId">
                    {{ group.label }}
                  </div>
                }
                @for (item of group.options; track $index) {
                  @let isSel = isSelected(item.option);
                  <button
                    #optionButton
                    type="button"
                    role="option"
                    class="nn-msel-item"
                    [class.on]="isSel"
                    [attr.aria-selected]="isSel"
                    [attr.aria-disabled]="!isSel && atLimit() ? 'true' : null"
                    [tabIndex]="activeOptionIndex() === item.index ? 0 : -1"
                    [disabled]="isDisabled()"
                    (focus)="activeIndex.set(item.index)"
                    (click)="toggleItem(item.option)"
                  >
                    <span class="nn-msel-check" aria-hidden="true">
                      @if (isSel) {
                        <span class="nn-msel-check-mark">✓</span>
                      }
                    </span>
                    <span><n-match-text [text]="getLabel(item.option)" [query]="query()" /></span>
                  </button>
                }
              </div>
            }
          </div>
          @if (filter()) {
            <div role="status">
              @if (!visibleOptions().length) {
                <p class="nn-msel-empty">{{ t.noMatchingItems }}</p>
              }
            </div>
          }
        </div>
      </ng-template>
    </div>
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
    }
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        position: relative;
      }

      .n-multi-select {
        position: relative;
        width: 100%;
      }

      .n-multi-select__label {
        margin-bottom: var(--n-space-2);
        color: var(--n-text-2);
        font-size: var(--n-font-size-14);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-multi-select__status {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .n-multi-select--disabled .nn-msel-chips {
        opacity: 0.58;
      }

      .n-multi-select--disabled .nn-msel-chips,
      .n-multi-select button:disabled {
        cursor: not-allowed;
      }

      .nn-msel-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 8px 10px;
        background: var(--n-field-bg);
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        min-height: 44px;
        align-items: center;
        cursor: pointer;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      @media (hover: hover) {
        .nn-msel-chips:hover {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .nn-msel-chip {
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 2px 8px;
        border-radius: 99px;
        background: var(--n-color-primary-alpha-10, rgba(66, 133, 244, 0.1));
        border: 1px solid color-mix(in srgb, var(--n-color-primary) 22%, transparent);
        color: var(--n-color-primary-bright);
        font-size: 11px;
        line-height: 1.2;
      }

      .nn-msel-chip-close,
      .nn-msel-trigger {
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font-family: inherit;
        line-height: normal;
        cursor: pointer;
      }

      .nn-msel-chip-close {
        cursor: pointer;
        opacity: 0.6;
        font-size: 14px;
        line-height: 1;
        transition: opacity 120ms;
      }

      @media (hover: hover) {
        .nn-msel-chip-close:hover {
          opacity: 1;
        }
      }

      .nn-msel-placeholder {
        font-size: 13px;
        color: var(--n-text-3);
      }

      .nn-msel-add {
        font-size: 12px;
        color: var(--n-text-3);
        cursor: pointer;
      }

      .nn-msel-drop {
        box-sizing: border-box;
        width: 100%;
        background:
          linear-gradient(var(--n-surface-3), var(--n-surface-3)) padding-box,
          var(--n-gradient-border-primary, var(--n-gradient-border)) border-box;
        border: 1px solid transparent;
        border-radius: var(--n-radius-md);
        overflow: hidden;
        max-height: min(280px, 40dvh);
        box-shadow: var(--n-elevation-3, 0 8px 24px rgba(0, 0, 0, 0.62));
        display: flex;
        flex-direction: column;
      }

      .nn-msel-drop:focus {
        outline: none;
      }

      .nn-msel-item[aria-disabled='true'] {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .nn-msel-clear {
        display: grid;
        place-items: center;
        min-width: max(24px, var(--n-touch-target, 0px));
        min-height: max(24px, var(--n-touch-target, 0px));
        margin-inline-start: auto;
        padding: 0;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-2);
        cursor: pointer;
      }

      .nn-msel-search {
        position: relative;
        flex: none;
        padding: 8px;
        border-bottom: 1px solid var(--n-border-0);
      }

      .nn-msel-search-icon {
        position: absolute;
        inset-inline-start: 18px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--n-text-2);
        pointer-events: none;
      }

      .nn-msel-search-input {
        box-sizing: border-box;
        width: 100%;
        min-height: max(34px, var(--n-touch-target, 0px));
        padding: 0 10px;
        padding-inline-start: 30px;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-sm);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        font-size: var(--n-font-size-13);
        outline: none;
      }

      .nn-msel-search-input::placeholder {
        color: var(--n-text-2);
      }

      .nn-msel-search-input:focus {
        border-color: var(--n-field-border-focus);
      }

      .nn-msel-list {
        min-height: 0;
        overflow-y: auto;
      }

      .nn-msel-group {
        display: flex;
        flex-direction: column;
      }

      .nn-msel-group-label {
        padding: 10px 14px 4px;
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        font-weight: var(--n-font-weight-semibold);
      }

      .nn-msel-empty {
        margin: 0;
        padding: 16px;
        color: var(--n-text-2);
        font-size: var(--n-font-size-13);
        text-align: center;
      }

      .nn-msel-item {
        flex: none;
        padding: 9px 14px;
        border: 0;
        background: transparent;
        font-family: inherit;
        font-size: 13px;
        color: var(--n-text-2);
        cursor: pointer;
        transition: background 120ms;
        display: flex;
        align-items: center;
        gap: 10px;
        text-align: start;
        min-height: var(--n-touch-target, auto);
        box-sizing: border-box;
      }

      .n-multi-select button:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      @media (hover: hover) {
        .nn-msel-item:hover {
          background: rgb(var(--n-ink) / 0.04);
          color: var(--n-text-1);
        }
      }

      .nn-msel-item.on {
        background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
        color: var(--n-color-primary-bright);
      }

      .nn-msel-check {
        width: 16px;
        height: 16px;
        border-radius: 4px;
        border: 1.5px solid var(--n-border-2);
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 150ms;
        box-sizing: border-box;
      }

      .nn-msel-item.on .nn-msel-check {
        background: var(
          --n-gradient-primary-secondary,
          linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)
        );
        border-color: transparent;
      }

      .nn-msel-check-mark {
        font-size: 9px;
        color: #fff;
        font-weight: 700;
        line-height: 1;
      }

      .n-multi-select--invalid .nn-msel-chips {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }
    `,
  ],
})
export class NMultiSelect<T = unknown> implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly triggerButton =
    viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly optionButtons =
    viewChildren<ElementRef<HTMLButtonElement>>('optionButton');

  /** Visible label of the field. */
  readonly label = input('');
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Text of the button that opens the options. */
  readonly placeholder = input<string>(this.t.addOption);
  /** Options to choose from: strings or objects. */
  readonly options = input<readonly T[]>([]);
  /** Property with the text of each option when options are objects. */
  readonly field = input<(keyof T & string) | undefined>(undefined);
  /** Property with the heading to show each option under. */
  readonly groupField = input<(keyof T & string) | undefined>(undefined);
  /** Shows a search box above the options. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Placeholder text of the search box. */
  readonly filterPlaceholder = input(this.t.filterItemsPlaceholder);
  /** Shows a button that empties the field. Never shown in required fields. */
  readonly clearable = input(false, { transform: booleanAttribute });
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });

  /** Most options that the user can choose. `0` has no limit. */
  readonly maxSelected = input(0, { transform: numberAttribute });

  /** Selected options. */
  readonly value = model<T[]>([]);
  /** Emitted with all selected options when the selection changes. */
  readonly select = output<T[]>();

  readonly isOpen = signal(false);

  protected readonly overlayPositions = FIELD_PANEL_POSITIONS;
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly overlay = viewChild(CdkConnectedOverlay);
  protected readonly atLimit = computed(
    () =>
      this.maxSelected() > 0 &&
      this.selectedItems().length >= this.maxSelected(),
  );

  private readonly filterInput =
    viewChild<ElementRef<HTMLInputElement>>('filterInput');
  protected readonly query = signal('');
  protected readonly visibleGroups = computed(() => {
    const query = this.filter() ? this.query().trim() : '';
    const groupField = this.groupField();
    return groupOptions(
      this.options(),
      (option) => (groupField ? String(option[groupField] ?? '') : undefined),
      (option) => !query || matchesQuery(this.getLabel(option), query),
    );
  });
  /** Options in the order in which the list shows them. */
  protected readonly visibleOptions = computed(() =>
    this.visibleGroups().flatMap((group) =>
      group.options.map(({ option }) => option),
    ),
  );
  protected readonly canClear = computed(
    () =>
      this.clearable() &&
      !this.required() &&
      !this.isLocked() &&
      this.selectedItems().length > 0,
  );
  protected readonly activeIndex = signal(0);
  protected readonly activeOptionIndex = computed(() =>
    Math.min(this.activeIndex(), Math.max(0, this.visibleOptions().length - 1)),
  );
  private readonly controlId = `n-multi-select-${inject(APP_ID)}-${++inject(MULTI_SELECT_IDS).next}`;
  protected readonly listboxId = `${this.controlId}-options`;
  protected readonly panelId = `${this.controlId}-panel`;
  protected readonly selectionStatusId = `${this.controlId}-selection`;
  protected readonly messageId = `${this.controlId}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  protected readonly popupVisible = computed(
    () => this.isOpen() && !this.isLocked() && this.options().length > 0,
  );
  protected readonly triggerText = computed(() =>
    this.selectedItems().length ? this.t.addOption : this.placeholder(),
  );
  protected readonly listboxName = computed(
    () =>
      this.label() ||
      (this.placeholder() === this.t.addOption
        ? this.t.options
        : this.placeholder() || this.t.options),
  );
  protected readonly triggerName = computed(() => {
    const label = this.label() || this.placeholder();
    const name =
      label && this.required() ? `${label} (${this.t.required})` : label;
    const text = this.triggerText();
    return name && text && label !== text
      ? `${name}, ${text}`
      : name || text || this.t.chooseOptions;
  });

  private readonly typeahead = new OptionTypeahead();
  private readonly formValue = signal<T[] | undefined>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  private onChange: (value: T[]) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    // The chips can take one more row, and the panel goes below them.
    afterRenderEffect(() => {
      this.selectedItems();
      if (this.popupVisible()) {
        this.overlay()?.overlayRef?.updatePosition();
      }
    });
  }

  writeValue(value: unknown): void {
    this.formValue.set(Array.isArray(value) ? [...value] : []);
  }

  registerOnChange(onChange: (value: T[]) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
    if (disabled) {
      this.closeDropdown();
    }
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (!this.contains(event.relatedTarget as Node | null)) {
      this.onTouched();
      this.closeDropdown();
    }
  }

  /** Whether a node is part of the field or of its panel, which is elsewhere. */
  private contains(node: Node | null): boolean {
    return (
      this.elementRef.nativeElement.contains(node) ||
      !!this.panel()?.nativeElement.contains(node)
    );
  }

  protected keepFocusInChips(event: MouseEvent): void {
    if (!(event.target as Element | null)?.closest('button')) {
      event.preventDefault();
    }
  }

  selectedItems(): T[] {
    return this.formValue() ?? this.value() ?? [];
  }

  toggleDropdown(): void {
    if (this.popupVisible()) {
      this.closeDropdown();
    } else {
      this.openDropdown();
    }
  }

  protected handleTriggerKeydown(event: KeyboardEvent): void {
    const last = this.selectedItems().at(-1);
    if (event.key === 'Backspace' && last !== undefined) {
      event.preventDefault();
      this.removeItem(last);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }
    if (this.isLocked() || this.options().length === 0) {
      return;
    }
    event.preventDefault();
    if (this.popupVisible()) {
      this.focusOption(this.activeOptionIndex());
    } else {
      this.openDropdown(
        event.key === 'ArrowUp' ? this.visibleOptions().length - 1 : undefined,
      );
    }
  }

  protected handleFilterKeydown(event: KeyboardEvent): void {
    if (event.isComposing) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.focusOption(0);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.focusOption(this.visibleOptions().length - 1);
        break;
      case 'Enter':
        // Otherwise it would submit the form.
        event.preventDefault();
        break;
      case 'Tab':
        if (event.shiftKey) {
          event.preventDefault();
          this.closeAndFocusTrigger();
        } else if (!this.visibleOptions().length) {
          this.closeAndFocusTrigger();
        }
        break;
    }
  }

  protected setQuery(query: string): void {
    this.query.set(query);
    this.activeIndex.set(0);
  }

  protected clear(): void {
    this.triggerButton()?.nativeElement.focus();
    this.commit([]);
  }

  protected handleOptionsKeydown(event: KeyboardEvent): void {
    const index = this.activeOptionIndex();
    const last = this.visibleOptions().length - 1;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.focusOption(Math.min(index + 1, last));
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (index === 0 && this.filter()) {
          this.filterInput()?.nativeElement.focus();
        } else {
          this.focusOption(Math.max(index - 1, 0));
        }
        break;
      case 'Home':
        event.preventDefault();
        this.focusOption(0);
        break;
      case 'End':
        event.preventDefault();
        this.focusOption(last);
        break;
      case 'Tab':
        // With a search box, the browser moves the focus to it.
        if (event.shiftKey && !this.filter()) {
          event.preventDefault();
          this.closeAndFocusTrigger();
        } else if (!event.shiftKey) {
          // The panel is at the end of the page. From the field, the browser
          // goes on to the next one.
          this.closeAndFocusTrigger();
        }
        break;
      default:
        this.searchOptions(event);
    }
  }

  protected handleEscape(event: Event): void {
    if (this.popupVisible()) {
      event.preventDefault();
      event.stopPropagation();
      this.closeAndFocusTrigger();
    }
  }

  private openDropdown(index?: number): void {
    if (this.isLocked() || this.options().length === 0) {
      return;
    }
    this.activeIndex.set(
      index ??
        Math.max(
          0,
          this.visibleOptions().findIndex((option) => this.isSelected(option)),
        ),
    );
    this.isOpen.set(true);
    afterNextRender(
      () => {
        if (!this.popupVisible()) {
          return;
        }
        if (this.filter() && index === undefined) {
          this.filterInput()?.nativeElement.focus();
        } else {
          this.focusOption(this.activeOptionIndex());
        }
      },
      { injector: this.injector },
    );
  }

  private closeDropdown(): void {
    this.isOpen.set(false);
    this.query.set('');
    this.typeahead.reset();
  }

  private closeAndFocusTrigger(): void {
    this.closeDropdown();
    this.triggerButton()?.nativeElement.focus();
  }

  private focusOption(index: number): void {
    this.optionButtons()[index]?.nativeElement.focus();
  }

  private searchOptions(event: KeyboardEvent): void {
    const index = this.typeahead.find(
      event,
      this.visibleOptions(),
      this.activeOptionIndex(),
      (option) => this.getLabel(option),
    );
    if (index >= 0) {
      this.focusOption(index);
    }
  }

  toggleItem(option: T): void {
    if (this.isLocked()) {
      return;
    }
    const current = [...this.selectedItems()];
    const index = current.findIndex((item) => this.isEqual(item, option));

    if (index === -1) {
      if (this.atLimit()) {
        return;
      }
      current.push(option);
    } else {
      current.splice(index, 1);
    }

    this.commit(current);
  }

  removeItem(item: T): void {
    if (this.isLocked()) {
      return;
    }
    const current = [...this.selectedItems()];
    const index = current.findIndex((selected) => this.isEqual(selected, item));
    if (index !== -1) {
      current.splice(index, 1);
      this.commit(current);
    }
  }

  isSelected(option: T): boolean {
    return this.selectedItems().some((item) => this.isEqual(item, option));
  }

  getLabel(item: T): string {
    if (item && typeof item === 'object') {
      const field = this.field();
      return field ? String(item[field] ?? '') : JSON.stringify(item);
    }
    return String(item ?? '');
  }

  private isEqual(a: T, b: T): boolean {
    if (a && typeof a === 'object' && b && typeof b === 'object') {
      const field = this.field();
      return field
        ? a[field] === b[field]
        : JSON.stringify(a) === JSON.stringify(b);
    }
    return a === b;
  }

  private commit(value: T[]): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(value);
      this.onChange(value);
    }
    this.value.set(value);
    this.select.emit(value);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent): void {
    if (!this.contains(event.target as Node | null)) {
      this.closeDropdown();
    }
  }
}
