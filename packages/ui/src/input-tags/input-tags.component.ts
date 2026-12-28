import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import { injectFieldId, NRequiredMark } from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';

/** Field that turns typed text into tags. Works with Angular forms. */
@Component({
  selector: 'n-input-tags',
  standalone: true,
  imports: [NIcon, NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NInputTags),
      multi: true,
    },
  ],
  template: `
    <div
      class="n-input-tags"
      [class.n-input-tags--disabled]="isDisabled()"
      [attr.aria-disabled]="isDisabled() || null"
      [class.n-input-tags--invalid]="!!fieldError()"
      [class.n-input-tags--focused]="focused()"
    >
      @if (label()) {
        <label class="n-input-tags__label" [for]="inputId"
          >{{ label() }}@if (required()) {<n-required-mark />}</label
        >
      }

      <div
        class="n-input-tags__box"
        (click)="focusInput()"
      >
        <div class="n-input-tags__list">
          @if (currentTags().length > 0) {
            <div class="n-input-tags__chips" role="list" [attr.aria-label]="label() || t.tags">
              @for (tag of currentTags(); track tag + '-' + $index) {
                <span class="n-input-tags__chip" role="listitem">
                  <span class="n-input-tags__chip-text">{{ tag }}</span>
                  @if (!isLocked()) {
                    <button
                      type="button"
                      class="n-input-tags__chip-remove"
                      [attr.aria-label]="t.removeItem(tag)"
                      (click)="removeAt($index, $event)"
                    >
                      <n-icon name="x" size="xs" aria-hidden="true" />
                    </button>
                  }
                </span>
              }
            </div>
          }

          <input
            #textInput
            type="text"
            class="n-input-tags__input"
            [id]="inputId"
            [attr.aria-label]="label() ? null : ariaLabel()"
            [value]="draft()"
            [disabled]="isDisabled()"
            [readOnly]="readonly() || isAtMax()"
            [placeholder]="currentTags().length === 0 ? placeholder() : (isAtMax() ? t.tagLimitReached : t.addTagPlaceholder)"
            [attr.aria-required]="required() ? 'true' : null"
            [attr.aria-invalid]="fieldError() ? 'true' : null"
            [attr.aria-describedby]="hint() || fieldError() ? messageId : null"
            (focus)="focused.set(true)"
            (blur)="onBlur()"
            (input)="onDraftInput(textInput, $event)"
            (keydown)="onKeydown($event)"
            (paste)="onPaste($event)"
          />
        </div>

        @if (clearable() && currentTags().length > 0 && !isLocked()) {
          <button
            type="button"
            class="n-input-tags__clear"
            [attr.aria-label]="t.clearTags"
            (click)="clearAll($event)"
          >
            <n-icon name="x" size="xs" aria-hidden="true" />
          </button>
        }
      </div>

      @if (fieldError() || hint() || maxTags() !== null) {
        <div class="n-input-tags__footer">
          <span
            class="n-input-tags__message"
            [class.n-input-tags__message--error]="!!fieldError()"
            [id]="messageId"
          >
            {{ fieldError() || hint() }}
          </span>
          @if (maxTags() !== null) {
            <span class="n-input-tags__count">
              <bdi dir="ltr">{{ currentTags().length }} / {{ maxTags() }}</bdi>
            </span>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-input-tags {
        width: 100%;
      }

      .n-input-tags__label {
        display: block;
        margin-bottom: var(--n-space-2, 8px);
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold, 600);
      }

      .n-input-tags__box {
        min-height: 44px;
        padding: 6px 10px;
        display: flex;
        align-items: center;
        gap: 8px;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        cursor: text;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-input-tags:not(.n-input-tags--disabled) .n-input-tags__box:hover {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-input-tags--focused .n-input-tags__box {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-input-tags--invalid .n-input-tags__box {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      .n-input-tags--disabled .n-input-tags__box {
        opacity: 0.56;
        cursor: not-allowed;
      }

      .n-input-tags__list {
        flex: 1;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }

      .n-input-tags__chips {
        display: contents;
      }

      .n-input-tags__chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        max-width: 100%;
        padding-block: 3px;
        padding-inline: 10px 8px;
        border-radius: var(--n-radius-full, 999px);
        background: color-mix(in srgb, var(--n-color-secondary) 16%, transparent);
        border: 1px solid color-mix(in srgb, var(--n-color-secondary) 34%, transparent);
        color: var(--n-text-1);
        font-size: 12.5px;
        font-weight: 500;
        line-height: 1.3;
      }

      .n-input-tags__chip-text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-input-tags__chip-remove {
        border: 0;
        background: transparent;
        color: var(--n-text-2);
        padding: 0;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background 120ms ease, color 120ms ease;
      }

      @media (hover: hover) {
        .n-input-tags__chip-remove:hover {
          background: rgb(var(--n-ink) / 0.12);
          color: var(--n-text-1);
        }
      }

      .n-input-tags__chip-remove:focus-visible,
      .n-input-tags__clear:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: 1px;
      }

      .n-input-tags__input {
        flex: 1;
        min-width: 96px;
        border: 0;
        background: transparent;
        color: var(--n-text-1);
        font: inherit;
        font-size: var(--n-font-size-14, 0.875rem);
        outline: none;
        padding: 3px 2px;
      }

      .n-input-tags__input::placeholder {
        color: var(--n-field-placeholder);
      }

      .n-input-tags__clear {
        border: 0;
        background: transparent;
        color: var(--n-text-2);
        width: 22px;
        height: 22px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        position: relative;
      }

      /* Larger touch area that does not change the layout. */
      .n-input-tags__clear::after {
        content: '';
        position: absolute;
        inset: min(0px, calc((100% - var(--n-touch-target, 0px)) / 2));
      }

      @media (hover: hover) {
        .n-input-tags__clear:hover {
          background: var(--n-surface-4);
          color: var(--n-text-1);
        }
      }

      .n-input-tags__footer {
        margin-top: var(--n-space-2);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .n-input-tags__message {
        font-size: var(--n-font-size-12);
        line-height: 1.5;
        color: var(--n-text-2);
      }

      .n-input-tags__message--error {
        color: var(--n-color-danger);
      }

      .n-input-tags__count {
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-11);
        color: var(--n-text-2);
        white-space: nowrap;
        flex-shrink: 0;
      }
    `,
  ],
})
export class NInputTags implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** Visible field label. */
  readonly label = input('');
  /** Accessible name when there is no visible `label`. */
  readonly ariaLabel = input(this.t.addTag);
  /** Text shown while the field is empty. */
  readonly placeholder = input(this.t.typeAndEnter);
  /** Delimiter character that splits typed or pasted tags. */
  readonly separator = input<string>(',');
  /** Optional maximum chip count with live counter. */
  readonly maxTags = input<number | null>(null);
  /** Permits duplicate tag entries when true. */
  readonly allowDuplicates = input(false, { transform: booleanAttribute });
  /** Commits pending draft text on blur. */
  readonly addOnBlur = input(true, { transform: booleanAttribute });
  /** Displays button to clear all tags. */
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

  /** Current tags. */
  readonly value = model<string[]>([]);
  /** Emitted with each tag that is added. */
  readonly tagAdd = output<string>();
  /** Emitted with each tag that is removed. */
  readonly tagRemove = output<string>();

  protected readonly inputId = injectFieldId('input-tags');
  protected readonly messageId = `${this.inputId}-msg`;

  private readonly textInput =
    viewChild<ElementRef<HTMLInputElement>>('textInput');

  private readonly formValue = signal<string[] | undefined>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly draft = signal('');
  protected readonly focused = signal(false);

  private onChange: (value: string[]) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );

  protected readonly currentTags = computed<string[]>(
    () => this.formValue() ?? this.value(),
  );

  protected readonly isAtMax = computed(() => {
    const limit = this.maxTags();
    return limit !== null && this.currentTags().length >= limit;
  });

  writeValue(value: unknown): void {
    this.formValue.set(
      Array.isArray(value) ? value.map((item) => String(item)) : [],
    );
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  focusInput(): void {
    if (!this.isDisabled()) {
      this.textInput()?.nativeElement.focus();
    }
  }

  protected onBlur(): void {
    this.focused.set(false);
    if (this.addOnBlur() && this.draft().trim()) {
      this.commitTokens(this.draft());
    }
    this.onTouched();
  }

  protected onDraftInput(field: HTMLInputElement, event: Event): void {
    this.draft.set(field.value);
    const sep = this.separator();
    // On-screen keyboards do not say which key was pressed.
    if (sep && field.value.includes(sep) && !(event as InputEvent).isComposing) {
      this.commitTokens(field.value);
      field.value = this.draft();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.isLocked() || event.isComposing) {
      return;
    }
    const sep = this.separator();
    if (event.key === 'Enter' || (sep && event.key === sep)) {
      if (this.draft().trim()) {
        event.preventDefault();
        this.commitTokens(this.draft());
      }
    } else if (
      event.key === 'Backspace' &&
      this.draft().length === 0 &&
      this.currentTags().length > 0
    ) {
      this.removeAt(this.currentTags().length - 1);
    }
  }

  protected onPaste(event: ClipboardEvent): void {
    if (this.isLocked()) {
      return;
    }
    const text = event.clipboardData?.getData('text') ?? '';
    const sep = this.separator();
    if (sep && text.includes(sep)) {
      event.preventDefault();
      this.commitTokens(text);
    }
  }

  protected removeAt(index: number, event?: MouseEvent): void {
    event?.stopPropagation();
    if (this.isLocked()) {
      return;
    }
    const current = this.currentTags();
    if (index < 0 || index >= current.length) {
      return;
    }
    const removed = current[index];
    const next = current.filter((_, idx) => idx !== index);
    this.updateTags(next);
    this.keepKeyboardFocus(event);
    this.tagRemove.emit(removed);
  }

  protected clearAll(event: MouseEvent): void {
    event.stopPropagation();
    if (this.isLocked()) {
      return;
    }
    this.updateTags([]);
    this.draft.set('');
    this.keepKeyboardFocus(event);
  }

  /** The pressed button goes away. A pointer must not open the on-screen keyboard. */
  private keepKeyboardFocus(event?: MouseEvent): void {
    if (event?.detail === 0) {
      this.focusInput();
    }
  }

  private commitTokens(raw: string): void {
    const sep = this.separator();
    const parts = (sep ? raw.split(sep) : [raw])
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    if (parts.length === 0) {
      this.draft.set('');
      return;
    }

    const next = [...this.currentTags()];
    const limit = this.maxTags();
    const added: string[] = [];

    for (const part of parts) {
      if (limit !== null && next.length >= limit) {
        break;
      }
      if (!this.allowDuplicates() && next.includes(part)) {
        continue;
      }
      next.push(part);
      added.push(part);
    }

    this.draft.set('');
    if (added.length > 0) {
      this.updateTags(next);
      for (const tag of added) {
        this.tagAdd.emit(tag);
      }
    }
  }

  private updateTags(next: string[]): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(next);
      this.onChange(next);
    }
    this.value.set(next);
  }
}
