import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { delegateFieldFocus } from '../forms/field-error.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NativeTextValueAccessor } from '../forms/native-text-value-accessor.js';
import { NIcon } from '../icon/icon.component.js';
import type {
  NPromptInputSize,
  NPromptInputVariant,
} from './prompt-input.types.js';

type NKeyboardEventLike = {
  key?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  isComposing?: boolean;
  preventDefault?: () => void;
};

const optionalNumberAttribute = (value: unknown): number | undefined => {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }

  return numberAttribute(value as number | string);
};

let nextPromptInputId = 0;

/**
 * Text area to write prompts for an AI, with send and clear buttons. Works with
 * Angular forms.
 */
@Component({
  selector: 'n-prompt-input',
  standalone: true,
  imports: [NIcon],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NPromptInput),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    <div
      class="n-prompt-input"
      [class.n-prompt-input--md]="size() === 'md'"
      [class.n-prompt-input--lg]="size() === 'lg'"
      [class.n-prompt-input--default]="variant() === 'default'"
      [class.n-prompt-input--surface]="variant() === 'surface'"
      [class.n-prompt-input--gradient]="variant() === 'gradient'"
      [class.n-prompt-input--disabled]="isDisabled()"
      [class.n-prompt-input--loading]="loading()"
      [class.n-prompt-input--stoppable]="canStop()"
      [attr.aria-busy]="loading() ? 'true' : null"
    >
      @if (label()) {
        <label class="n-prompt-input__label" [for]="textareaId">{{
          label()
        }}</label>
      }

      <div class="n-prompt-input__surface">
        <textarea
          #nativeTextarea
          class="n-prompt-input__control"
          [id]="textareaId"
          [value]="displayValue()"
          [rows]="minRows()"
          [placeholder]="placeholder()"
          [disabled]="isDisabled()"
          [attr.maxlength]="maxLength() ?? null"
          [attr.enterkeyhint]="submitOnEnter() ? 'send' : null"
          [attr.aria-label]="label() ? null : placeholder()"
          [style.--n-prompt-min-rows]="minRows()"
          [style.--n-prompt-max-rows]="maxRows()"
          (input)="handleInput($event)"
          (compositionstart)="form.handleCompositionStart()"
          (compositionend)="form.handleCompositionEnd($event)"
          (keydown)="handleKeydown($event)"
        ></textarea>

        <div class="n-prompt-input__footer">
          <div class="n-prompt-input__leading">
            <ng-content select="[nPromptActions]" />
            @if (clearable() && currentLength() > 0) {
              <button
                type="button"
                class="n-prompt-input__clear"
                [disabled]="isDisabled() || loading()"
                (click)="nativeTextarea.focus(); clear()"
              >
                {{ t.clear }}
              </button>
            }
          </div>

          <div class="n-prompt-input__trailing">
            <ng-content select="[nPromptTrailing]" />
            @if (showCounter()) {
              <span
                class="n-prompt-input__counter"
                [class.n-prompt-input__counter--near]="nearLimit()"
              >
                <bdi dir="ltr"
                  >{{ currentLength() }}
                  @if (maxLength(); as maxLengthValue) {
                    / {{ maxLengthValue }}
                  }</bdi
                >
              </span>
            }

            <button
              type="button"
              class="n-prompt-input__submit"
              [disabled]="canStop() ? false : submitDisabled()"
              [attr.aria-label]="canStop() ? t.stop : submitLabel()"
              (click)="canStop() ? stopped.emit() : submit()"
            >
              @if (canStop()) {
                <span class="n-prompt-input__stop" aria-hidden="true"></span>
              } @else if (loading()) {
                <span class="n-prompt-input__loader" aria-hidden="true"></span>
              } @else {
                <n-icon [name]="submitIcon()" size="sm" />
              }

            </button>
          </div>
        </div>
      </div>

      @if (hint()) {
        <p class="n-prompt-input__meta">{{ hint() }}</p>
      }

      <div class="n-prompt-input__meta-slot">
        <ng-content select="[nPromptMeta]" />
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-prompt-input {
        display: grid;
        gap: var(--n-space-3);
      }

      .n-prompt-input__label {
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-prompt-input__surface {
        display: grid;
        gap: var(--n-space-3);
        padding: 14px 16px;
        border: 1px solid var(--n-prompt-border);
        border-radius: var(--n-radius-2xl);
        background: var(--n-prompt-bg);
        box-shadow: var(--n-elevation-1);
        transition:
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast),
          background var(--n-transition-fast),
          opacity var(--n-transition-fast);
      }

      .n-prompt-input--gradient .n-prompt-input__surface {
        border-color: transparent;
        background:
          linear-gradient(var(--n-prompt-bg), var(--n-prompt-bg)) padding-box,
          var(--n-gradient-border) border-box;
        box-shadow: var(--n-ai-glow), var(--n-elevation-2);
      }

      .n-prompt-input__surface:focus-within {
        border-color: var(--n-color-primary-bright);
        box-shadow: var(--n-focus-ring), var(--n-ai-glow);
      }

      .n-prompt-input--gradient .n-prompt-input__surface:focus-within {
        border-color: transparent;
        background:
          linear-gradient(var(--n-prompt-bg), var(--n-prompt-bg)) padding-box,
          var(--n-gradient-border) border-box;
      }

      .n-prompt-input--disabled .n-prompt-input__surface,
      .n-prompt-input--loading:not(.n-prompt-input--stoppable) .n-prompt-input__surface {
        opacity: 0.72;
      }

      .n-prompt-input__control {
        width: 100%;
        min-width: 0;
        min-height: calc(var(--n-prompt-min-rows) * 1.5em);
        max-height: calc((var(--n-prompt-max-rows) * 1.5em) + var(--n-space-4));
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--n-text-1);
        font-family: var(--n-font-body);
        letter-spacing: 0;
        line-height: 1.5;
        outline: none;
        resize: vertical;
        field-sizing: content;
      }

      .n-prompt-input--md .n-prompt-input__control {
        font-size: var(--n-font-size-14);
      }

      .n-prompt-input--lg .n-prompt-input__control {
        font-size: var(--n-font-size-15);
      }

      .n-prompt-input__control::placeholder {
        color: var(--n-text-3);
      }

      .n-prompt-input__control:disabled {
        cursor: not-allowed;
      }

      .n-prompt-input__footer,
      .n-prompt-input__leading,
      .n-prompt-input__trailing {
        display: flex;
        align-items: center;
        gap: var(--n-space-3);
      }

      .n-prompt-input__footer {
        justify-content: space-between;
        flex-wrap: wrap;
        min-height: 42px;
      }

      .n-prompt-input__leading {
        flex: 1 1 220px;
        min-width: 0;
        flex-wrap: wrap;
      }

      .n-prompt-input__clear {
        min-height: var(--n-touch-target, 28px);
        padding: 0 var(--n-space-3);
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-full);
        background: transparent;
        color: var(--n-text-2);
        font: inherit;
        font-size: var(--n-font-size-12);
        cursor: pointer;
        transition:
          border-color var(--n-transition-fast),
          color var(--n-transition-fast),
          background var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-prompt-input__clear:hover:not(:disabled) {
          border-color: var(--n-field-border-focus);
          background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
          color: var(--n-text-1);
        }
      }

      .n-prompt-input__clear:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }

      .n-prompt-input__trailing {
        justify-content: flex-end;
        flex-wrap: wrap;
      }

      .n-prompt-input__counter {
        color: var(--n-text-3);
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-11);
      }

      .n-prompt-input__counter--near {
        color: var(--n-color-warning);
      }

      .n-prompt-input__stop {
        width: 14px;
        height: 14px;
        border-radius: 3px;
        background: currentColor;
      }

      .n-prompt-input__submit {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 46px;
        height: 46px;
        padding: 0;
        border: 0;
        border-radius: var(--n-radius-full);
        background: var(--n-gradient-primary-secondary);
        color: #fff;
        cursor: pointer;
        box-shadow: var(--n-glow-primary-sm), var(--n-elevation-1);
        transition:
          transform var(--n-transition-fast),
          filter var(--n-transition-fast),
          box-shadow var(--n-transition-fast),
          opacity var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-prompt-input__submit:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.08);
          box-shadow: var(--n-glow-primary-md), var(--n-elevation-2);
        }
      }

      .n-prompt-input__meta,
      .n-prompt-input__meta-slot {
        color: var(--n-text-3);
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-11);
        line-height: 1.5;
        text-align: center;
      }

      .n-prompt-input__meta-slot:empty {
        display: none;
      }

      .n-prompt-input__submit:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 3px;
      }

      .n-prompt-input__submit:disabled {
        cursor: not-allowed;
        opacity: 0.48;
        transform: none;
        filter: none;
        box-shadow: none;
      }

      .n-prompt-input__loader {
        width: 16px;
        height: 16px;
        border: 2px solid currentColor;
        border-right-color: transparent;
        border-radius: var(--n-radius-full);
        animation: n-prompt-input-spin 700ms linear infinite;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-prompt-input__surface,
        .n-prompt-input__clear,
        .n-prompt-input__submit {
          transition: none;
        }

        .n-prompt-input__loader {
          animation: none;
        }
      }

      @keyframes n-prompt-input-spin {
        to {
          transform: rotate(1turn);
        }
      }

      @media (forced-colors: active) {
        .n-prompt-input__stop {
          background: ButtonText;
        }
      }
    `,
  ],
})
export class NPromptInput implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  readonly textareaId = `n-prompt-input-${++nextPromptInputId}`;

  /** Text of the prompt. */
  readonly value = input('');
  /** Text shown while the field is empty. */
  readonly placeholder = input(this.t.promptPlaceholder);
  /** Visible label of the field. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Blocks the field while a response is in progress. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Text size and spacing. */
  readonly size = input<NPromptInputSize>('lg');
  /** Surface of the field. */
  readonly variant = input<NPromptInputVariant>('surface');
  /** Initial number of visible rows. */
  readonly minRows = input(3, { transform: numberAttribute });
  /** Rows after which the text scrolls. */
  readonly maxRows = input(8, { transform: numberAttribute });
  /** Text of the send button. */
  readonly submitLabel = input(this.t.send);
  /** Icon name of the send button. */
  readonly submitIcon = input('arrow-right');
  /**
   * Sends with Enter and adds a line with Shift+Enter, as chats do. Without it,
   * Enter adds a line and Ctrl+Enter or Cmd+Enter sends.
   */
  readonly submitOnEnter = input(false, { transform: booleanAttribute });
  /** Empties the field after sending. */
  readonly clearOnSubmit = input(false, { transform: booleanAttribute });
  /** While `loading`, turns the send button into one that stops the response. */
  readonly stoppable = input(false, { transform: booleanAttribute });
  /** Shows a button that clears the text. */
  readonly clearable = input(true, { transform: booleanAttribute });
  /** Shows the number of characters. */
  readonly showCounter = input(false, { transform: booleanAttribute });
  /** Maximum number of characters. */
  readonly maxLength = input<number | undefined>(undefined, {
    transform: optionalNumberAttribute,
  });

  /** Emitted with the new value when the user changes it. */
  readonly valueChange = output<string>();
  /** Emitted with the text when the user sends the prompt. */
  readonly submitted = output<string>();
  /** Emitted when the user stops the response. */
  readonly stopped = output<void>();
  /** Emitted when the user clears the text. */
  readonly cleared = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly nativeTextarea =
    viewChild<ElementRef<HTMLTextAreaElement>>('nativeTextarea');
  protected readonly form = new NativeTextValueAccessor(
    () => this.nativeTextarea()?.nativeElement,
  );
  protected readonly displayValue = computed(
    () => this.form.value() ?? this.value(),
  );
  protected readonly isDisabled = computed(
    () => this.disabled() || this.form.disabled(),
  );

  readonly currentLength = computed(() => this.displayValue().length);
  readonly trimmedValue = computed(() => this.displayValue().trim());
  readonly submitDisabled = computed(
    () =>
      this.isDisabled() || this.loading() || this.trimmedValue().length === 0,
  );

  protected readonly canStop = computed(
    () => this.stoppable() && this.loading() && !this.isDisabled(),
  );
  protected readonly nearLimit = computed(() => {
    const max = this.maxLength();
    return !!max && this.currentLength() >= max * 0.9;
  });

  constructor() {
    delegateFieldFocus();
  }

  writeValue(value: unknown): void {
    this.form.writeValue(value);
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.form.registerOnChange(onChange);
  }

  registerOnTouched(onTouched: () => void): void {
    this.form.registerOnTouched(onTouched);
  }

  setDisabledState(disabled: boolean): void {
    this.form.setDisabledState(disabled);
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.form.handleBlur();
    }
  }

  handleInput(event: Event): void {
    this.valueChange.emit(this.form.handleInput(event));
  }

  handleKeydown(event: NKeyboardEventLike): void {
    const withCommand = event.ctrlKey || event.metaKey;
    const alone = !event.shiftKey && !event.altKey;
    // An Enter that chooses a Japanese or Chinese word does not send.
    if (
      event.key !== 'Enter' ||
      event.isComposing ||
      !(withCommand || (this.submitOnEnter() && alone))
    ) {
      return;
    }

    event.preventDefault?.();
    this.submit();
  }

  submit(): void {
    if (this.submitDisabled()) {
      return;
    }

    this.submitted.emit(this.displayValue());
    if (this.clearOnSubmit()) {
      this.form.clear();
      this.valueChange.emit('');
      this.nativeTextarea()?.nativeElement.focus();
    }
  }

  clear(): void {
    if (this.isDisabled() || this.loading()) {
      return;
    }

    this.form.clear();
    this.valueChange.emit('');
    this.cleared.emit();
  }
}
