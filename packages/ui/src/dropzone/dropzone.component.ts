import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NButton } from '../button/button.component.js';
import { NIcon } from '../icon/icon.component.js';
import { formatFileSize, matchesAccept } from '../media/media-utils.js';
import type {
  NDropzoneRejectedFile,
  NDropzoneFile,
  NDropzoneRejectReason,
  NDropzoneState,
  NDropzoneVariant,
} from './dropzone.types.js';

type FileInputLike = {
  click(): void;
  value: string;
  files?: ArrayLike<NDropzoneFile> | null;
};

type EventLike = {
  preventDefault?: () => void;
};

type DropEventLike = EventLike & {
  dataTransfer?: {
    files?: ArrayLike<NDropzoneFile> | null;
  };
};

let nextDropzoneId = 0;

/** Area where users drop or browse for files. Works with Angular forms. */
@Component({
  selector: 'n-dropzone',
  standalone: true,
  imports: [NButton, NIcon],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NDropzone),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    <section
      class="n-dropzone"
      [class.n-dropzone--compact]="variant() === 'compact'"
      [class.n-dropzone--media]="variant() === 'media'"
      [class.n-dropzone--pattern]="isPatternLayout()"
      [class.n-dropzone--dragging]="state() === 'dragging'"
      [class.n-dropzone--filled]="state() === 'filled'"
      [class.n-dropzone--disabled]="isDisabled()"
      [class.n-dropzone--error]="state() === 'error'"
      role="group"
      [attr.aria-label]="title()"
      [attr.aria-disabled]="isDisabled()"
      [attr.aria-describedby]="hasDescription() ? descriptionId : null"
      (click)="browse(fileInput)"
      (dragenter)="handleDragEnter($event)"
      (dragover)="handleDragOver($event)"
      (dragleave)="handleDragLeave($event)"
      (drop)="handleDrop($event)"
    >
      <input
        #fileInput
        class="n-dropzone__input"
        type="file"
        [id]="inputId"
        [accept]="accept() || null"
        [multiple]="multiple()"
        [attr.aria-label]="browseLabel()"
        [attr.aria-describedby]="hasDescription() ? descriptionId : null"
        [attr.tabindex]="isPatternLayout() ? null : -1"
        [attr.aria-hidden]="isPatternLayout() ? null : 'true'"
        [disabled]="isDisabled()"
        (click)="$event.stopPropagation()"
        (change)="handleInputChange($event, fileInput)"
      />

      <span class="n-dropzone__icon" aria-hidden="true">
        <n-icon [name]="resolvedIcon()" [size]="resolvedIconSize()" />
      </span>

      @if (isPatternLayout()) {
        <div class="n-dropzone__body" aria-live="polite">
          @if (state() === 'dragging') {
            <p class="n-dropzone__lead n-dropzone__lead--accent">
              {{ dragTitle() }}
            </p>
          } @else if (state() === 'filled') {
            <p class="n-dropzone__lead n-dropzone__lead--success">
              {{ resolvedFilledLabel() }}
            </p>
          } @else if (state() === 'error') {
            <p class="n-dropzone__lead">{{ title() }}</p>
            <p
              [id]="descriptionId"
              class="n-dropzone__detail n-dropzone__detail--error"
            >
              {{ resolvedDescription() }}
            </p>
          } @else {
            <p class="n-dropzone__lead">
              {{ title() }}
              @if (accentLabel()) {
                <span class="n-dropzone__accent">{{ accentLabel() }}</span>
              }
            </p>
            @if (description()) {
              <p [id]="descriptionId" class="n-dropzone__detail">
                {{ description() }}
              </p>
            }
          }
        </div>
      } @else {
        <div class="n-dropzone__body" aria-live="polite">
          <h3>{{ resolvedTitle() }}</h3>
          <p [id]="descriptionId">{{ resolvedDescription() }}</p>
        </div>

        <n-button
          class="n-dropzone__action"
          variant="secondary"
          size="sm"
          [disabled]="isDisabled()"
          (click)="$event.stopPropagation(); browse(fileInput)"
        >
          {{ resolvedBrowseLabel() }}
        </n-button>
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-dropzone {
        position: relative;
        display: grid;
        justify-items: center;
        gap: var(--n-space-3);
        min-height: 96px;
        box-sizing: content-box;
        padding: var(--n-space-4);
        border: 1px dashed var(--n-dropzone-border);
        border-radius: var(--n-radius-lg);
        background: rgb(var(--n-ink) / 0.015);
        color: var(--n-text-1);
        text-align: center;
        cursor: pointer;
        transition:
          border-color var(--n-transition-fast),
          background var(--n-transition-fast),
          box-shadow var(--n-transition-fast),
          opacity var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-dropzone:hover {
          background: var(--n-dropzone-hover-bg);
        }
      }

      .n-dropzone:focus-within {
        border-color: var(--n-dropzone-border-active);
        box-shadow: var(--n-focus-ring);
      }

      .n-dropzone--pattern {
        gap: 5px;
        min-height: 80px;
        padding: 12px 16px;
        border-width: 1.5px;
        border-color: rgb(var(--n-ink) / 0.13);
        border-radius: 10px;
      }

      @media (hover: hover) {
        .n-dropzone--pattern:hover {
          background: rgb(var(--n-ink) / 0.02);
        }
      }

      .n-dropzone--pattern .n-dropzone__icon {
        width: auto;
        height: auto;
        border: none;
        background: transparent;
        color: var(--n-text-2);
        opacity: 0.28;
      }

      .n-dropzone--pattern .n-dropzone__body {
        gap: 0;
      }

      .n-dropzone--pattern .n-dropzone__lead {
        margin: 0;
        color: var(--n-text-3);
        font-size: 0.71875rem;
        line-height: 1.45;
      }

      .n-dropzone--pattern .n-dropzone__accent {
        color: var(--n-color-primary-light);
      }

      .n-dropzone--pattern .n-dropzone__detail {
        margin: 0;
        color: var(--n-text-3);
        font-size: var(--n-font-size-12);
        line-height: 1.45;
      }

      .n-dropzone--pattern .n-dropzone__detail--error {
        color: var(--n-color-danger);
      }

      .n-dropzone--dragging {
        border-color: var(--n-dropzone-border-active);
        background: color-mix(in srgb, var(--n-color-primary) 14%, var(--n-dropzone-bg));
        box-shadow: var(--n-focus-ring), var(--n-glow-primary-xs);
      }

      .n-dropzone--pattern.n-dropzone--dragging {
        border-color: color-mix(in srgb, var(--n-color-primary) 55%, transparent);
        background: color-mix(in srgb, var(--n-color-primary) 7%, transparent);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--n-color-primary) 8%, transparent);
      }

      .n-dropzone--pattern.n-dropzone--dragging .n-dropzone__icon {
        opacity: 1;
        color: var(--n-color-primary-light);
      }

      .n-dropzone--pattern .n-dropzone__lead--accent {
        color: var(--n-color-primary-light);
      }

      .n-dropzone--filled {
        border-style: solid;
        border-color: color-mix(in srgb, var(--n-color-success) 60%, transparent);
        background: color-mix(in srgb, var(--n-color-success) 10%, transparent);
      }

      .n-dropzone--pattern.n-dropzone--filled {
        border-color: rgba(52, 168, 83, 0.6);
        background: rgba(52, 168, 83, 0.06);
      }

      .n-dropzone--pattern.n-dropzone--filled .n-dropzone__icon {
        opacity: 1;
        color: var(--n-color-success);
      }

      .n-dropzone--pattern .n-dropzone__lead--success {
        color: var(--n-color-success);
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-11);
      }

      .n-dropzone--error {
        border-color: var(--n-dropzone-border-error);
      }

      .n-dropzone--disabled {
        cursor: not-allowed;
        opacity: 0.58;
      }

      .n-dropzone--compact {
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
        justify-items: start;
        padding: var(--n-space-4);
        text-align: start;
      }

      .n-dropzone--media {
        min-height: 220px;
        padding: var(--n-space-8);
        border-radius: var(--n-radius-2xl);
        background:
          radial-gradient(circle at top, color-mix(in srgb, var(--n-color-primary) 13%, transparent), transparent 42%),
          var(--n-dropzone-bg);
      }

      .n-dropzone--media .n-dropzone__icon {
        width: 56px;
        height: 56px;
        border-radius: var(--n-radius-2xl);
        background: color-mix(in srgb, var(--n-color-primary) 12%, var(--n-surface-2));
        color: var(--n-color-primary-bright);
        box-shadow: var(--n-glow-primary-xs);
      }

      .n-dropzone__input {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .n-dropzone__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        border: 1px solid var(--n-border-2);
        border-radius: var(--n-radius-lg);
        background: transparent;
        color: var(--n-text-2);
      }

      .n-dropzone--dragging .n-dropzone__icon {
        color: var(--n-color-primary-bright);
      }

      .n-dropzone--filled .n-dropzone__icon {
        border-color: color-mix(in srgb, var(--n-color-success) 32%, transparent);
        background: color-mix(in srgb, var(--n-color-success) 10%, transparent);
        color: var(--n-color-success);
      }

      .n-dropzone__body {
        min-width: 0;
        overflow-wrap: anywhere;
        display: grid;
        gap: var(--n-space-1);
        max-width: 520px;
      }

      .n-dropzone__body h3,
      .n-dropzone__body p {
        margin: 0;
      }

      .n-dropzone__body h3 {
        font-size: 0.71875rem;
        font-weight: var(--n-font-weight-medium);
        line-height: 1.4;
      }

      .n-dropzone__body p {
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        line-height: 1.5;
      }

      .n-dropzone--filled .n-dropzone__body h3 {
        color: var(--n-color-success);
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-11);
      }

      .n-dropzone--filled .n-dropzone__body p {
        color: var(--n-text-2);
      }

      .n-dropzone--media .n-dropzone__body {
        gap: var(--n-space-2);
      }

      .n-dropzone--media .n-dropzone__body h3 {
        font-family: var(--n-font-display);
        font-size: var(--n-font-size-20);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-dropzone--media .n-dropzone__body p {
        font-size: var(--n-font-size-14);
        line-height: 1.6;
      }

      .n-dropzone--error .n-dropzone__body p {
        color: var(--n-color-danger);
      }

      .n-dropzone__action {
        justify-self: center;
      }

      .n-dropzone--compact .n-dropzone__action {
        justify-self: end;
      }

      @media (max-width: 640px) {
        .n-dropzone--compact {
          grid-template-columns: 1fr;
          justify-items: center;
          text-align: center;
        }

        .n-dropzone--compact .n-dropzone__action {
          justify-self: center;
        }
      }

      @media (forced-colors: active) {
        .n-dropzone--dragging {
          outline: 3px solid Highlight;
        }
      }
    `,
  ],
})
export class NDropzone implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  readonly inputId = `n-dropzone-${++nextDropzoneId}`;
  readonly descriptionId = `${this.inputId}-description`;

  /** Accepted file types, in the format of the native `accept` attribute. */
  readonly accept = input<string | undefined>(undefined);
  /** Lets the user pick several files. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the files: people cannot add or remove them. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /**
   * Forces the drag state, for example while files are dragged over the page.
   */
  readonly dragActive = input(false, { transform: booleanAttribute });
  /** Maximum size of each file, in bytes. */
  readonly maxSize = input<number | undefined>(undefined);
  /** Maximum number of files. Larger selections are rejected as a whole. */
  readonly maxFiles = input<number | undefined>(undefined);
  /** Layout of the area. */
  readonly variant = input<NDropzoneVariant>('default');
  /** Main text. */
  readonly title = input(this.t.dropFiles);
  /** Text below the title. */
  readonly description = input('');
  /** Highlighted text that invites the user to browse. */
  readonly accentLabel = input(this.t.browseFilesAccent);
  /** Title shown while files are dragged over the area. */
  readonly dragTitle = input(this.t.dropToAdd);
  /** Accessible name of the control that opens the file picker. */
  readonly browseLabel = input(this.t.browseFiles);
  /** Icon name shown when no files are selected. */
  readonly icon = input('upload-cloud');
  /** Error message. Puts the area in the error state. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Selected files. */
  readonly files = model<NDropzoneFile[]>([]);

  /** Emitted with the files that pass validation. */
  readonly filesSelected = output<NDropzoneFile[]>();
  /**
   * Emitted with the files that fail validation and the reason for each one.
   */
  readonly filesRejected = output<NDropzoneRejectedFile[]>();

  private readonly dragging = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formFiles = signal<NDropzoneFile[] | undefined>(undefined);
  private readonly formDisabled = signal(false);
  private readonly selectedFiles = computed(
    () => this.formFiles() ?? this.files(),
  );
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled() || this.readonly(),
  );
  private onChange: (files: NDropzoneFile[]) => void = () => {};
  private onTouched: () => void = () => {};

  readonly isPatternLayout = computed(() => this.variant() === 'default');

  readonly state = computed<NDropzoneState>(() => {
    if (this.isDisabled()) {
      return 'disabled';
    }

    if (this.fieldError()) {
      return 'error';
    }

    if (this.dragActive() || this.dragging()) {
      return 'dragging';
    }

    if (this.selectedFiles().length) {
      return 'filled';
    }

    return 'idle';
  });

  readonly resolvedIcon = computed(() =>
    this.state() === 'filled' ? 'circle-check' : this.icon(),
  );
  readonly resolvedIconSize = computed(() =>
    this.isPatternLayout() ? 'md' : 'lg',
  );
  readonly resolvedFilledLabel = computed(() => {
    const selected = this.selectedFiles();

    if (selected.length === 1) {
      return `${selected[0]?.name ?? this.t.selectedFile} · ${formatFileSize(selected[0]?.size)}`;
    }

    return `${this.t.filesSelected(selected.length)} · ${formatFileSize(selected.reduce((sum, file) => sum + file.size, 0))}`;
  });
  readonly resolvedTitle = computed(() => {
    if (this.state() === 'filled') {
      return this.resolvedFilledLabel();
    }

    return this.title();
  });
  readonly resolvedDescription = computed(() => {
    if (this.fieldError()) {
      return this.fieldError() ?? '';
    }

    if (this.state() !== 'filled') {
      return this.description();
    }

    return this.t.dropToReplace;
  });
  protected readonly hasDescription = computed(
    () =>
      !this.isPatternLayout() ||
      this.state() === 'error' ||
      (!!this.description() &&
        this.state() !== 'dragging' &&
        this.state() !== 'filled'),
  );
  readonly resolvedBrowseLabel = computed(() =>
    this.state() === 'filled' ? this.t.replaceFiles : this.browseLabel(),
  );

  writeValue(value: unknown): void {
    this.formFiles.set(Array.isArray(value) ? [...value] : []);
  }

  registerOnChange(onChange: (files: NDropzoneFile[]) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
    if (disabled) {
      this.dragging.set(false);
    }
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.onTouched();
    }
  }

  browse(inputElement: FileInputLike): void {
    if (this.isDisabled()) {
      return;
    }

    inputElement.click();
  }

  handleInputChange(event: EventLike, inputElement: FileInputLike): void {
    event.preventDefault?.();
    this.handleFiles(Array.from(inputElement.files ?? []));
    inputElement.value = '';
  }

  handleDragEnter(event: EventLike): void {
    event.preventDefault?.();

    if (!this.isDisabled()) {
      this.dragging.set(true);
    }
  }

  handleDragOver(event: EventLike): void {
    event.preventDefault?.();
  }

  handleDragLeave(event: EventLike): void {
    event.preventDefault?.();
    // It also fires when the pointer goes over something inside the area.
    const { currentTarget, relatedTarget } = event as DragEvent;
    if (!(currentTarget as Node | null)?.contains(relatedTarget as Node | null)) {
      this.dragging.set(false);
    }
  }

  handleDrop(event: EventLike): void {
    event.preventDefault?.();
    this.dragging.set(false);
    const dropped = Array.from(
      (event as DropEventLike).dataTransfer?.files ?? [],
    );
    this.handleFiles(dropped);
  }

  private handleFiles(incoming: NDropzoneFile[]): void {
    if (!incoming.length) {
      return;
    }

    if (this.isDisabled()) {
      this.filesRejected.emit(
        incoming.map((file) =>
          this.reject(file, 'disabled', this.t.dropzoneDisabled),
        ),
      );
      return;
    }

    const accepted: NDropzoneFile[] = [];
    const rejected: NDropzoneRejectedFile[] = [];
    // Only the file picker limits by itself how many files there can be.
    const maxFiles = this.multiple() ? this.maxFiles() : 1;

    if (maxFiles !== undefined && incoming.length > maxFiles) {
      rejected.push(
        ...incoming.map((file) =>
          this.reject(
            file,
            'max-files',
            this.t.tooManyFiles(maxFiles),
          ),
        ),
      );
    } else {
      for (const file of incoming) {
        const maxSize = this.maxSize();

        if (!matchesAccept(file, this.accept())) {
          rejected.push(
            this.reject(file, 'invalid-type', this.t.fileTypeRejected),
          );
        } else if (maxSize !== undefined && file.size > maxSize) {
          rejected.push(
            this.reject(
              file,
              'max-size',
              this.t.fileTooLarge(formatFileSize(maxSize)),
            ),
          );
        } else {
          accepted.push(file);
        }
      }
    }

    if (accepted.length && this.formFiles() !== undefined) {
      this.formFiles.set(accepted);
      this.onChange([...accepted]);
    }
    // Dropping files does not necessarily move browser focus into the control.
    this.onTouched();

    if (accepted.length) {
      this.files.set(accepted);
      this.filesSelected.emit(accepted);
    }

    if (rejected.length) {
      this.filesRejected.emit(rejected);
    }
  }

  private reject(
    file: NDropzoneFile,
    reason: NDropzoneRejectReason,
    message: string,
  ): NDropzoneRejectedFile {
    return { file, reason, message };
  }
}
