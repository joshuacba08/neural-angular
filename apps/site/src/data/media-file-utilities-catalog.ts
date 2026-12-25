import type { ComponentEntry } from './components-catalog';
import { siteConfig } from './site';

const sb = (path: string) => `${siteConfig.storybookUrl}?path=${path}`;

export const mediaFileUtilitiesCatalog: ComponentEntry[] = [
  {
    slug: 'carousel',
    name: 'Carousel',
    symbol: 'NCarousel',
    selector: 'n-carousel',
    category: 'Media',
    summary: 'Horizontal or vertical content slider with pointer swipe gestures, circular looping, and SSR-safe reduced-motion autoplay.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/media-carousel--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Basic', id: 'media-carousel--basic' },
      { label: 'Playground', id: 'media-carousel--playground' },
    ],
    sourceDir: 'packages/ui/src/carousel',
    usageCode: `import { NCarousel, NCarouselItemTemplate } from '@neuralangular/angular-ui';

<n-carousel
  [value]="modules"
  [numVisible]="3"
  [numScroll]="1"
  [circular]="true"
  [showProgress]="true"
>
  <ng-template nCarouselItem let-item>
    <div class="card">{{ item.title }}</div>
  </ng-template>
</n-carousel>`,
    scientificSpec: {
      heading: 'SSR-Safe Autoplay & GPU Translate3d Sliding',
      summary: 'Slides items using hardware-composited translate3d transforms and activates optional autoplay strictly after afterNextRender while auto-pausing on hover, focus, or prefers-reduced-motion.',
      metrics: [
        { label: 'Autoplay Safety', value: 'SSR + WCAG 2.3.3', note: 'Never allocates timers on server; bypasses on reduced-motion' },
        { label: 'Differential', value: 'Auto-Pause + Swipe', note: 'Pointer drag gestures + hover/focus pause indicator' },
        { label: 'ARIA Pattern', value: 'carousel region', note: 'role="region" aria-roledescription="carousel" + slide tabs' },
      ],
      invariants: [
        {
          title: 'Zero-overflow offset clamping',
          formula: 'offsetItems = min(value.length - effectiveVisible, page * numScroll)',
          detail: 'Guarantees the final carousel page never exposes blank trailing slots, also when responsiveOptions changes the number of slides.',
        },
      ],
    },
    tokens: ['--n-surface-2', '--n-border-1', '--n-color-primary', '--n-gradient-primary-secondary', '--n-focus-ring'],
    classes: ['.n-carousel', '.n-carousel__track', '.n-carousel__slide', '.n-carousel__dot--active'],
    dos: ['Set autoplayInterval="0" for information-dense dashboards where auto-advancing disrupts reading.'],
    donts: ['Avoid nesting interactive horizontal sliders inside a horizontal NCarousel track.'],
    a11yUseCases: ['Pause autoplay automatically when hovered or focused', 'Support keyboard ArrowLeft/ArrowRight navigation'],
    keyboard: [
      { key: 'ArrowRight / ArrowDown', action: 'Advances to the next slide page.' },
      { key: 'ArrowLeft / ArrowUp', action: 'Moves to the previous slide page.' },
    ],
    ariaNotes: 'A named region. Slides out of view cannot receive focus, and autoplay has a pause button.',
  },
  {
    slug: 'gallery',
    name: 'Gallery',
    symbol: 'NGallery',
    selector: 'n-gallery',
    category: 'Media',
    summary: 'Media showcase with configurable thumbnail strips (bottom/top/left/right), metadata pills, 1×/1.5×/2× zoom, and fullscreen lightbox.',
    heroTone: 'cyan',
    badge: 'New',
    storybookPath: sb('/docs/media-gallery--docs'),
    liveHeight: 460,
    liveStories: [
      { label: 'Basic', id: 'media-gallery--basic' },
      { label: 'Playground', id: 'media-gallery--playground' },
    ],
    sourceDir: 'packages/ui/src/gallery',
    usageCode: `import { NGallery, type NGalleryItem } from '@neuralangular/angular-ui';

<n-gallery
  [items]="captures"
  thumbnailsPosition="bottom"
  [zoomable]="true"
  [fullscreenCapable]="true"
/>`,
    scientificSpec: {
      heading: 'Stage + Thumbnail Synchronization & Lightbox',
      summary: 'Keeps activeIndex signal synchronized across main stage, thumbnail strip, keyboard arrows, and modal fullscreen lightbox while resetting zoom deterministically on slide changes.',
      metrics: [
        { label: 'Thumbnails', value: '4 Positions', note: 'bottom, top, left, or right rail layout' },
        { label: 'Differential', value: 'Zoom + Lightbox', note: 'Built-in 1×/1.5×/2× stage zoom, metadata pill & fullscreen dialog' },
        { label: 'Keyboard', value: '← / → / Esc', note: 'Full keyboard browsing and instant lightbox dismissal' },
      ],
      invariants: [
        {
          title: 'Zoom-reset on navigation',
          formula: 'selectIndex(i) => zoom.set(1)',
          detail: 'Switching media resets stage magnification to 1× so the next image never opens unexpectedly cropped.',
        },
      ],
    },
    tokens: ['--n-surface-1', '--n-surface-2', '--n-border-1', '--n-color-primary', '--n-font-mono'],
    classes: ['.n-gallery', '.n-gallery__stage', '.n-gallery__thumbs', '.n-gallery__lightbox'],
    dos: ['Provide descriptive alt text and optional meta badges (resolution, codec, audit status) on every NGalleryItem.'],
    donts: ['Avoid omitting thumbnailSrc when main src images exceed 5MB; supply lightweight thumbnails for fast scrolling.'],
    a11yUseCases: ['Render fullscreen lightbox as role="dialog" aria-modal="true" with Escape close', 'Label every thumbnail tab cleanly'],
    keyboard: [
      { key: 'ArrowLeft / ArrowRight', action: 'Cycles through gallery items.' },
      { key: 'Escape', action: 'Closes the full view. The back button of the browser also closes it.' },
    ],
    ariaNotes: 'The thumbnails are a group and the current one has aria-current. The full view is a modal dialog.',
  },
  {
    slug: 'file-upload',
    name: 'FileUpload',
    symbol: 'NFileUpload',
    selector: 'n-file-upload',
    category: 'File',
    summary: 'Advanced and basic file uploader with drag-and-drop, MIME/size validation, live quota meter, duplicate guard, thumbnail previews, and CVA.',
    heroTone: 'blue',
    badge: 'New',
    cvaSupported: true,
    storybookPath: sb('/docs/file-fileupload--docs'),
    liveHeight: 460,
    liveStories: [
      { label: 'Advanced', id: 'file-fileupload--advanced' },
      { label: 'Basic', id: 'file-fileupload--basic' },
      { label: 'Playground', id: 'file-fileupload--playground' },
    ],
    sourceDir: 'packages/ui/src/file-upload',
    usageCode: `import { Component, signal } from '@angular/core';
import { NFileUpload, type NFileUploadEntry } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-attachments',
  imports: [NFileUpload],
  template: \`
    <n-file-upload
      accept=".png,.jpg,.pdf,.json"
      [maxFileSize]="5242880"
      [(files)]="files"
      (upload)="send($event)"
    />
  \`,
})
export class Attachments {
  protected readonly files = signal<NFileUploadEntry[]>([]);

  protected async send(entries: NFileUploadEntry[]): Promise<void> {
    for (const { id, file } of entries) {
      const body = new FormData();
      if (file) body.append('file', file);
      const sent = await fetch('/api/files', { method: 'POST', body }).then(
        (response) => response.ok,
        () => false,
      );
      this.files.update((files) =>
        files.map((entry) =>
          entry.id === id
            ? { ...entry, progress: sent ? 100 : 0, status: sent ? 'uploaded' : 'error' }
            : entry,
        ),
      );
    }
  }
}`,
    scientificSpec: {
      heading: 'Multi-Constraint Ingestion & Memory-Safe ObjectURL Lifecycle',
      summary: 'Validates MIME accept rules, per-file maxFileSize, aggregate maxTotalSize quota, maxFiles count, and name+size deduplication before queueing—revoking all preview ObjectURLs via DestroyRef.',
      metrics: [
        { label: 'Upload Modes', value: 'Advanced + Basic', note: 'Full dropzone queue or compact single-button trigger' },
        { label: 'Differential', value: 'Quota + Dedup', note: 'Live total quota progress bar, duplicate blocking & per-file retry' },
        { label: 'Memory Safety', value: 'DestroyRef', note: 'Automatically revokes every image preview blob URL on destroy' },
      ],
      invariants: [
        {
          title: 'Zero blob URL leaks',
          formula: 'onDestroy => createdObjectUrls.forEach(URL.revokeObjectURL)',
          detail: 'Prevents browser memory growth when users attach and clear high-resolution image batches repeatedly.',
        },
      ],
    },
    tokens: ['--n-surface-1', '--n-surface-2', '--n-surface-3', '--n-gradient-primary-secondary', '--n-color-danger'],
    classes: ['.n-fu', '.n-fu__toolbar', '.n-fu__quota', '.n-fu__dropzone', '.n-fu__item'],
    dos: ['Set [maxTotalSize] whenever uploading to serverless endpoints (e.g. 4.5MB Vercel payload limits) so the quota bar warns users upfront.', 'Set the status of each entry to uploaded or error when your server answers. The component never sends files or assumes that they arrived.'],
    donts: ['Never trust client-side accept extensions alone—re-validate file magic bytes and MIME headers on your server route.'],
    a11yUseCases: ['Announce rejected files inside role="alert" validation banners', 'Provide explicit Remove and Retry aria-labels per queued file'],
    keyboard: [
      { key: 'Tab / Enter', action: 'Activates Choose, Upload, Clear, Retry, and per-file Remove buttons.' },
    ],
    ariaNotes: 'Each upload has a progressbar, and errors are announced. After removing a file, focus stays in the list.',
  },
  {
    slug: 'filter-service',
    name: 'FilterService',
    symbol: 'NFilterService',
    selector: 'inject(NFilterService)',
    category: 'Utilities',
    summary: 'Injectable filtering engine with 18 match modes (including typo-tolerant fuzzy & regex), AND/OR rule trees, and createFilteredSignal().',
    heroTone: 'emerald',
    badge: 'New',
    storybookPath: sb('/docs/utilities-filterservice--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Interactive', id: 'utilities-filterservice--interactive' },
    ],
    sourceDir: 'packages/ui/src/filter-service',
    usageCode: `import { inject, signal } from '@angular/core';
import { NFilterService, NFilterMatchMode, createFilteredSignal } from '@neuralangular/angular-ui';

const filterService = inject(NFilterService);
const results = createFilteredSignal(records, query, {
  fields: ['name', 'pkg'],
  matchMode: NFilterMatchMode.FUZZY,
  service: filterService,
});`,
    scientificSpec: {
      heading: '18-Predicate Filtering Engine & Signal Composition',
      summary: 'Provides full PrimeNG FilterService predicate parity plus typo-tolerant Levenshtein fuzzy search, ReDoS-bounded regex, recursive AND/OR filterGroup trees, and reactive Angular computed signals.',
      metrics: [
        { label: 'Built-in Modes', value: '18 Predicates', note: 'Text, numeric, range, UTC calendar dates, fuzzy & regex' },
        { label: 'Differential #1', value: 'Fuzzy + Group', note: 'Typo-tolerant Levenshtein matching + nested AND/OR rule trees' },
        { label: 'Differential #2', value: 'Signals Native', note: 'createFilteredSignal() composes zero-boilerplate computed views' },
      ],
      invariants: [
        {
          title: 'ReDoS length cap & graceful fallback',
          formula: 'regexMode: String(filter).slice(0, 128) inside try/catch',
          detail: 'Malformed user regex patterns return false safely instead of throwing uncaught exceptions in reactive computed graphs.',
        },
      ],
    },
    serviceApi: {
      name: 'NFilterService',
      description: 'Injectable root filtering utility with 18 built-in predicates, custom registration, AND/OR groups, and Signals integration.',
      methods: [
        { prop: 'filter(value, fields, query, mode, locale?)', type: 'T[]', defaultVal: '-', description: 'Filters an array across dot-path fields using any registered match mode.' },
        { prop: 'filterGroup(items, group, locale?)', type: 'T[]', defaultVal: '-', description: 'Evaluates nested { operator: "and" | "or", rules } predicate trees.' },
        { prop: 'register(name, predicate)', type: 'void', defaultVal: '-', description: 'Registers custom domain-specific match modes globally.' },
        { prop: 'createFilteredSignal(src, query, opts)', type: 'Signal<T[]>', defaultVal: '-', description: 'Returns a reactive Signal<T[]> recomputed automatically when source, query, or matchMode signals update.' },
      ],
    },
    tokens: ['--n-field-bg', '--n-field-border'],
    classes: ['NFilterService', 'NFilterMatchMode', 'createFilteredSignal'],
    dos: ['Use NFilterMatchMode.FUZZY in command palettes and catalog search boxes to forgive minor user typos.'],
    donts: ['Avoid running client-side fuzzy search over >50,000 rows per keystroke without debouncing or server-side indexing.'],
    a11yUseCases: ['Announce filtered result counts (e.g. "2 / 4 matched") to assistive technology via aria-live'],
    keyboard: [
      { key: 'Service API', action: 'Headless Angular injectable utility — binds cleanly to any input, table, or dataview.' },
    ],
    ariaNotes: '100% pure TypeScript injectable service with zero DOM dependencies and full SSR compatibility.',
  },
];
