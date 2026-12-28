import { Component, signal } from '@angular/core';
import {
  NCarousel,
  NCarouselItemTemplate,
  NDropzone,
  type NDropzoneFile,
  NFileUpload,
  type NFileUploadEntry,
  NGallery,
  NImageCompare,
  NMediaPreview,
} from '@neuralangular/angular-ui';

const swatch = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="${color}"/></svg>`,
  )}`;

/** Media components in the cases that are easy to miss. */
@Component({
  selector: 'app-media-behavior-fields',
  imports: [
    NCarousel,
    NCarouselItemTemplate,
    NDropzone,
    NFileUpload,
    NGallery,
    NImageCompare,
    NMediaPreview,
  ],
  template: `
    <section aria-label="Media behavior">
      <n-carousel ariaLabel="Forms deck" [value]="[1, 2, 3]" [numVisible]="1">
        <ng-template nCarouselItem let-item>
          <input [attr.aria-label]="'Note ' + item" value="text" />
        </ng-template>
      </n-carousel>

      <n-carousel
        ariaLabel="Playing deck"
        [autoplayInterval]="300"
        [numVisible]="1"
        [value]="[1, 2, 3]"
        (slideChange)="turns.set(turns() + 1)"
      />
      <output aria-label="Deck turns">{{ turns() }}</output>

      <n-carousel
        ariaLabel="Tall deck"
        orientation="vertical"
        [numVisible]="1"
        [value]="['Top', 'Middle', 'Bottom']"
      />

      <n-gallery
        ariaLabel="Colors"
        style="max-width: 320px"
        thumbnailsPosition="start"
        [circular]="false"
        [items]="swatches"
        [(activeIndex)]="color"
      />
      <output aria-label="Color shown">{{ color() }}</output>

      <n-image-compare
        ariaLabel="Color change"
        beforeAlt="Red square"
        afterAlt="Blue square"
        showSnapControls
        style="max-width: 420px"
        [beforeSrc]="swatches[0].src"
        [afterSrc]="swatches[1].src"
      />

      <n-media-preview
        title="Lost photo"
        [src]="'data:image/png;base64,bm90IGFuIGltYWdl'"
      />

      <n-dropzone title="Drop one file" [(files)]="dropped" />
      <output aria-label="Dropped files">{{ droppedNames() }}</output>

      <n-file-upload mode="basic" label="Contract" accept=".pdf" />
      <n-file-upload label="Photos" [(files)]="photos" />
      <button type="button" (click)="failPhoto()">Fail the first photo</button>
    </section>
  `,
})
export class MediaBehaviorFields {
  readonly turns = signal(0);
  readonly color = signal(0);
  readonly swatches = ['red', 'blue', 'green', 'gold', 'pink', 'teal'].map(
    (color) => ({ src: swatch(color), alt: `${color} square`, title: color }),
  );
  readonly dropped = signal<NDropzoneFile[]>([]);
  readonly photos = signal<NFileUploadEntry[]>([]);

  droppedNames(): string {
    return this.dropped()
      .map((file) => file.name)
      .join(', ');
  }

  failPhoto(): void {
    this.photos.update((photos) =>
      photos.map((photo, index) =>
        index === 0
          ? { ...photo, status: 'error', errorMessage: 'The server is full' }
          : photo,
      ),
    );
  }
}
