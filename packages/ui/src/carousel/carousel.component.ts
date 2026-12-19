import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  ContentChild,
  DestroyRef,
  Directive,
  inject,
  input,
  model,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';

import { keepTouch, scrollsInside } from '../drag/keep-touch.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type {
  NCarouselPageEvent,
  NCarouselResponsiveOption,
} from './carousel.types.js';

/**
 * Template for each slide of an `n-carousel`. Receives the item and its
 * `index`.
 */
@Directive({
  selector: '[nCarouselItem]',
  standalone: true,
})
export class NCarouselItemTemplate {
  /** The template itself. */
  readonly templateRef = inject<TemplateRef<any>>(TemplateRef);
}

/**
 * Shows a list of items as slides, with buttons, indicators, arrow keys, swipe
 * and optional autoplay.
 */
@Component({
  selector: 'n-carousel',
  standalone: true,
  imports: [CommonModule, NIcon],
  template: `
    <section
      class="n-carousel"
      [class.n-carousel--vertical]="orientation() === 'vertical'"
      role="region"
      [attr.aria-roledescription]="t.carouselRole"
      [attr.aria-label]="ariaLabel()"
      tabindex="0"
      (mouseenter)="paused.set(true)"
      (mouseleave)="paused.set(false)"
      (focusin)="paused.set(true)"
      (focusout)="paused.set(false)"
      (keydown)="onKeydown($event)"
    >
      <div class="n-carousel__frame">
        @if (showNavigators()) {
          <button
            type="button"
            class="n-carousel__nav n-carousel__nav--prev"
            [attr.aria-label]="t.previousSlide"
            [disabled]="!circular() && currentPage() <= 0"
            (click)="prev()"
          >
            <n-icon
              [name]="
                orientation() === 'vertical' ? 'chevron-up' : 'chevron-left'
              "
              size="sm"
              aria-hidden="true"
            />
          </button>
        }

        <div
          class="n-carousel__viewport"
          (pointerdown)="onPointerDown($event)"
          (pointerup)="onPointerUp($event)"
          (touchstart)="onTouchStart($event)"
          (touchmove)="onTouchMove($event)"
        >
          <div
            class="n-carousel__track"
            [style.--n-carousel-visible]="effectiveVisible()"
            [style.transform]="trackTransform()"
          >
            @for (item of value(); track $index) {
              <div
                class="n-carousel__slide"
                role="group"
                [attr.aria-roledescription]="t.slideRole"
                [attr.aria-label]="t.slideOf($index + 1, value().length)"
              >
                @if (itemTemplate) {
                  <ng-container
                    *ngTemplateOutlet="
                      itemTemplate.templateRef;
                      context: { $implicit: item, index: $index }
                    "
                  />
                } @else {
                  <div class="n-carousel__default-card">{{ item }}</div>
                }
              </div>
            }
          </div>
        </div>

        @if (showNavigators()) {
          <button
            type="button"
            class="n-carousel__nav n-carousel__nav--next"
            [attr.aria-label]="t.nextSlide"
            [disabled]="!circular() && currentPage() >= pageCount() - 1"
            (click)="next()"
          >
            <n-icon
              [name]="
                orientation() === 'vertical' ? 'chevron-down' : 'chevron-right'
              "
              size="sm"
              aria-hidden="true"
            />
          </button>
        }
      </div>

      @if (showIndicators() && pageCount() > 1) {
        <div class="n-carousel__footer">
          <div
            class="n-carousel__indicators"
            role="tablist"
            [attr.aria-label]="t.chooseSlide"
          >
            @for (idx of indicatorIndices(); track idx) {
              <button
                type="button"
                role="tab"
                class="n-carousel__dot"
                [class.n-carousel__dot--active]="idx === currentPage()"
                [attr.aria-selected]="idx === currentPage()"
                [attr.aria-label]="t.goToPage(idx + 1)"
                (click)="goToPage(idx)"
              ></button>
            }
          </div>

          @if (showProgress() || autoplayInterval() > 0) {
            <span class="n-carousel__counter">
              {{ currentPage() + 1 }} / {{ pageCount() }}
              @if (autoplayInterval() > 0 && paused()) {
                · {{ t.paused }}
              }
            </span>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-carousel {
        display: flex;
        flex-direction: column;
        gap: 14px;
        outline: none;
        width: 100%;
        box-sizing: border-box;
      }

      .n-carousel:focus-visible .n-carousel__viewport {
        box-shadow: var(--n-focus-ring);
      }

      .n-carousel__frame {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
      }

      .n-carousel--vertical .n-carousel__frame {
        flex-direction: column;
      }

      .n-carousel__viewport {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        border-radius: var(--n-radius-lg);
        /* The page still scrolls up and down; a sideways drag is a swipe. */
        touch-action: pan-y;
      }

      .n-carousel--vertical .n-carousel__viewport {
        width: 100%;
        touch-action: auto;
        max-height: 260px;
      }

      .n-carousel__track {
        display: flex;
        transition: transform 360ms cubic-bezier(0.22, 1, 0.36, 1);
        will-change: transform;
      }

      .n-carousel--vertical .n-carousel__track {
        flex-direction: column;
      }

      .n-carousel__slide {
        flex: 0 0 calc(100% / var(--n-carousel-visible, 1));
        min-width: 0;
        padding: 0 6px;
        box-sizing: border-box;
      }

      .n-carousel--vertical .n-carousel__slide {
        padding: 6px 0;
      }

      .n-carousel__default-card {
        padding: 20px;
        border-radius: var(--n-radius-md);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
        color: var(--n-text-1);
        text-align: center;
      }

      .n-carousel__nav {
        width: 34px;
        height: 34px;
        border-radius: var(--n-radius-full, 999px);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
        color: var(--n-text-2);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition:
          background 140ms ease,
          color 140ms ease,
          border-color 140ms ease;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .n-carousel__nav:hover:not(:disabled) {
          background: rgba(123, 92, 246, 0.16);
          border-color: var(--n-color-primary);
          color: var(--n-text-1);
        }
      }

      .n-carousel__nav:disabled {
        opacity: 0.32;
        cursor: not-allowed;
      }

      .n-carousel__footer {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
      }

      .n-carousel__indicators {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .n-carousel__dot {
        width: 8px;
        height: 8px;
        padding: 0;
        border: 0;
        border-radius: 999px;
        background: var(--n-border-2);
        cursor: pointer;
        transition:
          width 180ms ease,
          background 180ms ease;
      }

      .n-carousel__dot--active {
        width: 24px;
        background: var(
          --n-gradient-primary-secondary,
          linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)
        );
      }

      .n-carousel__counter {
        font-family: var(--n-font-mono);
        font-size: 11px;
        color: var(--n-text-3);
      }

      @media (prefers-reduced-motion: reduce) {
        .n-carousel__track {
          transition: none;
        }
      }
    `,
  ],
})
export class NCarousel<T = any> {
  protected readonly t = injectNeuralMessages();
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  /** Items to show, one per slide. */
  readonly value = input<ReadonlyArray<T>>([]);
  /** Number of slides visible at once. */
  readonly numVisible = input(3);
  /** Number of slides to move per page. */
  readonly numScroll = input(1);
  /** Continues from the last page to the first, and the other way round. */
  readonly circular = input(false, { transform: booleanAttribute });
  /** Direction in which the slides move. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /**
   * Milliseconds between automatic page changes. `0` turns autoplay off. Read
   * once, after the first render.
   */
  readonly autoplayInterval = input(0);
  /** Shows the previous and next buttons. */
  readonly showNavigators = input(true, { transform: booleanAttribute });
  /** Shows a button for each page. */
  readonly showIndicators = input(true, { transform: booleanAttribute });
  /** Shows the current page number next to the indicators. */
  readonly showProgress = input(false, { transform: booleanAttribute });
  /**
   * Number of slides for narrower windows. The smallest `breakpoint` that fits
   * the window replaces `numVisible` and `numScroll`. The server does not know
   * the window size, so it renders `numVisible` slides.
   */
  readonly responsiveOptions = input<readonly NCarouselResponsiveOption[]>([]);
  /** Accessible name of the carousel. */
  readonly ariaLabel = input(this.t.carousel);

  /** Index of the current page. */
  readonly page = model(0);
  /** Emitted with the page and the number of pages when the page changes. */
  readonly slideChange = output<NCarouselPageEvent>();

  @ContentChild(NCarouselItemTemplate) itemTemplate?: NCarouselItemTemplate;

  protected readonly paused = signal(false);
  private pointerStartX = 0;
  private touchStart = { x: 0, y: 0 };
  private ownsTouch = false;

  private readonly matchingOption = signal<
    NCarouselResponsiveOption | undefined
  >(undefined);
  private readonly step = computed(() => {
    const option = this.matchingOption();
    return Math.max(
      1,
      option ? (option.numScroll ?? option.numVisible) : this.numScroll(),
    );
  });

  protected readonly effectiveVisible = computed(() =>
    Math.max(
      1,
      Math.min(
        this.matchingOption()?.numVisible ?? this.numVisible(),
        Math.max(1, this.value().length),
      ),
    ),
  );
  /** The current page, also when there are now fewer pages. */
  protected readonly currentPage = computed(() =>
    Math.max(0, Math.min(this.page(), this.pageCount() - 1)),
  );

  protected readonly pageCount = computed(() => {
    const total = this.value().length;
    const vis = this.effectiveVisible();
    const step = this.step();
    if (total <= vis) return 1;
    return Math.ceil((total - vis) / step) + 1;
  });

  protected readonly indicatorIndices = computed(() =>
    Array.from({ length: this.pageCount() }, (_, i) => i),
  );

  protected readonly trackTransform = computed(() => {
    const step = this.step();
    const vis = this.effectiveVisible();
    const maxOffset = Math.max(0, this.value().length - vis);
    const offsetItems = Math.min(maxOffset, this.currentPage() * step);
    const pct = (offsetItems * 100) / vis;
    return this.orientation() === 'vertical'
      ? `translate3d(0, -${pct}%, 0)`
      : `translate3d(-${pct}%, 0, 0)`;
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const options = [...this.responsiveOptions()]
        .sort((a, b) => parseFloat(a.breakpoint) - parseFloat(b.breakpoint))
        .map((option) => ({
          option,
          query: window.matchMedia(`(max-width: ${option.breakpoint})`),
        }));
      const update = () =>
        this.matchingOption.set(
          options.find(({ query }) => query.matches)?.option,
        );
      update();
      options.forEach(({ query }) => query.addEventListener('change', update));
      onCleanup(() =>
        options.forEach(({ query }) =>
          query.removeEventListener('change', update),
        ),
      );
    });
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return;
      const ms = this.autoplayInterval();
      if (ms <= 0) return;
      const prefersReduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      const timer = window.setInterval(() => {
        if (!this.paused()) {
          this.next(true);
        }
      }, ms);
      this.destroyRef.onDestroy(() => window.clearInterval(timer));
    });
  }

  prev(): void {
    const curr = this.currentPage();
    if (curr > 0) {
      this.goToPage(curr - 1);
    } else if (this.circular()) {
      this.goToPage(this.pageCount() - 1);
    }
  }

  next(fromAutoplay = false): void {
    const curr = this.currentPage();
    const last = this.pageCount() - 1;
    if (curr < last) {
      this.goToPage(curr + 1);
    } else if (this.circular() || fromAutoplay) {
      this.goToPage(0);
    }
  }

  goToPage(target: number): void {
    const clamped = Math.max(0, Math.min(this.pageCount() - 1, target));
    this.page.set(clamped);
    this.slideChange.emit({ page: clamped, pageCount: this.pageCount() });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.next();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.prev();
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    this.pointerStartX = event.clientX;
  }

  /** Controls, and content of a slide that scrolls, keep their own gestures. */
  protected onTouchStart(event: TouchEvent): void {
    const target = event.target as Element;
    const { clientX, clientY } = event.touches[0];
    this.touchStart = { x: clientX, y: clientY };
    this.ownsTouch =
      this.orientation() === 'horizontal' &&
      !target.closest(
        'input, textarea, select, [contenteditable="true"]',
      ) &&
      !scrollsInside(target, event.currentTarget as Element);
  }

  protected onTouchMove(event: TouchEvent): void {
    const { clientX, clientY } = event.touches[0];
    const dx = Math.abs(clientX - this.touchStart.x);
    const dy = Math.abs(clientY - this.touchStart.y);
    if (this.ownsTouch && dx > dy) keepTouch(event);
  }

  protected onPointerUp(event: PointerEvent): void {
    const delta = event.clientX - this.pointerStartX;
    if (Math.abs(delta) > 40 && this.orientation() === 'horizontal') {
      if (delta < 0) this.next();
      else this.prev();
    }
  }
}
