import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  type ConnectedPosition,
} from '@angular/cdk/overlay';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import { injectFieldId, NRequiredMark } from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import {
  OptionTypeahead,
  type OptionTypeaheadEvent,
} from '../forms/option-typeahead.js';
import { NMatchText } from '../forms/match-text.component.js';
import { groupOptions, matchesQuery } from '../forms/option-groups.js';
import { FIELD_PANEL_POSITIONS } from '../forms/panel-positions.js';
import { NIcon } from '../icon/icon.component.js';
import { provideHostDirection } from '../overlay/direction.js';
import type { NSelectOption, NSelectSize } from './select.types.js';

type NResolvedSelectOption = NSelectOption & {
  readonly placeholder?: boolean;
};

type NSelectTriggerLike = {
  getBoundingClientRect(): {
    width: number;
  };
  focus?(): void;
};

type NSelectKeyboardEventLike = OptionTypeaheadEvent & {
  preventDefault?: () => void;
  stopPropagation?: () => void;
};

/** Dropdown that selects one option. Works with Angular forms. */
@Component({
  selector: 'n-select',
  standalone: true,
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, NIcon, NMatchText, NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NSelect),
      multi: true,
    },
    provideHostDirection(),
  ],
  template: `
    <div
      class="n-select-field"
      [class.n-select-field--sm]="size() === 'sm'"
      [class.n-select-field--md]="size() === 'md'"
      [class.n-select-field--lg]="size() === 'lg'"
      [class.n-select-field--open]="open()"
      [class.n-select-field--invalid]="!!fieldError()"
      [class.n-select-field--disabled]="isDisabled()"
      [class.n-select-field--clearable]="canClear()"
    >
      @if (label()) {
        <label class="n-select-field__label" [id]="labelId" [for]="triggerId"
          >{{ label() }}
          @if (required()) {
            <n-required-mark />
          }
        </label>
      }

      <div
        class="n-select-field__shell"
        cdkOverlayOrigin
        #origin="cdkOverlayOrigin"
      >
        <button
          #trigger
          type="button"
          class="n-select-field__control"
          [id]="triggerId"
          role="combobox"
          [disabled]="isDisabled()"
          [attr.aria-readonly]="readonly() ? 'true' : null"
          [attr.aria-controls]="
            open() ? (filter() ? panelId : listboxId) : null
          "
          [attr.aria-describedby]="descriptionId()"
          [attr.aria-expanded]="open()"
          [attr.aria-haspopup]="filter() ? 'dialog' : 'listbox'"
          [attr.aria-invalid]="fieldError() ? 'true' : null"
          [attr.aria-labelledby]="label() ? labelId : null"
          [attr.aria-label]="
            label()
              ? null
              : ariaLabel() || (displayLabel() ? null : t.selectOption)
          "
          [attr.aria-required]="required() ? 'true' : null"
          [attr.aria-activedescendant]="
            open() && !filter() && activeIndex() >= 0
              ? optionId(activeIndex())
              : null
          "
          (click)="toggleOpen(trigger)"
          (keydown)="handleTriggerKeydown($event, trigger)"
          (blur)="handleBlur($event)"
        >
          <span
            class="n-select-field__value"
            [class.n-select-field__value--placeholder]="showPlaceholder()"
          >
            {{ displayLabel() }}
          </span>
          <n-icon
            class="n-select-field__icon"
            name="chevron-down"
            size="sm"
            aria-hidden="true"
          />
        </button>
        @if (canClear()) {
          <button
            type="button"
            class="n-select-field__clear"
            [attr.aria-label]="t.clearSelection"
            (click)="clear()"
            (blur)="handleBlur($event)"
          >
            <n-icon name="x" size="xs" aria-hidden="true" />
          </button>
        }
      </div>

      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOpen]="open()"
        [cdkConnectedOverlayOrigin]="origin"
        [cdkConnectedOverlayHasBackdrop]="true"
        [cdkConnectedOverlayBackdropClass]="'cdk-overlay-transparent-backdrop'"
        [cdkConnectedOverlayPositions]="overlayPositions"
        (backdropClick)="close()"
        (detach)="close()"
      >
        <div
          #panel
          class="n-select-field__panel"
          [class.n-select-field__panel--filter]="filter()"
          [id]="panelId"
          [attr.role]="filter() ? 'dialog' : null"
          [attr.aria-label]="
            filter()
              ? label() || ariaLabel() || placeholder() || t.options
              : null
          "
          [style.width.px]="panelWidth()"
          (mousedown)="keepFocus($event)"
        >
          @if (filter()) {
            <div class="n-select-field__search">
              <n-icon
                class="n-select-field__search-icon"
                name="search"
                size="xs"
                aria-hidden="true"
              />
              <input
                #filterInput
                type="text"
                role="combobox"
                class="n-select-field__search-input"
                autocomplete="off"
                aria-autocomplete="list"
                aria-expanded="true"
                [value]="query()"
                [placeholder]="filterPlaceholder()"
                [attr.aria-label]="t.filterItems"
                [attr.aria-controls]="listboxId"
                [attr.aria-activedescendant]="
                  activeIndex() >= 0 ? optionId(activeIndex()) : null
                "
                (input)="setQuery(filterInput.value)"
                (keydown)="handleFilterKeydown($event, trigger)"
                (blur)="handleBlur($event)"
              />
            </div>
          }
          <div
            class="n-select-field__list"
            [id]="listboxId"
            role="listbox"
            [attr.aria-labelledby]="label() ? labelId : null"
            [attr.aria-label]="
              label() ? null : ariaLabel() || placeholder() || t.options
            "
          >
            @for (group of visibleGroups(); track group.label) {
              @let headingId = listboxId + '-group-' + $index;
              <div
                class="n-select-field__group"
                [attr.role]="group.label ? 'group' : 'presentation'"
                [attr.aria-labelledby]="group.label ? headingId : null"
              >
                @if (group.label) {
                  <div class="n-select-field__group-label" [id]="headingId">
                    {{ group.label }}
                  </div>
                }
                @for (item of group.options; track item.option.value) {
                  @let option = item.option;
                  <button
                    type="button"
                    tabindex="-1"
                    class="n-select-field__option"
                    [id]="optionId(item.index)"
                    role="option"
                    [disabled]="option.disabled"
                    [class.n-select-field__option--active]="
                      activeIndex() === item.index
                    "
                    [class.n-select-field__option--selected]="
                      isSelected(option)
                    "
                    [class.n-select-field__option--placeholder]="
                      option.placeholder
                    "
                    [attr.aria-selected]="isSelected(option)"
                    (click)="selectOption(option)"
                    (pointermove)="setActiveIndex(item.index)"
                  >
                    <span><n-match-text [text]="option.label" [query]="option.placeholder ? '' : query()" /></span>
                    @if (isSelected(option) && !option.placeholder) {
                      <n-icon name="check" size="xs" aria-hidden="true" />
                    }
                  </button>
                }
              </div>
            }
          </div>
          @if (filter()) {
            <div class="n-select-field__status" role="status">
              @if (!visibleOptions().length) {
                <p class="n-select-field__empty">{{ t.noMatchingItems }}</p>
              }
            </div>
          }
        </div>
      </ng-template>

      @if (fieldError()) {
        <p
          class="n-select-field__message n-select-field__message--error"
          [id]="messageId"
        >
          {{ fieldError() }}
        </p>
      } @else if (hint()) {
        <p class="n-select-field__message" [id]="messageId">{{ hint() }}</p>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-select-field {
        display: grid;
        gap: var(--n-space-2);
      }

      .n-select-field__label {
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-select-field__shell {
        position: relative;
      }

      .n-select-field__control {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--n-space-3);
        width: 100%;
        min-width: 0;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        letter-spacing: 0;
        text-align: start;
        cursor: pointer;
        outline: none;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast),
          opacity var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-select-field__control:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-select-field--open .n-select-field__control,
      .n-select-field__control:focus-visible {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-select-field--sm .n-select-field__control {
        min-height: max(34px, var(--n-touch-target, 0px));
        padding: 0 var(--n-space-3);
        font-size: var(--n-font-size-13);
      }

      .n-select-field--md .n-select-field__control {
        min-height: 44px;
        padding: 0 var(--n-space-4);
        font-size: var(--n-font-size-14);
      }

      .n-select-field--lg .n-select-field__control {
        min-height: 50px;
        padding: 0 var(--n-space-5);
        font-size: var(--n-font-size-15);
      }

      .n-select-field__value {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-select-field__value--placeholder {
        color: var(--n-text-2);
      }

      .n-select-field__icon {
        flex-shrink: 0;
        color: var(--n-text-2);
        transition:
          color var(--n-transition-fast),
          transform var(--n-transition-fast);
      }

      .n-select-field--open .n-select-field__icon {
        color: var(--n-text-1);
        transform: rotate(180deg);
      }

      .n-select-field--clearable .n-select-field__value {
        padding-inline-end: max(28px, var(--n-touch-target, 0px));
      }

      .n-select-field__clear {
        position: absolute;
        inset-block: 0;
        inset-inline-end: 40px;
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

      .n-select-field__clear:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      .n-select-field__panel {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        max-height: min(280px, 40dvh);
        overflow: hidden;
        border: 1px solid transparent;
        border-radius: var(--n-radius-lg);
        background:
          linear-gradient(var(--n-surface-2), var(--n-surface-2)) padding-box,
          var(--n-gradient-border-subtle) border-box;
        box-shadow: var(--n-elevation-4), var(--n-glow-primary-xs);
        backdrop-filter: blur(18px);
      }

      .n-select-field__panel--filter {
        max-height: min(340px, 50dvh);
      }

      .n-select-field__search {
        position: relative;
        flex: none;
        padding: 8px;
        border-bottom: 1px solid var(--n-border-0);
      }

      .n-select-field__search-icon {
        position: absolute;
        inset-inline-start: 18px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--n-text-2);
        pointer-events: none;
      }

      .n-select-field__search-input {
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

      .n-select-field__search-input::placeholder {
        color: var(--n-text-2);
      }

      .n-select-field__search-input:focus {
        border-color: var(--n-field-border-focus);
      }

      .n-select-field__list {
        display: grid;
        gap: 4px;
        min-height: 0;
        overflow: auto;
        padding: 6px;
      }

      .n-select-field__group {
        display: grid;
        gap: 4px;
      }

      .n-select-field__group-label {
        padding: 8px 10px 2px;
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-select-field__empty {
        margin: 0;
        padding: 6px 16px 18px;
        color: var(--n-text-2);
        font-size: var(--n-font-size-13);
        text-align: center;
      }

      .n-select-field__option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--n-space-3);
        width: 100%;
        min-height: var(--n-touch-target, 40px);
        padding: 0 10px;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-1);
        font: inherit;
        font-size: var(--n-font-size-13);
        text-align: start;
        cursor: pointer;
        transition:
          background var(--n-transition-fast),
          color var(--n-transition-fast),
          opacity var(--n-transition-fast);
      }

      .n-select-field__option--placeholder {
        color: var(--n-text-2);
      }

      .n-select-field__option--active {
        background: rgb(var(--n-ink) / 0.05);
      }

      @media (hover: hover) {
        .n-select-field__option:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.05);
        }
      }

      .n-select-field__option--active {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      .n-select-field__option--selected {
        background: color-mix(in srgb, var(--n-color-primary) 14%, transparent);
        color: var(--n-color-primary-light);
      }

      .n-select-field__option:disabled {
        cursor: not-allowed;
        opacity: 0.42;
      }

      .n-select-field--invalid .n-select-field__control {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      .n-select-field--disabled > :not(.n-select-field__message) {
        opacity: 0.58;
      }

      .n-select-field__message {
        margin: 0;
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        line-height: 1.5;
      }

      .n-select-field__message--error {
        color: var(--n-color-danger);
      }
    `,
  ],
})
export class NSelect implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  readonly selectId = injectFieldId('select');
  readonly triggerId = `${this.selectId}-trigger`;
  readonly labelId = `${this.selectId}-label`;
  readonly listboxId = `${this.selectId}-listbox`;
  protected readonly panelId = `${this.selectId}-panel`;
  readonly messageId = `${this.selectId}-message`;
  readonly overlayPositions: ConnectedPosition[] = FIELD_PANEL_POSITIONS;

  /** Visible label above the trigger. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Text displayed when no value is chosen. */
  readonly placeholder = input<string | undefined>(undefined);
  /** Accessible name when there is no visible `label`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Value of the selected option. */
  readonly value = input('');
  /** Selectable label/value entries. `group` puts them under a heading. */
  readonly options = input<readonly NSelectOption[]>([]);
  /** Height of the field. */
  readonly size = input<NSelectSize>('md');
  /** Prevents opening or changing value. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Shows a search box above the options. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Placeholder text of the search box. */
  readonly filterPlaceholder = input(this.t.filterItemsPlaceholder);
  /** Shows a button that empties the field. Never shown in required fields. */
  readonly clearable = input(false, { transform: booleanAttribute });
  /** Emitted with the new value when the user changes it. */
  readonly valueChange = output<string>();

  private readonly overlay = viewChild(CdkConnectedOverlay);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger =
    viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly filterInput =
    viewChild<ElementRef<HTMLInputElement>>('filterInput');
  protected readonly query = signal('');
  private readonly typeahead = new OptionTypeahead();
  private readonly activeOptionState = signal<
    NResolvedSelectOption | undefined
  >(undefined);
  private readonly openState = signal(false);
  private readonly panelWidthState = signal(0);
  private readonly formValue = signal<string | null | undefined>(undefined);
  private readonly formDisabled = signal(false);
  private readonly standaloneValue = linkedSignal(() => this.value());
  private readonly currentValue = computed(() => {
    const formValue = this.formValue();
    return formValue === undefined ? this.standaloneValue() : formValue;
  });
  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );

  readonly open = computed(
    () =>
      this.openState() &&
      !this.isLocked() &&
      this.resolvedOptions().length > 0,
  );
  readonly panelWidth = this.panelWidthState.asReadonly();
  readonly activeIndex = computed(() => {
    const active = this.activeOptionState();
    const index = active
      ? this.visibleOptions().findIndex(
          (option) =>
            !option.disabled &&
            option.value === active.value &&
            option.placeholder === active.placeholder,
        )
      : -1;
    return index < 0 && this.open() ? this.initialActiveIndex() : index;
  });
  readonly resolvedOptions = computed<readonly NResolvedSelectOption[]>(() => {
    const items: NResolvedSelectOption[] = [];

    if (this.placeholder()) {
      items.push({
        label: this.placeholder() ?? '',
        value: '',
        disabled: this.required(),
        placeholder: true,
      });
    }

    items.push(...this.options());

    return items;
  });
  protected readonly visibleGroups = computed(() => {
    const query = this.filter() ? this.query().trim() : '';
    return groupOptions(
      this.resolvedOptions(),
      (option) => option.group,
      (option) =>
        !query || (!option.placeholder && matchesQuery(option.label, query)),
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
      !!this.currentValue(),
  );
  readonly selectedIndex = computed(() =>
    this.resolvedOptions().findIndex((option) => this.isSelected(option)),
  );
  readonly selectedOption = computed(() => {
    const index = this.selectedIndex();
    return index >= 0 ? this.resolvedOptions()[index] : undefined;
  });
  readonly showPlaceholder = computed(
    () => !this.currentValue() && !!this.placeholder(),
  );
  readonly displayLabel = computed(() => {
    if (this.selectedOption()) {
      return this.selectedOption()!.label;
    }

    if (this.placeholder()) {
      return this.placeholder()!;
    }

    // The first option would look selected after clearing the field.
    return this.formValue() === undefined && !this.clearable()
      ? (this.options()[0]?.label ?? '')
      : '';
  });

  constructor() {
    afterRenderEffect({
      mixedReadWrite: () => this.scrollActiveOptionIntoView(),
    });
  }

  writeValue(value: unknown): void {
    this.formValue.set(typeof value === 'string' ? value : null);
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
    if (disabled) {
      this.close();
    }
  }

  descriptionId(): string | null {
    return this.fieldError() || this.hint() ? this.messageId : null;
  }

  optionId(index: number): string {
    return `${this.selectId}-option-${index}`;
  }

  isSelected(option: NResolvedSelectOption): boolean {
    const value = this.currentValue();
    return value === null
      ? option.placeholder === true
      : option.value === value;
  }

  setActiveIndex(index: number): void {
    const option = this.visibleOptions()[index];
    if (option && !option.disabled) {
      this.activeOptionState.set(option);
    }
  }

  toggleOpen(trigger: NSelectTriggerLike): void {
    if (this.isLocked()) {
      return;
    }

    if (this.open()) {
      this.close();
      return;
    }

    trigger.focus?.();
    this.openMenu(trigger);
  }

  close(): void {
    const filterInput = this.filterInput()?.nativeElement;
    if (
      filterInput &&
      filterInput === filterInput.ownerDocument.activeElement
    ) {
      // Before the panel goes away, so the focus never leaves the field.
      this.trigger()?.nativeElement.focus({ preventScroll: true });
    }
    this.openState.set(false);
    this.query.set('');
    this.activeOptionState.set(undefined);
    this.typeahead.reset();
  }

  protected handleBlur(event: FocusEvent): void {
    const target = event.relatedTarget as Node | null;
    if (target && this.panel()?.nativeElement.contains(target)) {
      return;
    }
    this.close();
    if (!target || !this.host.nativeElement.contains(target)) {
      this.onTouched();
    }
  }

  /** Keeps the focus in the field while the user clicks in the panel. */
  protected keepFocus(event: MouseEvent): void {
    if (event.target !== this.filterInput()?.nativeElement) {
      event.preventDefault();
    }
  }

  protected setQuery(query: string): void {
    this.query.set(query);
    this.activeOptionState.set(undefined);
  }

  protected clear(): void {
    this.trigger()?.nativeElement.focus();
    this.commit('');
  }

  selectOption(option: NResolvedSelectOption): void {
    if (option.disabled || this.isLocked()) {
      return;
    }

    this.commit(option.value);
    this.close();
  }

  private commit(value: string): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(value);
      this.onChange(value);
    } else {
      this.standaloneValue.set(value);
    }
    this.valueChange.emit(value);
  }

  protected handleFilterKeydown(
    event: KeyboardEvent,
    trigger: NSelectTriggerLike,
  ): void {
    // The other keys edit the text of the search box.
    if (
      ['ArrowDown', 'ArrowUp', 'Enter', 'Escape', 'Tab'].includes(event.key)
    ) {
      this.handleTriggerKeydown(event, trigger);
    }
  }

  handleTriggerKeydown(
    event: NSelectKeyboardEventLike,
    trigger: NSelectTriggerLike,
  ): void {
    if (this.isLocked() || event.isComposing) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault?.();
        if (!this.open()) {
          this.openMenu(trigger);
        } else {
          this.moveActive(1);
        }
        break;
      case 'ArrowUp':
        event.preventDefault?.();
        if (!this.open()) {
          this.openMenu(trigger, this.lastEnabledIndex());
        } else {
          this.moveActive(-1);
        }
        break;
      case 'Home':
      case 'End': {
        event.preventDefault?.();
        const index =
          event.key === 'Home'
            ? this.firstEnabledIndex()
            : this.lastEnabledIndex();
        if (this.open()) {
          this.setActiveIndex(index);
        } else {
          this.openMenu(trigger, index);
        }
        break;
      }
      case 'Enter':
      case ' ':
        event.preventDefault?.();
        if (!this.open()) {
          this.openMenu(trigger);
        } else {
          this.selectActiveOption();
        }
        break;
      case 'Escape':
        if (this.open()) {
          event.preventDefault?.();
          event.stopPropagation?.();
          this.close();
        }
        break;
      case 'Tab':
        this.close();
        break;
      default:
        this.searchOptions(event, trigger);
        break;
    }
  }

  private openMenu(trigger: NSelectTriggerLike, preferredIndex?: number): void {
    if (this.resolvedOptions().length === 0) {
      return;
    }
    this.syncPanelWidth(trigger);
    this.activeOptionState.set(
      this.visibleOptions()[preferredIndex ?? this.initialActiveIndex()],
    );
    this.openState.set(true);
    if (this.filter()) {
      afterNextRender(
        () => this.filterInput()?.nativeElement.focus({ preventScroll: true }),
        { injector: this.injector },
      );
    }
  }

  private initialActiveIndex(): number {
    const index = this.query().trim()
      ? -1
      : this.visibleOptions().findIndex((option) => this.isSelected(option));
    const selected = this.visibleOptions()[index];
    return selected && !selected.disabled ? index : this.firstEnabledIndex();
  }

  private searchOptions(
    event: NSelectKeyboardEventLike,
    trigger: NSelectTriggerLike,
  ): void {
    if (this.filter()) {
      this.startFilter(event, trigger);
      return;
    }
    const index = this.typeahead.find(
      event,
      this.visibleOptions(),
      this.open() ? this.activeIndex() : -1,
      (option) => option.label,
      (option) => !!option.disabled,
    );
    if (index < 0) {
      return;
    }
    event.preventDefault?.();
    if (this.open()) {
      this.setActiveIndex(index);
    } else {
      this.openMenu(trigger, index);
    }
  }

  /** Moves what the user types on the field to the search box. */
  private startFilter(
    event: NSelectKeyboardEventLike,
    trigger: NSelectTriggerLike,
  ): void {
    if (
      event.key?.length !== 1 ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey
    ) {
      return;
    }
    event.preventDefault?.();
    // Keys typed before the search box gets the focus also arrive here.
    const query = this.query() + event.key;
    if (!this.open()) {
      this.openMenu(trigger);
    }
    this.setQuery(query);
  }

  private selectActiveOption(): void {
    const index = this.activeIndex();
    if (index < 0) {
      return;
    }

    const option = this.visibleOptions()[index];
    if (!option || option.disabled) {
      return;
    }

    this.selectOption(option);
  }

  private moveActive(step: 1 | -1): void {
    const options = this.visibleOptions();
    if (!options.length) {
      return;
    }

    let index = this.activeIndex();
    if (index < 0) {
      index = step > 0 ? -1 : options.length;
    }

    for (let count = 0; count < options.length; count++) {
      index = (index + step + options.length) % options.length;
      const option = options[index];
      if (!option?.disabled) {
        this.setActiveIndex(index);
        return;
      }
    }
  }

  private firstEnabledIndex(): number {
    return this.visibleOptions().findIndex((option) => !option.disabled);
  }

  private lastEnabledIndex(): number {
    const options = this.visibleOptions();

    for (let index = options.length - 1; index >= 0; index -= 1) {
      if (!options[index]?.disabled) {
        return index;
      }
    }

    return -1;
  }

  private syncPanelWidth(trigger: NSelectTriggerLike): void {
    const nextWidth = Math.ceil(trigger.getBoundingClientRect().width);

    if (nextWidth > 0) {
      this.panelWidthState.set(nextWidth);
    }
  }

  private scrollActiveOptionIntoView(): void {
    if (!this.open()) {
      return;
    }
    const index = this.activeIndex();
    const panel =
      this.overlay()?.overlayRef?.overlayElement.querySelector<HTMLElement>(
        '.n-select-field__list',
      );
    const option = panel?.querySelector(`[id="${this.optionId(index)}"]`);
    if (!panel || !option) {
      return;
    }

    if (index === 0) {
      // Also shows the heading of the first group.
      panel.scrollTop = 0;
      return;
    }
    const panelTop = panel.getBoundingClientRect().top + panel.clientTop;
    const panelBottom = panelTop + panel.clientHeight;
    const bounds = option.getBoundingClientRect();
    if (bounds.top < panelTop) {
      panel.scrollTop += bounds.top - panelTop;
    } else if (bounds.bottom > panelBottom) {
      panel.scrollTop += bounds.bottom - panelBottom;
    }
  }
}
