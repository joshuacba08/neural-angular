import {
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  computed,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { NIcon } from '../icon/icon.component.js';
import { formatFileSize, matchesAccept } from '../media/media-utils.js';
import type {
  NFileUploadEntry,
  NFileUploadError,
  NFileUploadMode,
} from './file-upload.types.js';

let nextUploadEntryId = 0;

@Component({
  selector: 'n-file-upload',
  standalone: true,
  imports: [NIcon],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NFileUpload),
      multi: true,
    },
  ],
  template: `
    <div
      class="n-fu"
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

      @if (mode() === 'basic') {
        <div class="n-fu__basic-row">
          <button
            type="button"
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
                (+{{ currentFiles().length - 1 }} more)
              }
            </span>
            <button
              type="button"
              class="n-fu__btn"
              [disabled]="isDisabled()"
              (click)="clear()"
            >
              Clear
            </button>
          }
        </div>
      } @else {
        <div class="n-fu__toolbar">
          <div class="n-fu__toolbar-actions">
            <button
              type="button"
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
                [disabled]="isDisabled() || pendingCount() === 0"
                (click)="triggerUpload()"
              >
                <n-icon name="upload" size="xs" aria-hidden="true" />
                <span>{{ uploadLabel() }}</span>
              </button>
            }

            <button
              type="button"
              class="n-fu__btn"
              [disabled]="isDisabled() || currentFiles().length === 0"
              (click)="clear()"
            >
              <n-icon name="x" size="xs" aria-hidden="true" />
              <span>{{ cancelLabel() }}</span>
            </button>
          </div>

          @if (maxTotalSize() > 0) {
            <div class="n-fu__quota">
              <div class="n-fu__quota-text">
                <span>Quota</span>
                <span>{{ formatSize(totalBytes()) }} / {{ formatSize(maxTotalSize()) }}</span>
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
              {{ accept() ? 'Accepted: ' + accept() : 'Any file type' }}
              @if (maxFileSize() > 0) {
                · Max {{ formatSize(maxFileSize()) }} per file
              }
            </span>
          </div>
        </div>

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

        @if (currentFiles().length > 0) {
          <div class="n-fu__list" role="list" aria-label="Queued files">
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
                    <div class="n-fu__progress-track">
                      <div
                        class="n-fu__progress-fill"
                        [class.n-fu__progress-fill--done]="entry.status === 'uploaded'"
                        [class.n-fu__progress-fill--error]="entry.status === 'error'"
                        [style.width.%]="entry.progress"
                      ></div>
                    </div>
                    <span class="n-fu__status" [attr.data-status]="entry.status">
                      {{ entry.status }}
                    </span>
                  </div>
                </div>

                @if (entry.status === 'error') {
                  <button
                    type="button"
                    class="n-fu__icon-btn"
                    aria-label="Retry upload"
                    (click)="retryEntry(entry)"
                  >
                    <n-icon name="rotate-ccw" size="xs" aria-hidden="true" />
                  </button>
                }

                <button
                  type="button"
                  class="n-fu__icon-btn"
                  [attr.aria-label]="'Remove ' + entry.name"
                  [disabled]="isDisabled()"
                  (click)="removeEntry(entry)"
                >
                  <n-icon name="trash-2" size="xs" aria-hidden="true" />
                </button>
              </div>
            }
          </div>
        }
      }
    </div>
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

      .n-fu__basic-summary {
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
      }

      .n-fu__btn:hover:not(:disabled) {
        background: rgba(255, 255, 255, 0.06);
        color: var(--n-text-1);
      }

      .n-fu__btn--primary {
        background: var(
          --n-gradient-primary-secondary,
          linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)
        );
        border-color: transparent;
        color: #fff;
      }

      .n-fu__btn:disabled {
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

      .n-fu__dropzone:hover,
      .n-fu__dropzone--drag {
        border-color: var(--n-color-primary);
        background: rgba(66, 133, 244, 0.08);
      }

      .n-fu__drop-icon {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        background: rgba(123, 92, 246, 0.14);
        border: 1px solid rgba(123, 92, 246, 0.32);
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
        background: rgba(234, 67, 53, 0.12);
        border: 1px solid rgba(234, 67, 53, 0.32);
        color: #fda4af;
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
        background: #58d68d;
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
        color: #58d68d;
      }

      .n-fu__status[data-status='error'] {
        color: var(--n-color-danger);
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
      }

      .n-fu__icon-btn:hover:not(:disabled) {
        background: rgba(255, 255, 255, 0.06);
        color: var(--n-text-1);
      }
    `,
  ],
})
export class NFileUpload implements ControlValueAccessor {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly nativeInput =
    viewChild<ElementRef<HTMLInputElement>>('nativeInput');

  readonly mode = input<NFileUploadMode>('advanced');
  readonly multiple = input(true);
  readonly accept = input('');
  readonly maxFileSize = input(0);
  readonly maxTotalSize = input(0);
  readonly maxFiles = input(0);
  readonly auto = input(false);
  readonly deduplicate = input(true);
  readonly disabled = input(false);
  readonly chooseLabel = input('Choose files');
  readonly uploadLabel = input('Upload');
  readonly cancelLabel = input('Clear');
  readonly dragLabel = input('Drag and drop files here, or click to browse');

  readonly files = model<NFileUploadEntry[]>([]);
  readonly select = output<NFileUploadEntry[]>();
  readonly upload = output<NFileUploadEntry[]>();
  readonly remove = output<NFileUploadEntry>();
  readonly clearAll = output<void>();
  readonly validationError = output<NFileUploadError[]>();

  private readonly formValue = signal<NFileUploadEntry[] | undefined>(undefined);
  private readonly formDisabled = signal(false);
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
    () => this.disabled() || this.formDisabled(),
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
    this.dragging.set(false);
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
        ? { ...entry, status: 'uploaded' as const, progress: 100 }
        : entry,
    );
    this.commitFiles(next);
    this.upload.emit(pending);
  }

  retryEntry(target: NFileUploadEntry): void {
    const next = this.currentFiles().map((entry) =>
      entry.id === target.id
        ? { ...entry, status: 'uploaded' as const, progress: 100, errorMessage: undefined }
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

    for (const file of incoming) {
      if (this.maxFiles() > 0 && existing.length + added.length >= this.maxFiles()) {
        errs.push({
          fileName: file.name,
          reason: 'maxFiles',
          message: `Maximum ${this.maxFiles()} files allowed.`,
        });
        continue;
      }
      if (this.accept() && !matchesAccept(file, this.accept())) {
        errs.push({
          fileName: file.name,
          reason: 'type',
          message: `Unsupported file type (expected ${this.accept()}).`,
        });
        continue;
      }
      if (this.maxFileSize() > 0 && file.size > this.maxFileSize()) {
        errs.push({
          fileName: file.name,
          reason: 'size',
          message: `Exceeds max size of ${this.formatSize(this.maxFileSize())}.`,
        });
        continue;
      }
      if (this.maxTotalSize() > 0 && runningBytes + file.size > this.maxTotalSize()) {
        errs.push({
          fileName: file.name,
          reason: 'maxTotalSize',
          message: `Exceeds total quota of ${this.formatSize(this.maxTotalSize())}.`,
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
          message: 'Duplicate file already queued.',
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
        progress: this.auto() ? 100 : 0,
        status: this.auto() ? 'uploaded' : 'pending',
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
