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
  NgZone,
  output,
  Renderer2,
  signal,
  viewChild,
  ViewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import {
  injectFieldId,
  NFieldMessage,
  NRequiredMark,
} from '../forms/field-parts.js';
import { FIELD_PANEL_POSITIONS } from '../forms/panel-positions.js';
import { matchRange } from '../forms/option-groups.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { provideHostDirection } from '../overlay/direction.js';

/**
 * Text field that suggests options while the user types. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-autocomplete',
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
      useExisting: forwardRef(() => NAutoComplete),
      multi: true,
    },
    provideHostDirection(),
  ],
  template: `
    <div
      class="n-autocomplete"
      [class.n-autocomplete--invalid]="!!fieldError()"
      [class.n-autocomplete--disabled]="isDisabled()"
    >
      @if (label()) {
        <label class="n-autocomplete__label" [for]="inputId"
          >{{ label() }}
          @if (required()) {
            <n-required-mark />
          }
        </label>
      }
      <div class="n-search" cdkOverlayOrigin #origin="cdkOverlayOrigin">
        <n-icon
          name="search"
          class="n-search-ico"
          size="sm"
          aria-hidden="true"
        />
        <input
          #inputEl
          type="text"
          autocomplete="off"
          role="combobox"
          aria-autocomplete="list"
          [id]="inputId"
          [attr.aria-label]="label() ? null : placeholder() || t.search"
          [attr.aria-expanded]="popupVisible()"
          [attr.aria-controls]="popupVisible() ? listboxId : null"
          [attr.aria-activedescendant]="
            popupVisible() ? optionId(visibleActiveIndex()) : null
          "
          [placeholder]="placeholder()"
          [value]="displayValue()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [required]="required()"
          [attr.aria-invalid]="fieldError() ? 'true' : null"
          [attr.aria-describedby]="descriptionId()"
          (input)="onInput(inputEl.value)"
          (select)="$event.stopPropagation()"
          (focus)="onFocus()"
          (blur)="handleBlur()"
          (keydown)="onKeyDown($event)"
          class="nn-input"
        />
      </div>

      <!-- Without a backdrop, so the user can keep using the text field. -->
      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOpen]="popupVisible()"
        [cdkConnectedOverlayOrigin]="origin"
        [cdkConnectedOverlayPositions]="overlayPositions"
        [cdkConnectedOverlayMatchWidth]="true"
        [cdkConnectedOverlayDisableClose]="true"
      >
        <div
          #panel
          class="nn-ac-drop"
          [id]="listboxId"
          role="listbox"
          [attr.aria-label]="label() || placeholder() || t.suggestions"
          (mousedown)="$event.preventDefault()"
        >
          @for (item of suggestions(); track $index) {
            @let active = $index === visibleActiveIndex();
            @let optionLabel = getLabel(item);
            <div
              class="nn-ac-item"
              role="option"
              [id]="optionId($index)"
              [class.on]="active"
              [attr.aria-selected]="active"
              [attr.aria-label]="optionLabel"
              (click)="selectItem(item)"
              (mouseenter)="activeIndex.set($index)"
            >
              <n-icon
                name="box"
                class="nn-ac-item-ico"
                size="sm"
                aria-hidden="true"
              />
              <span>
                @let parts = getParts(optionLabel, query());
                <span>{{ parts.prefix }}</span>
                <span class="nn-ac-hl">{{ parts.match }}</span>
                <span>{{ parts.suffix }}</span>
              </span>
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

      .n-autocomplete {
        position: relative;
        width: 100%;
      }

      .n-autocomplete__label {
        display: block;
        margin-bottom: var(--n-space-2);
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-search {
        position: relative;
        width: 100%;
      }

      .n-search-ico {
        position: absolute;
        inset-inline-start: 13px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--n-text-3);
        pointer-events: none;
      }

      .nn-input {
        width: 100%;
        min-width: 0;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        letter-spacing: 0;
        outline: none;
        height: 44px;
        padding: 0 14px;
        padding-inline-start: 38px;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      .nn-input::placeholder {
        color: var(--n-field-placeholder);
      }

      @media (hover: hover) {
        .nn-input:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .nn-input:focus-visible {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .nn-ac-drop {
        box-sizing: border-box;
        width: 100%;
        background:
          linear-gradient(var(--n-surface-3), var(--n-surface-3)) padding-box,
          var(--n-gradient-border-primary, var(--n-gradient-border)) border-box;
        border: 1px solid transparent;
        border-radius: var(--n-radius-md);
        max-height: min(280px, 40dvh);
        overflow-y: auto;
        overscroll-behavior: contain;
        box-shadow: var(--n-elevation-3, 0 8px 24px rgba(0, 0, 0, 0.62));
        display: flex;
        flex-direction: column;
      }

      .nn-ac-item {
        padding: 9px 14px;
        font-size: 13px;
        color: var(--n-text-2);
        cursor: pointer;
        transition: background 120ms;
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: var(--n-touch-target, auto);
        flex-shrink: 0;
        box-sizing: border-box;
      }

      .nn-ac-item.on {
        background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .nn-ac-item:hover {
          background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
          color: var(--n-text-1);
        }
      }

      .nn-ac-item-ico {
        color: var(--n-text-3);
        flex-shrink: 0;
      }

      .nn-ac-hl {
        color: var(--n-color-primary-bright);
        font-weight: 600;
      }

      .n-autocomplete--disabled {
        opacity: 0.58;
      }

      .n-autocomplete--disabled .nn-input {
        cursor: not-allowed;
      }

      .n-autocomplete--invalid .nn-input {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }
    `,
  ],
})
export class NAutoComplete implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  private readonly elementRef = inject(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly injector = inject(Injector);
  private readonly zone = inject(NgZone);
  private readonly overlay = viewChild(CdkConnectedOverlay);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  protected readonly overlayPositions = FIELD_PANEL_POSITIONS;

  /** Accessible visible field label. */
  readonly label = input('');
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Input placeholder text. */
  readonly placeholder = input<string>('');
  /** Filtered array of strings or objects. */
  readonly suggestions = input<readonly any[]>([]);
  /** Object property name used for label extraction. */
  readonly field = input<string | undefined>(undefined);
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });

  /** Selected suggestion, or the typed text. */
  readonly value = model<any>(null);
  /** Emits the user query string on input. */
  readonly completeMethod = output<string>();
  /** Emits the chosen suggestion item. */
  readonly select = output<any>();

  readonly query = signal('');
  readonly isOpen = signal(false);
  readonly activeIndex = signal(0);

  private readonly formValue = signal<unknown>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly inputId = injectFieldId('autocomplete');
  protected readonly listboxId = `${this.inputId}-listbox`;
  private readonly messageId = `${this.inputId}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  protected readonly popupVisible = computed(
    () => this.isOpen() && !this.isLocked() && this.suggestions().length > 0,
  );
  protected readonly visibleActiveIndex = computed(() => {
    const index = this.activeIndex();
    return index >= 0 && index < this.suggestions().length ? index : 0;
  });

  @ViewChild('inputEl') inputEl!: ElementRef<any>;

  constructor() {
    // The list has no backdrop, so the containers of the field still scroll.
    effect((onCleanup) => {
      if (this.popupVisible()) {
        onCleanup(
          this.zone.runOutsideAngular(() =>
            this.renderer.listen(
              'document',
              'scroll',
              (event: Event) => this.followField(event),
              { capture: true, passive: true },
            ),
          ),
        );
      }
    });
    afterRenderEffect({
      mixedReadWrite: () => {
        // A longer or shorter list may fit on the other side of the field.
        this.suggestions();
        if (this.popupVisible()) {
          this.overlay()?.overlayRef?.updatePosition();
        }
      },
    });
  }

  protected optionId(index: number): string {
    return `${this.inputId}-option-${index}`;
  }

  writeValue(value: unknown): void {
    this.formValue.set(value ?? null);
    this.query.set('');
    this.activeIndex.set(0);
    this.isOpen.set(false);
    if (this.inputEl) {
      this.renderer.setProperty(
        this.inputEl.nativeElement,
        'value',
        this.displayValue(),
      );
    }
  }

  registerOnChange(onChange: (value: unknown) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
    if (disabled) {
      this.isOpen.set(false);
    }
  }

  protected handleBlur(): void {
    this.isOpen.set(false);
    this.onTouched();
  }

  onInput(val: string): void {
    if (this.isLocked()) {
      return;
    }
    this.query.set(val);
    this.activeIndex.set(0);
    this.isOpen.set(true);
    this.commit(val);
    this.completeMethod.emit(val);
  }

  onFocus(): void {
    if (!this.isLocked() && (this.query() || this.suggestions().length > 0)) {
      this.isOpen.set(true);
    }
  }

  selectItem(item: any): void {
    if (this.isLocked()) {
      return;
    }
    const label = this.getLabel(item);
    this.query.set(label);
    this.isOpen.set(false);
    this.commit(item);
    this.select.emit(item);
  }

  displayValue(): string {
    const formValue = this.formValue();
    const val = formValue === undefined ? this.value() : formValue;
    if (!val) return '';
    return this.getLabel(val);
  }

  getLabel(item: any): string {
    if (item && typeof item === 'object') {
      const f = this.field();
      return f ? item[f] : JSON.stringify(item);
    }
    return String(item ?? '');
  }

  getParts(
    label: string,
    query: string,
  ): { prefix: string; match: string; suffix: string } {
    const [start, end] = matchRange(label, query) ?? [label.length, label.length];
    return {
      prefix: label.slice(0, start),
      match: label.slice(start, end),
      suffix: label.slice(end),
    };
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.isLocked() || event.isComposing) {
      return;
    }

    const open = this.popupVisible();
    if (event.key === 'Escape') {
      this.isOpen.set(false);
      if (open) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }

    const count = this.suggestions().length;
    if (count === 0) {
      return;
    }
    const activeIndex = this.visibleActiveIndex();
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.moveTo(open ? (activeIndex + 1) % count : 0);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.moveTo(open ? (activeIndex - 1 + count) % count : count - 1);
        break;
      case 'Enter':
        if (open) {
          event.preventDefault();
          this.selectItem(this.suggestions()[activeIndex]);
        }
        break;
    }
  }

  /** Opens the list at an option and scrolls the list to show it. */
  private moveTo(index: number): void {
    this.activeIndex.set(index);
    this.isOpen.set(true);
    afterNextRender(
      () =>
        this.panel()
          ?.nativeElement.querySelector('.nn-ac-item.on')
          ?.scrollIntoView({ block: 'nearest' }),
      { injector: this.injector },
    );
  }

  /** Moves the list with the field, and closes it when the field scrolls away. */
  private followField(event: Event): void {
    const field: HTMLElement = this.inputEl.nativeElement;
    const container = event.target as HTMLElement;
    // The overlay follows the scroll of the page by itself.
    if (container === (field.ownerDocument as Node) || !container.contains(field)) {
      return;
    }
    const inner = field.getBoundingClientRect();
    const outer = container.getBoundingClientRect();
    if (
      inner.bottom <= outer.top ||
      inner.top >= outer.bottom ||
      inner.right <= outer.left ||
      inner.left >= outer.right
    ) {
      this.isOpen.set(false);
    } else {
      this.overlay()?.overlayRef?.updatePosition();
    }
  }

  private commit(value: unknown): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(value);
      this.onChange(value);
    }
    this.value.set(value);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: any): void {
    if (
      !this.elementRef.nativeElement.contains(event.target) &&
      !this.panel()?.nativeElement.contains(event.target)
    ) {
      this.isOpen.set(false);
    }
  }
}
