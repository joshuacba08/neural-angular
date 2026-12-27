import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import {
  injectFieldId,
  NFieldLabel,
  NFieldMessage,
} from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { formatFileSize, matchesAccept } from '../media/media-utils.js';
import type {
  NFileUploadEntry,
  NFileUploadError,
  NFileUploadMode,
  NFileUploadItemStatus,
} from './file-upload.types.js';

let nextUploadEntryId = 0;

/**
 * File picker with a queue, limits and image previews. Works with Angular
 * forms. It does not send files: send them from the `upload` output, then set
 * the `progress` and `status` of each entry in `files`.
 */
@Component({
  selector: 'n-file-upload',
  standalone: true,
  imports: [NFieldLabel, NFieldMessage, NgTemplateOutlet, NIcon],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NFileUpload),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    @if (label(); as text) {
      <n-field-label [id]="labelId" [label]="text" [required]="required()" />
    }
    <div
      class="n-fu"
      role="group"
      [attr.aria-disabled]="isDisabled() ? 'true' : null"
      [attr.aria-labelledby]="label() ? labelId : null"
      [attr.aria-describedby]="descriptionId()"
      [class.n-fu--invalid]="!!fieldError()"
      [class.n-fu--basic]="mode() === 'basic'"
      [class.n-fu--disabled]="isDisabled()"
    >
      <input
        #nativeInput
        type="file"
        class="n-fu__native"
        [multiple]="multiple()"
        [accept]="accept() || null"
        [disabled]="isDisabled()"
        (change)="onFileInputChange($event)"
      />

      <ng-template #errorList>
        @if (errors().length > 0) {
          <div class="n-fu__errors" role="alert">
            @for (err of errors(); track err.fileName + '-' + $index) {
              <div class="n-fu__error-row">
                <n-icon name="alert-circle" size="xs" aria-hidden="true" />
                <span><strong>{{ err.fileName }}:</strong> {{ err.message }}</span>
              </div>
            }
          </div>
        }
      </ng-template>

      @if (mode() === 'basic') {
        <div class="n-fu__basic-row">
          <button
            type="button"
            #choose
            class="n-fu__btn n-fu__btn--primary"
            [disabled]="isDisabled()"
            (click)="browse()"
          >
            <n-icon name="upload" size="xs" aria-hidden="true" />
            <span>{{ chooseLabel() }}</span>
          </button>

          @if (currentFiles().length > 0) {
            <span class="n-fu__basic-summary">
              {{ currentFiles()[0].name }}
              @if (currentFiles().length > 1) {
                {{ t.moreFiles(currentFiles().length - 1) }}
              }
            </span>
            <button
              type="button"
              class="n-fu__btn"
              [disabled]="isDisabled()"
              (click)="clear(); focusChoose()"
            >
              {{ t.clear }}
            </button>
          }
        </div>
        <ng-container [ngTemplateOutlet]="errorList" />
      } @else {
        <div class="n-fu__toolbar">
          <div class="n-fu__toolbar-actions">
            <button
              type="button"
              #choose
              class="n-fu__btn n-fu__btn--primary"
              [disabled]="isDisabled()"
              (click)="browse()"
            >
              <n-icon name="plus" size="xs" aria-hidden="true" />
              <span>{{ chooseLabel() }}</span>
            </button>

            @if (!auto()) {
              <button
                type="button"
                class="n-fu__btn"
                [disabled]="isDisabled()"
                [attr.aria-disabled]="pendingCount() === 0 ? 'true' : null"
                (click)="triggerUpload()"
              >
                <n-icon name="upload" size="xs" aria-hidden="true" />
                <span>{{ uploadLabel() }}</span>
              </button>
            }

            <button
              type="button"
              class="n-fu__btn"
              [disabled]="isDisabled()"
              [attr.aria-disabled]="currentFiles().length === 0 ? 'true' : null"
              (click)="currentFiles().length > 0 && clear()"
            >
              <n-icon name="x" size="xs" aria-hidden="true" />
              <span>{{ cancelLabel() }}</span>
            </button>
          </div>

          @if (maxTotalSize() > 0) {
            <div class="n-fu__quota">
              <div class="n-fu__quota-text">
                <span>{{ t.quota }}</span>
                <span><bdi dir="ltr">{{ formatSize(totalBytes()) }} / {{ formatSize(maxTotalSize()) }}</bdi></span>
              </div>
              <div class="n-fu__quota-bar">
                <div
                  class="n-fu__quota-fill"
                  [style.width.%]="quotaPercent()"
                ></div>
              </div>
            </div>
          }
        </div>

        <div
          class="n-fu__dropzone"
          [class.n-fu__dropzone--drag]="dragging()"
          (click)="browse()"
          (dragenter)="onDragEnter($event)"
          (dragover)="onDragOver($event)"
          (dragleave)="onDragLeave($event)"
          (drop)="onDrop($event)"
        >
          <div class="n-fu__drop-icon">
            <n-icon name="upload-cloud" size="md" aria-hidden="true" />
          </div>
          <div class="n-fu__drop-copy">
            <strong>{{ dragLabel() }}</strong>
            <span>
              {{ accept() ? t.acceptedTypes(accept()) : t.anyFileType }}
              @if (maxFileSize() > 0) {
                · {{ t.maxPerFile(formatSize(maxFileSize())) }}
              }
            </span>
          </div>
        </div>

        <ng-container [ngTemplateOutlet]="errorList" />

        @if (currentFiles().length > 0) {
          <div class="n-fu__list" role="list" [attr.aria-label]="t.queuedFiles">
            @for (entry of currentFiles(); track entry.id) {
              <div class="n-fu__item" role="listitem">
                @if (entry.previewUrl) {
                  <img class="n-fu__thumb" [src]="entry.previewUrl" [alt]="entry.name" />
                } @else {
                  <div class="n-fu__file-ico">
                    <n-icon name="file-text" size="sm" aria-hidden="true" />
                  </div>
                }

                <div class="n-fu__meta">
                  <div class="n-fu__name-row">
                    <span class="n-fu__name">{{ entry.name }}</span>
                    <span class="n-fu__size">{{ formatSize(entry.size) }}</span>
                  </div>

                  <div class="n-fu__progress-row">
                    <div
                      class="n-fu__progress-track"
                      role="progressbar"
                      aria-valuemin="0"
                      aria-valuemax="100"
                      [attr.aria-valuenow]="entry.progress"
                      [attr.aria-label]="entry.name"
                    >
                      <div
                        class="n-fu__progress-fill"
                        [class.n-fu__progress-fill--done]="entry.status === 'uploaded'"
                        [class.n-fu__progress-fill--error]="entry.status === 'error'"
                        [style.width.%]="entry.progress"
                      ></div>
                    </div>
                    <span class="n-fu__status" [attr.data-status]="entry.status">
                      {{ statusLabels[entry.status] }}
                    </span>
                  </div>
                  @if (entry.status === 'error' && entry.errorMessage) {
                    <span class="n-fu__item-error">{{ entry.errorMessage }}</span>
                  }
                </div>

                @if (entry.status === 'error') {
                  <button
                    type="button"
                    class="n-fu__icon-btn"
                    [attr.aria-label]="t.retryUpload + ': ' + entry.name"
                    [disabled]="isDisabled()"
                    (click)="retryEntry(entry)"
                  >
                    <n-icon name="rotate-ccw" size="xs" aria-hidden="true" />
                  </button>
                }

                <button
                  type="button"
                  class="n-fu__icon-btn n-fu__remove"
                  [attr.aria-label]="t.removeItem(entry.name)"
                  [disabled]="isDisabled()"
                  (click)="removeAndFocus(entry, $index)"
                >
                  <n-icon name="trash-2" size="xs" aria-hidden="true" />
                </button>
              </div>
            }
          </div>
        }
      }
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
      }

      .n-fu {
        border-radius: var(--n-radius-lg);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
        overflow: hidden;
      }

      .n-fu--basic {
        border: 0;
        background: transparent;
      }

      .n-fu--disabled {
        opacity: 0.56;
      }

      .n-fu__native {
        display: none;
      }

      .n-fu__basic-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .n-fu__basic-row + .n-fu__errors {
        margin: 10px 0 0;
      }

      .n-fu__basic-summary {
        min-width: 0;
        overflow-wrap: anywhere;
        font-size: 13px;
        color: var(--n-text-2);
      }

      .n-fu__toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        padding: 12px 14px;
        border-bottom: 1px solid var(--n-border-0);
        background: var(--n-surface-3);
      }

      .n-fu__toolbar-actions {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .n-fu__btn {
        height: 34px;
        padding: 0 12px;
        border-radius: var(--n-radius-sm);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
        color: var(--n-text-2);
        font: inherit;
        font-size: 12.5px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        cursor: pointer;
        transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .n-fu__btn:hover:not(:disabled, [aria-disabled='true'], .n-fu__btn--primary) {
          background: rgb(var(--n-ink) / 0.06);
          color: var(--n-text-1);
        }

        .n-fu__btn--primary:hover:not(:disabled) {
          filter: brightness(1.08);
        }
      }

      .n-fu__btn:focus-visible,
      .n-fu__icon-btn:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      .n-fu__btn--primary {
        background: var(
          --n-gradient-primary-secondary,
          linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)
        );
        border-color: transparent;
        color: #fff;
      }

      .n-fu__btn:disabled,
      .n-fu__btn[aria-disabled='true'] {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .n-fu__quota {
        min-width: 170px;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .n-fu__quota-text {
        display: flex;
        justify-content: space-between;
        font-family: var(--n-font-mono);
        font-size: 10.5px;
        color: var(--n-text-3);
      }

      .n-fu__quota-bar {
        height: 5px;
        border-radius: 999px;
        background: var(--n-surface-1);
        overflow: hidden;
      }

      .n-fu__quota-fill {
        height: 100%;
        background: var(--n-gradient-primary-secondary, linear-gradient(90deg, #4285f4, #7b5cf6));
        transition: width 200ms ease;
      }

      .n-fu__dropzone {
        margin: 14px;
        padding: 24px 16px;
        border-radius: var(--n-radius-md);
        border: 1.5px dashed var(--n-border-2);
        background: var(--n-surface-1);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        text-align: center;
        cursor: pointer;
        transition: border-color 150ms ease, background 150ms ease;
      }

      .n-fu__dropzone--drag {
        border-color: var(--n-color-primary);
        background: color-mix(in srgb, var(--n-color-primary) 8%, transparent);
      }

      @media (hover: hover) {
        .n-fu__dropzone:hover {
          border-color: var(--n-color-primary);
          background: color-mix(in srgb, var(--n-color-primary) 8%, transparent);
        }
      }

      .n-fu__drop-icon {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        background: color-mix(in srgb, var(--n-color-secondary) 14%, transparent);
        border: 1px solid color-mix(in srgb, var(--n-color-secondary) 32%, transparent);
        color: var(--n-color-primary-bright);
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .n-fu__drop-copy {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .n-fu__drop-copy strong {
        font-size: 13.5px;
        color: var(--n-text-1);
      }

      .n-fu__drop-copy span {
        font-size: 12px;
        color: var(--n-text-3);
      }

      .n-fu__errors {
        margin: 0 14px 12px;
        padding: 10px 12px;
        border-radius: var(--n-radius-sm);
        background: color-mix(in srgb, var(--n-color-danger) 12%, transparent);
        border: 1px solid color-mix(in srgb, var(--n-color-danger) 32%, transparent);
        color: color-mix(in srgb, var(--n-color-danger) 60%, var(--n-text-1));
        overflow-wrap: anywhere;
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 12px;
      }

      .n-fu__error-row {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .n-fu__list {
        padding: 0 14px 14px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .n-fu__item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border-radius: var(--n-radius-md);
        border: 1px solid var(--n-border-0);
        background: var(--n-surface-1);
      }

      .n-fu__thumb,
      .n-fu__file-ico {
        width: 40px;
        height: 40px;
        border-radius: 8px;
        flex-shrink: 0;
      }

      .n-fu__thumb {
        object-fit: cover;
        border: 1px solid var(--n-border-1);
      }

      .n-fu__file-ico {
        background: var(--n-surface-3);
        color: var(--n-color-primary-bright);
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .n-fu__meta {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .n-fu__name-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .n-fu__name {
        font-size: 13px;
        font-weight: 500;
        color: var(--n-text-1);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-fu__size {
        font-family: var(--n-font-mono);
        font-size: 11px;
        color: var(--n-text-3);
        flex-shrink: 0;
      }

      .n-fu__progress-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .n-fu__progress-track {
        flex: 1;
        height: 4px;
        border-radius: 999px;
        background: var(--n-surface-3);
        overflow: hidden;
      }

      .n-fu__progress-fill {
        height: 100%;
        background: var(--n-color-primary);
        transition: width 180ms ease;
      }

      .n-fu__progress-fill--done {
        background: var(--n-color-success);
      }

      .n-fu__progress-fill--error {
        background: var(--n-color-danger);
      }

      .n-fu__status {
        font-family: var(--n-font-mono);
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--n-text-3);
      }

      .n-fu__status[data-status='uploaded'] {
        color: var(--n-color-success);
      }

      .n-fu__status[data-status='error'] {
        color: var(--n-color-danger);
      }

      .n-fu__item-error {
        color: color-mix(in srgb, var(--n-color-danger) 60%, var(--n-text-1));
        font-size: 12px;
        overflow-wrap: anywhere;
      }

      .n-fu__icon-btn {
        width: 28px;
        height: 28px;
        border-radius: 6px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--n-text-3);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .n-fu__icon-btn:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.06);
          color: var(--n-text-1);
        }
      }

      .n-fu--invalid:not(.n-fu--basic),
      .n-fu--invalid .n-fu__dropzone {
        border-color: var(--n-color-danger);
      }

      @media (forced-colors: active) {
        .n-fu__progress-track,
        .n-fu__quota-bar {
          outline: 1px solid CanvasText;
        }

        .n-fu__progress-track .n-fu__progress-fill,
        .n-fu__quota-bar .n-fu__quota-fill {
          background: Highlight;
        }
      }
    `,
  ],
})
export class NFileUpload implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly nativeInput =
    viewChild<ElementRef<HTMLInputElement>>('nativeInput');
  private readonly choose =
    viewChild<ElementRef<HTMLButtonElement>>('choose');
  private readonly injector = inject(Injector);

  /** Visible label above the field. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Full queue with a drop area, or a single button. */
  readonly mode = input<NFileUploadMode>('advanced');
  /** Allows more than one file. */
  readonly multiple = input(true, { transform: booleanAttribute });
  /** Accepted file types, in the format of the HTML `accept` attribute. */
  readonly accept = input('');
  /** Maximum size of each file in bytes. `0` means no limit. */
  readonly maxFileSize = input(0);
  /**
   * Maximum size of all the files in bytes. Shows a quota bar. `0` means no
   * limit.
   */
  readonly maxTotalSize = input(0);
  /** Maximum number of files. `0` means no limit. */
  readonly maxFiles = input(0);
  /** Emits `upload` as soon as files are added, without an upload button. */
  readonly auto = input(false, { transform: booleanAttribute });
  /** Rejects a file with the same name and size as one in the queue. */
  readonly deduplicate = input(true, { transform: booleanAttribute });
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the files: people cannot add or remove them. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Needs `label`. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Text of the button that opens the file picker. */
  readonly chooseLabel = input(this.t.chooseFiles);
  /** Text of the upload button. */
  readonly uploadLabel = input(this.t.upload);
  /** Text of the button that empties the queue in advanced mode. */
  readonly cancelLabel = input(this.t.clear);
  /** Text of the drop area. */
  readonly dragLabel = input(this.t.dragFiles);

  /** Files in the queue. */
  readonly files = model<NFileUploadEntry[]>([]);
  /** Emitted with the files that were added. */
  readonly select = output<NFileUploadEntry[]>();
  /**
   * Emitted with the files to send to your server, also when the user retries
   * one. They stay as `uploading` until you change their status in `files`.
   */
  readonly upload = output<NFileUploadEntry[]>();
  /** Emitted with the file that was removed. */
  readonly remove = output<NFileUploadEntry>();
  /** Emitted when the queue is emptied. */
  readonly clearAll = output<void>();
  /** Emitted with the files that were rejected and the reason. */
  readonly validationError = output<NFileUploadError[]>();

  private readonly fieldId = injectFieldId('file-upload');
  protected readonly labelId = `${this.fieldId}-label`;
  private readonly messageId = `${this.fieldId}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  private readonly formValue = signal<NFileUploadEntry[] | undefined>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly statusLabels: Record<NFileUploadItemStatus, string> = {
    pending: this.t.statusPending,
    uploading: this.t.statusUploading,
    uploaded: this.t.statusUploaded,
    error: this.t.statusError,
  };
  protected readonly dragging = signal(false);
  protected readonly errors = signal<NFileUploadError[]>([]);
  private readonly createdObjectUrls: string[] = [];

  private onChange: (val: NFileUploadEntry[]) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (isPlatformBrowser(this.platformId)) {
        for (const url of this.createdObjectUrls) {
          URL.revokeObjectURL(url);
        }
      }
    });
  }

  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled() || this.readonly(),
  );

  protected readonly currentFiles = computed<NFileUploadEntry[]>(
    () => this.formValue() ?? this.files(),
  );

  protected readonly pendingCount = computed(
    () => this.currentFiles().filter((f) => f.status === 'pending').length,
  );

  protected readonly totalBytes = computed(() =>
    this.currentFiles().reduce((sum, f) => sum + f.size, 0),
  );

  protected readonly quotaPercent = computed(() => {
    const cap = this.maxTotalSize();
    if (cap <= 0) return 0;
    return Math.min(100, Math.round((this.totalBytes() / cap) * 100));
  });

  writeValue(val: NFileUploadEntry[] | null): void {
    this.formValue.set(Array.isArray(val) ? [...val] : []);
  }

  registerOnChange(fn: (val: NFileUploadEntry[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  protected handleFocusOut(event: FocusEvent): void {
    const host = this.host.nativeElement;
    // While the file dialog is open the window loses focus, not the button.
    if (
      !host.contains(event.relatedTarget as Node | null) &&
      !host.contains(host.ownerDocument.activeElement)
    ) {
      this.onTouched();
    }
  }

  browse(): void {
    if (!this.isDisabled()) {
      this.nativeInput()?.nativeElement.click();
    }
  }

  formatSize(bytes: number): string {
    return formatFileSize(bytes);
  }

  protected onFileInputChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (inputEl.files?.length) {
      this.ingestFiles(Array.from(inputEl.files));
      inputEl.value = '';
    }
  }

  protected onDragEnter(event: DragEvent): void {
    event.preventDefault();
    if (!this.isDisabled()) this.dragging.set(true);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    // It also fires when the pointer goes over something inside the area.
    const area = event.currentTarget as Node;
    if (!area.contains(event.relatedTarget as Node | null)) {
      this.dragging.set(false);
    }
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    if (this.isDisabled()) return;
    const dropped = event.dataTransfer?.files;
    if (dropped?.length) {
      this.ingestFiles(Array.from(dropped));
    }
  }

  triggerUpload(): void {
    const pending = this.currentFiles().filter((f) => f.status === 'pending');
    if (pending.length === 0) return;
    const next = this.currentFiles().map((entry) =>
      entry.status === 'pending'
        ? { ...entry, status: 'uploading' as const }
        : entry,
    );
    this.commitFiles(next);
    this.upload.emit(pending);
  }

  retryEntry(target: NFileUploadEntry): void {
    const next = this.currentFiles().map((entry) =>
      entry.id === target.id
        ? {
            ...entry,
            status: 'uploading' as const,
            progress: 0,
            errorMessage: undefined,
          }
        : entry,
    );
    this.commitFiles(next);
    this.upload.emit([target]);
  }

  removeEntry(target: NFileUploadEntry): void {
    const next = this.currentFiles().filter((e) => e.id !== target.id);
    this.commitFiles(next);
    this.remove.emit(target);
  }

  /** Keeps the focus near the file that was removed. */
  protected removeAndFocus(target: NFileUploadEntry, index: number): void {
    this.removeEntry(target);
    afterNextRender(
      () => {
        const next = this.host.nativeElement.querySelectorAll<HTMLElement>(
          '.n-fu__remove',
        );
        const button = next[Math.min(index, next.length - 1)];
        if (button) button.focus();
        else this.focusChoose();
      },
      { injector: this.injector },
    );
  }

  protected focusChoose(): void {
    this.choose()?.nativeElement.focus();
  }

  clear(): void {
    this.errors.set([]);
    this.commitFiles([]);
    this.clearAll.emit();
  }

  private ingestFiles(incoming: File[]): void {
    const existing = this.multiple() ? [...this.currentFiles()] : [];
    const added: NFileUploadEntry[] = [];
    const errs: NFileUploadError[] = [];
    let runningBytes = existing.reduce((sum, f) => sum + f.size, 0);
    // Only the file picker limits by itself how many files there can be.
    const maxFiles = this.multiple() ? this.maxFiles() : 1;

    for (const file of incoming) {
      if (maxFiles > 0 && existing.length + added.length >= maxFiles) {
        errs.push({
          fileName: file.name,
          reason: 'maxFiles',
          message: this.t.tooManyFiles(maxFiles),
        });
        continue;
      }
      if (this.accept() && !matchesAccept(file, this.accept())) {
        errs.push({
          fileName: file.name,
          reason: 'type',
          message: this.t.fileTypeRejected,
        });
        continue;
      }
      if (this.maxFileSize() > 0 && file.size > this.maxFileSize()) {
        errs.push({
          fileName: file.name,
          reason: 'size',
          message: this.t.fileTooLarge(this.formatSize(this.maxFileSize())),
        });
        continue;
      }
      if (this.maxTotalSize() > 0 && runningBytes + file.size > this.maxTotalSize()) {
        errs.push({
          fileName: file.name,
          reason: 'maxTotalSize',
          message: this.t.quotaExceeded(this.formatSize(this.maxTotalSize())),
        });
        continue;
      }
      if (
        this.deduplicate() &&
        [...existing, ...added].some(
          (e) => e.name === file.name && e.size === file.size,
        )
      ) {
        errs.push({
          fileName: file.name,
          reason: 'duplicate',
          message: this.t.duplicateFile,
        });
        continue;
      }

      let previewUrl: string | undefined;
      if (
        isPlatformBrowser(this.platformId) &&
        file.type.startsWith('image/') &&
        typeof URL.createObjectURL === 'function'
      ) {
        previewUrl = URL.createObjectURL(file);
        this.createdObjectUrls.push(previewUrl);
      }

      runningBytes += file.size;
      added.push({
        id: `n-fu-${++nextUploadEntryId}`,
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        previewUrl,
        progress: 0,
        status: this.auto() ? 'uploading' : 'pending',
      });
    }

    this.errors.set(errs);
    if (errs.length > 0) {
      this.validationError.emit(errs);
    }
    if (added.length > 0) {
      const next = [...existing, ...added];
      this.commitFiles(next);
      this.select.emit(added);
      if (this.auto()) {
        this.upload.emit(added);
      }
    }
    this.onTouched();
  }

  private commitFiles(next: NFileUploadEntry[]): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(next);
      this.onChange(next);
    }
    this.files.set(next);
  }
}
