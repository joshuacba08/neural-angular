import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Overlay } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';

import { Swipe } from '../drag/swipe.directive.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { directionOf, logicalKey } from '../overlay/direction.js';
import type {
  NGalleryItem,
  NGalleryThumbnailPosition,
} from './gallery.types.js';

/** Image viewer with thumbnails, captions, zoom and a full-size view. */
@Component({
  selector: 'n-gallery',
  standalone: true,
  imports: [CdkTrapFocus, NgTemplateOutlet, NIcon, Swipe],
  template: `
    <div
      class="n-gallery"
      [class.n-gallery--thumbs-top]="thumbnailsPosition() === 'top'"
      [class.n-gallery--thumbs-start]="thumbnailsPosition() === 'start'"
      [class.n-gallery--thumbs-end]="thumbnailsPosition() === 'end'"
      role="group"
      tabindex="0"
      [attr.aria-label]="ariaLabel()"
      (keydown)="onKeydown($event)"
    >
      <div
        class="n-gallery__stage"
        [class.n-gallery__stage--zoomed]="zoom() > 1"
        [nSwipe]="zoom() === 1"
        (swiped)="$event > 0 ? next() : prev()"
        (pointermove)="followPointer($event)"
      >
        @if (activeItem(); as item) {
          <img
            class="n-gallery__main-img"
            [src]="item.src"
            [alt]="item.alt"
            [style.transform]="'scale(' + zoom() + ')'"
            [style.transform-origin]="zoomOrigin()"
          />

          <div class="n-gallery__top-bar">
            <span class="n-gallery__counter">
              <bdi dir="ltr">{{ currentIndex() + 1 }} / {{ items().length }}</bdi>
            </span>

            <div class="n-gallery__tools">
              @if (item.meta) {
                <span class="n-gallery__meta">{{ item.meta }}</span>
              }
              @if (zoomable()) {
                <button
                  type="button"
                  class="n-gallery__tool-btn"
                  [attr.aria-label]="t.toggleZoom + ' ' + zoom() + '×'"
                  (click)="cycleZoom()"
                >
                  {{ zoom() }}×
                </button>
              }
              @if (fullscreenCapable()) {
                <button
                  type="button"
                  class="n-gallery__tool-btn"
                  [attr.aria-label]="t.openFullscreen"
                  (click)="lightboxOpen.set(true)"
                >
                  <n-icon name="external-link" size="xs" aria-hidden="true" />
                </button>
              }
            </div>
          </div>

          @if (showItemNavigators() && items().length > 1) {
            <ng-container [ngTemplateOutlet]="navigators" />
          }

          @if (showCaption() && (item.title || item.description)) {
            <div class="n-gallery__caption">
              @if (item.title) {
                <div class="n-gallery__caption-title">{{ item.title }}</div>
              }
              @if (item.description) {
                <div class="n-gallery__caption-desc">{{ item.description }}</div>
              }
            </div>
          }
        }
      </div>

      @if (showThumbnails() && items().length > 1) {
        <div
          #thumbs
          class="n-gallery__thumbs"
          role="group"
          [attr.aria-label]="t.thumbnails"
        >
          @for (item of items(); track item.src + '-' + $index) {
            <button
              type="button"
              class="n-gallery__thumb"
              [class.n-gallery__thumb--active]="$index === currentIndex()"
              [attr.aria-current]="$index === currentIndex() ? 'true' : null"
              [attr.aria-label]="t.viewImage(item.title || item.alt)"
              (click)="selectIndex($index)"
            >
              <img [src]="item.thumbnailSrc || item.src" alt="" loading="lazy" />
            </button>
          }
        </div>
      }
    </div>

    <ng-template #navigators>
      <button
        type="button"
        class="n-gallery__nav n-gallery__nav--prev"
        [attr.aria-label]="t.previousImage"
        [attr.aria-disabled]="!circular() && currentIndex() <= 0 ? 'true' : null"
        (click)="prev()"
      >
        <n-icon name="chevron-left" size="sm" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="n-gallery__nav n-gallery__nav--next"
        [attr.aria-label]="t.nextImage"
        [attr.aria-disabled]="
          !circular() && currentIndex() >= items().length - 1 ? 'true' : null
        "
        (click)="next()"
      >
        <n-icon name="chevron-right" size="sm" aria-hidden="true" />
      </button>
    </ng-template>

    <ng-template #lightbox>
      @if (activeItem(); as item) {
      <div
        class="n-gallery__lightbox"
        role="dialog"
        aria-modal="true"
        cdkTrapFocus
        cdkTrapFocusAutoCapture
        [attr.aria-label]="item.title || item.alt"
        (keydown)="onKeydown($event)"
        (click)="closeFromBackdrop($event)"
      >
        <div
          class="n-gallery__lightbox-inner"
          [nSwipe]="true"
          (swiped)="$event > 0 ? next() : prev()"
        >
          <button
            type="button"
            class="n-gallery__lb-close"
            [attr.aria-label]="t.closeFullscreen"
            (click)="lightboxOpen.set(false)"
          >
            <n-icon name="x" size="sm" aria-hidden="true" />
          </button>
          <img class="n-gallery__lb-img" [src]="item.src" [alt]="item.alt" />
          @if (item.title || item.description) {
            <div class="n-gallery__lb-caption">
              <strong>{{ item.title }}</strong>
              @if (item.description) {
                <span> — {{ item.description }}</span>
              }
            </div>
          }
        </div>
        @if (items().length > 1) {
          <ng-container [ngTemplateOutlet]="navigators" />
        }
      </div>
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-gallery {
        display: flex;
        flex-direction: column;
        gap: 10px;
        outline: none;
      }

      .n-gallery:focus-visible .n-gallery__stage {
        box-shadow: var(--n-focus-ring);
        outline: 2px solid var(--n-color-primary-bright);
      }

      .n-gallery__tool-btn:focus-visible,
      .n-gallery__nav:focus-visible,
      .n-gallery__lb-close:focus-visible {
        outline: 2px solid #fff;
        outline-offset: 2px;
      }

      .n-gallery__thumb:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 0;
        opacity: 1;
      }

      .n-gallery--thumbs-top {
        flex-direction: column-reverse;
      }

      .n-gallery--thumbs-start {
        flex-direction: row-reverse;
      }

      .n-gallery--thumbs-end {
        flex-direction: row;
      }

      .n-gallery__stage {
        position: relative;
        flex: 1;
        min-width: 0;
        aspect-ratio: 16 / 9;
        border-radius: var(--n-radius-lg);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-1);
        overflow: hidden;
        /* The page still scrolls up and down; a sideways drag is a swipe. */
        touch-action: pan-y;
      }

      .n-gallery__stage--zoomed {
        touch-action: none;
      }

      .n-gallery--thumbs-start .n-gallery__stage,
      .n-gallery--thumbs-end .n-gallery__stage {
        align-self: flex-start;
      }

      .n-gallery__main-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
        user-select: none;
        -webkit-user-drag: none;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-gallery__main-img {
          transition: none;
        }
      }

      .n-gallery__top-bar {
        position: absolute;
        top: 10px;
        inset-inline: 10px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        pointer-events: none;
      }

      .n-gallery__tools {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        pointer-events: auto;
      }

      .n-gallery__counter,
      .n-gallery__meta,
      .n-gallery__tool-btn {
        font-family: var(--n-font-mono);
        font-size: 11px;
        padding: 4px 9px;
        border-radius: 999px;
        background: rgba(10, 10, 20, 0.72);
        border: 1px solid rgba(255, 255, 255, 0.14);
        color: #f4f6ff;
        backdrop-filter: blur(8px);
      }

      .n-gallery__tool-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: normal;
        cursor: pointer;
        transition: border-color 140ms ease, background 140ms ease;
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .n-gallery__tool-btn:hover {
          border-color: var(--n-color-primary);
          background: color-mix(in srgb, var(--n-color-secondary) 32%, transparent);
        }
      }

      .n-gallery__nav {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 34px;
        height: 34px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(10, 10, 20, 0.68);
        color: #fff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        backdrop-filter: blur(8px);
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-gallery__nav[aria-disabled='true'] {
        opacity: 0.3;
        cursor: not-allowed;
      }

      .n-gallery__nav--prev {
        inset-inline-start: 12px;
      }

      .n-gallery__nav--next {
        inset-inline-end: 12px;
      }

      .n-gallery__caption {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        padding: 18px 16px 12px;
        background: linear-gradient(180deg, transparent 0%, rgba(8, 8, 16, 0.88) 72%);
        color: #fff;
      }

      .n-gallery__caption-title {
        font-size: 13.5px;
        font-weight: 600;
      }

      .n-gallery__caption-desc {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.72);
        margin-top: 2px;
      }

      .n-gallery__thumbs {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        padding: 2px;
      }

      .n-gallery--thumbs-start .n-gallery__thumbs,
      .n-gallery--thumbs-end .n-gallery__thumbs {
        flex-direction: column;
        width: 96px;
        flex-shrink: 0;
        overflow: hidden auto;
        /* The thumbnails scroll instead of making the image taller. */
        contain: size;
      }

      .n-gallery--thumbs-start .n-gallery__thumb,
      .n-gallery--thumbs-end .n-gallery__thumb {
        flex-basis: 54px;
        width: 100%;
      }

      .n-gallery__thumb {
        flex: 0 0 88px;
        height: 54px;
        padding: 0;
        border-radius: var(--n-radius-sm);
        border: 2px solid transparent;
        background: var(--n-surface-2);
        overflow: hidden;
        cursor: pointer;
        opacity: 0.6;
        transition: opacity 140ms ease, border-color 140ms ease;
      }

      .n-gallery__thumb--active {
        opacity: 1;
        border-color: var(--n-color-primary);
      }

      @media (hover: hover) {
        .n-gallery__thumb:hover {
          opacity: 1;
          border-color: var(--n-color-primary);
        }
      }

      .n-gallery__thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      .n-gallery__lightbox {
        position: fixed;
        inset: 0;
        background: rgba(6, 6, 14, 0.88);
        backdrop-filter: blur(10px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: max(24px, var(--n-safe-top)) max(24px, var(--n-safe-right))
          max(24px, var(--n-safe-bottom)) max(24px, var(--n-safe-left));
      }

      .n-gallery__lightbox-inner {
        position: relative;
        touch-action: pan-y;
        max-width: min(92vw, 1080px);
        max-height: 90dvh;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .n-gallery__lb-img {
        max-width: 100%;
        max-height: 80dvh;
        border-radius: var(--n-radius-lg);
        border: 1px solid var(--n-border-2);
        object-fit: contain;
        user-select: none;
        -webkit-user-drag: none;
      }

      .n-gallery__lb-close {
        position: absolute;
        top: 10px;
        inset-inline-end: 10px;
        width: 34px;
        height: 34px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(12, 12, 22, 0.82);
        color: #fff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-gallery__lb-caption {
        font-size: 13px;
        color: rgba(255, 255, 255, 0.85);
        text-align: center;
      }

      @media (forced-colors: active) {
        .n-gallery__thumb:not(.n-gallery__thumb--active) {
          border-color: Canvas;
        }

        .n-gallery__thumb--active {
          border-color: Highlight;
        }
      }
    `,
  ],
})
export class NGallery {
  protected readonly t = injectNeuralMessages();
  /** Images to show, with their alternative text and optional caption. */
  readonly items = input<ReadonlyArray<NGalleryItem>>([]);
  /** Side of the image where the thumbnails appear. */
  readonly thumbnailsPosition = input<NGalleryThumbnailPosition>('bottom');
  /** Shows the thumbnails when there is more than one image. */
  readonly showThumbnails = input(true, { transform: booleanAttribute });
  /** Shows the previous and next buttons when there is more than one image. */
  readonly showItemNavigators = input(true, { transform: booleanAttribute });
  /** Shows the title and description of the image. */
  readonly showCaption = input(true, { transform: booleanAttribute });
  /** Continues from the last image to the first, and the other way round. */
  readonly circular = input(true, { transform: booleanAttribute });
  /** Shows the zoom button. */
  readonly zoomable = input(true, { transform: booleanAttribute });
  /** Shows the button that opens the image over the page. */
  readonly fullscreenCapable = input(true, { transform: booleanAttribute });

  /** Accessible name of the gallery. */
  readonly ariaLabel = input(this.t.gallery);

  /** Index of the image shown. */
  readonly activeIndex = model(0);

  protected readonly zoom = signal<1 | 1.5 | 2>(1);
  /** Point of the image that stays in place when it is zoomed. */
  protected readonly zoomOrigin = signal('50% 50%');
  protected readonly lightboxOpen = signal(false);
  private readonly lightbox = viewChild.required<TemplateRef<unknown>>('lightbox');
  private readonly thumbs = viewChild<ElementRef<HTMLElement>>('thumbs');
  private readonly overlay = inject(Overlay);
  private readonly viewContainerRef = inject(ViewContainerRef);

  /** Index of the image shown, also when there are now fewer images. */
  protected readonly currentIndex = computed(() =>
    Math.max(0, Math.min(this.items().length - 1, this.activeIndex())),
  );
  protected readonly activeItem = computed<NGalleryItem | null>(
    () => this.items()[this.currentIndex()] ?? null,
  );

  constructor() {
    effect((onCleanup) => {
      if (!this.lightboxOpen()) return;
      const view = this.overlay.create({
        direction: directionOf(this.viewContainerRef.element.nativeElement),
        positionStrategy: this.overlay.position().global(),
        scrollStrategy: this.overlay.scrollStrategies.block(),
        disposeOnNavigation: true,
      });
      view.attach(new TemplatePortal(this.lightbox(), this.viewContainerRef));
      view.keydownEvents().subscribe((event) => {
        if (event.key === 'Escape') this.lightboxOpen.set(false);
      });
      // The browser history can also remove the view.
      const closed = view
        .detachments()
        .subscribe(() => this.lightboxOpen.set(false));
      onCleanup(() => {
        closed.unsubscribe();
        view.dispose();
      });
    });

    // Scrolls only the thumbnails, not the page.
    afterRenderEffect(() => {
      const list = this.thumbs()?.nativeElement;
      const thumb = list?.children[this.currentIndex()] as
        | HTMLElement
        | undefined;
      if (!list || !thumb) return;
      const area = list.getBoundingClientRect();
      const box = thumb.getBoundingClientRect();
      list.scrollBy({
        left: box.left + box.width / 2 - (area.left + area.width / 2),
        top: box.top + box.height / 2 - (area.top + area.height / 2),
        behavior: 'instant',
      });
    });
  }

  selectIndex(index: number): void {
    const total = this.items().length;
    if (total === 0) return;
    const clamped = Math.max(0, Math.min(total - 1, index));
    this.activeIndex.set(clamped);
    this.zoom.set(1);
    this.zoomOrigin.set('50% 50%');
  }

  prev(): void {
    const curr = this.currentIndex();
    if (curr > 0) this.selectIndex(curr - 1);
    else if (this.circular()) this.selectIndex(this.items().length - 1);
  }

  next(): void {
    const curr = this.currentIndex();
    if (curr < this.items().length - 1) this.selectIndex(curr + 1);
    else if (this.circular()) this.selectIndex(0);
  }

  protected cycleZoom(): void {
    const next = this.zoom() === 1 ? 1.5 : this.zoom() === 1.5 ? 2 : 1;
    this.zoom.set(next);
  }

  /** Moves a zoomed image with the pointer, to see all its parts. */
  protected followPointer(event: PointerEvent): void {
    if (this.zoom() === 1) return;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    this.zoomOrigin.set(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  }

  /** Closes the full view with a press outside the image and the buttons. */
  protected closeFromBackdrop(event: Event): void {
    if (event.target === event.currentTarget) {
      this.lightboxOpen.set(false);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const key = logicalKey(event, event.currentTarget as Element);
    if (key === 'ArrowRight') {
      event.preventDefault();
      this.next();
    } else if (key === 'ArrowLeft') {
      event.preventDefault();
      this.prev();
    }
  }
}
