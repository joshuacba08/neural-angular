import {
  booleanAttribute,
  Component,
  computed,
  input,
  linkedSignal,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NEmptyState } from '../empty-state/empty-state.component.js';
import { NIcon } from '../icon/icon.component.js';
import { getMediaKindFromFile } from '../media/media-utils.js';
import type { NMediaPreviewFit, NMediaPreviewKind, NMediaPreviewRatio } from './media-preview.types.js';

/** Previews an image, video, audio or other file. */
@Component({
  selector: 'n-media-preview',
  standalone: true,
  imports: [NEmptyState, NIcon],
  template: `
    <figure
      class="n-media-preview"
      [class.n-media-preview--square]="ratio() === 'square'"
      [class.n-media-preview--video]="ratio() === 'video'"
      [class.n-media-preview--wide]="ratio() === 'wide'"
      [class.n-media-preview--auto]="ratio() === 'auto'"
    >
      <div class="n-media-preview__stage">
        @if (!src()) {
          <n-empty-state
            [icon]="icon()"
            [title]="emptyTitle()"
            [description]="emptyDescription()"
          />
        } @else if (resolvedKind() === 'image' && !failed()) {
          <img
            class="n-media-preview__asset"
            [class.n-media-preview__asset--cover]="fit() === 'cover'"
            [src]="src()"
            [alt]="alt() || title() || t.mediaPreview"
            (error)="failed.set(true)"
          />
        } @else if (resolvedKind() === 'video') {
          <video
            class="n-media-preview__asset"
            [class.n-media-preview__asset--cover]="fit() === 'cover'"
            [src]="src()"
            [attr.aria-label]="title() || t.mediaPreview"
            [poster]="poster() || ''"
            [controls]="controls()"
            [muted]="muted()"
            [autoplay]="autoplay()"
            [loop]="loop()"
          ></video>
        } @else if (resolvedKind() === 'audio') {
          <div class="n-media-preview__audio">
            <span class="n-media-preview__audio-icon" aria-hidden="true">
              <n-icon name="file-audio" size="xl" />
            </span>
            <audio [src]="src()" [attr.aria-label]="title() || t.mediaPreview" [controls]="controls()" [autoplay]="autoplay()" [loop]="loop()"></audio>
          </div>
        } @else {
          <div class="n-media-preview__file">
            <span class="n-media-preview__file-icon" aria-hidden="true">
              <n-icon [name]="icon()" size="xl" />
            </span>
            <strong>{{ title() || t.filePreview }}</strong>
            <span>{{ description() || t.previewUnavailable }}</span>
          </div>
        }
      </div>

      <!-- A file already shows them in the frame. -->
      @if ((title() || description()) && !showsFile()) {
        <figcaption class="n-media-preview__caption">
          @if (title()) {
            <strong>{{ title() }}</strong>
          }
          @if (description()) {
            <span>{{ description() }}</span>
          }
        </figcaption>
      }
    </figure>
  `,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }

      .n-media-preview {
        display: grid;
        gap: var(--n-space-3);
        margin: 0;
      }

      .n-media-preview__stage {
        display: grid;
        place-items: center;
        overflow: hidden;
        min-height: 220px;
        border: 1px solid var(--n-media-preview-border);
        border-radius: var(--n-radius-2xl);
        background:
          radial-gradient(circle at top, color-mix(in srgb, var(--n-color-secondary) 10%, transparent), transparent 48%),
          var(--n-media-preview-bg);
      }

      .n-media-preview--square .n-media-preview__stage {
        aspect-ratio: 1;
      }

      .n-media-preview--video .n-media-preview__stage {
        aspect-ratio: 16 / 9;
      }

      .n-media-preview--wide .n-media-preview__stage {
        aspect-ratio: 21 / 9;
      }

      .n-media-preview--auto .n-media-preview__stage {
        aspect-ratio: auto;
      }

      .n-media-preview__asset {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }

      .n-media-preview__asset--cover {
        object-fit: cover;
      }

      .n-media-preview__audio,
      .n-media-preview__file {
        display: grid;
        justify-items: center;
        gap: var(--n-space-4);
        width: min(100%, 520px);
        padding: var(--n-space-6);
        box-sizing: border-box;
        overflow-wrap: anywhere;
        text-align: center;
      }

      .n-media-preview__audio audio {
        width: 100%;
      }

      .n-media-preview__audio-icon,
      .n-media-preview__file-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 64px;
        height: 64px;
        border: 1px solid var(--n-border-2);
        border-radius: var(--n-radius-2xl);
        background: color-mix(in srgb, var(--n-color-primary) 12%, var(--n-surface-2));
        color: var(--n-color-primary-bright);
      }

      .n-media-preview__file strong,
      .n-media-preview__caption strong {
        color: var(--n-text-1);
        font-size: var(--n-font-size-14);
      }

      .n-media-preview__file span,
      .n-media-preview__caption span {
        color: var(--n-text-2);
        font-size: var(--n-font-size-13);
        line-height: 1.5;
      }

      .n-media-preview__caption {
        display: grid;
        gap: var(--n-space-1);
      }
    `,
  ],
})
export class NMediaPreview {
  protected readonly t = injectNeuralMessages();
  /** URL of the file. */
  readonly src = input<string | undefined>(undefined);
  /** Type of media. `auto` detects it from the file. */
  readonly kind = input<NMediaPreviewKind>('auto');
  /** Alternative text for images. */
  readonly alt = input<string | undefined>(undefined);
  /** Image shown before a video plays. */
  readonly poster = input<string | undefined>(undefined);
  /** Title of the media. */
  readonly title = input<string | undefined>(undefined);
  /** Text below the title. */
  readonly description = input<string | undefined>(undefined);
  /** Whether the media fits inside the frame or covers it. */
  readonly fit = input<NMediaPreviewFit>('contain');
  /** Aspect ratio of the frame. */
  readonly ratio = input<NMediaPreviewRatio>('video');
  /** Shows the native playback controls. */
  readonly controls = input(true, { transform: booleanAttribute });
  /** Mutes videos. */
  readonly muted = input(false, { transform: booleanAttribute });
  /**
   * Starts playing as soon as possible. Browsers usually require videos to be
   * muted.
   */
  readonly autoplay = input(false, { transform: booleanAttribute });
  /** Repeats the video or audio. */
  readonly loop = input(false, { transform: booleanAttribute });
  /** Icon name shown for files that cannot be previewed. */
  readonly icon = input('file-text');
  /** Heading shown when there is no file. */
  readonly emptyTitle = input(this.t.noPreview);
  /** Text shown below the heading when there is no file. */
  readonly emptyDescription = input(this.t.noPreviewDescription);

  /** Whether the image did not load. */
  protected readonly failed = linkedSignal({
    source: this.src,
    computation: () => false,
  });
  protected readonly showsFile = computed(
    () =>
      !!this.src() &&
      (this.resolvedKind() === 'file' ||
        (this.resolvedKind() === 'image' && this.failed())),
  );

  readonly resolvedKind = computed<Exclude<NMediaPreviewKind, 'auto'>>(() => {
    if (this.kind() !== 'auto') {
      return this.kind() as Exclude<NMediaPreviewKind, 'auto'>;
    }

    const src = this.src() ?? '';
    const kind = getMediaKindFromFile(
      src.startsWith('data:')
        ? { type: src.slice(5) }
        : // Signed URLs have a query after the name of the file.
          { name: src.split(/[?#]/)[0] },
    );

    if (kind === 'image' || kind === 'video' || kind === 'audio') {
      return kind;
    }

    return 'file';
  });
}

