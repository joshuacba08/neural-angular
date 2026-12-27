import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  ContentChild,
  Directive,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { Swipe } from '../drag/swipe.directive.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { logicalKey } from '../overlay/direction.js';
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
  imports: [CommonModule, NIcon, Swipe],
  template: `
    <section
      class="n-carousel"
      [class.n-carousel--vertical]="orientation() === 'vertical'"
      role="region"
      [attr.aria-roledescription]="t.carouselRole"
      [attr.aria-label]="ariaLabel()"
      tabindex="0"
      (mouseenter)="hovered.set(true)"
      (mouseleave)="hovered.set(false)"
      (focusin)="focused.set(true)"
      (focusout)="focused.set(false)"
      (keydown)="onKeydown($event)"
    >
      <div class="n-carousel__frame">
        @if (showNavigators()) {
          <button
            type="button"
            class="n-carousel__nav n-carousel__nav--prev"
            [attr.aria-label]="t.previousSlide"
            [attr.aria-disabled]="!circular() && currentPage() <= 0 ? 'true' : null"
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
          [nSwipe]="orientation() === 'horizontal'"
          (swiped)="$event > 0 ? next() : prev()"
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
                [attr.inert]="isVisible($index) ? null : ''"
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
            [attr.aria-disabled]="
              !circular() && currentPage() >= pageCount() - 1 ? 'true' : null
            "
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

      @if (
        pageCount() > 1 &&
        (showIndicators() || showProgress() || autoplayInterval() > 0)
      ) {
        <div class="n-carousel__footer">
          @if (autoplayInterval() > 0) {
            <button
              type="button"
              class="n-carousel__play"
              [attr.aria-label]="stopped() ? t.playSlides : t.pauseSlides"
              (click)="stopped.set(!stopped())"
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="currentColor"
                aria-hidden="true"
              >
                <path [attr.d]="stopped() ? 'M3 1.5v9l7.5-4.5z' : 'M2 1.5h3v9H2zM7 1.5h3v9H7z'" />
              </svg>
            </button>
          }
          @if (showIndicators()) {
            <div
              class="n-carousel__indicators"
              role="group"
              [attr.aria-label]="t.chooseSlide"
            >
              @for (idx of indicatorIndices(); track idx) {
                <button
                  type="button"
                  class="n-carousel__dot"
                  [class.n-carousel__dot--active]="idx === currentPage()"
                  [attr.aria-current]="idx === currentPage() ? 'true' : null"
                  [attr.aria-label]="t.goToPage(idx + 1)"
                  (click)="goToPage(idx)"
                ></button>
              }
            </div>
          }

          @if (showProgress() || autoplayInterval() > 0) {
            <span class="n-carousel__counter">
              <bdi dir="ltr">{{ currentPage() + 1 }} / {{ pageCount() }}</bdi>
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
        flex: none;
        width: 100%;
        height: var(--n-carousel-height, 260px);
        touch-action: auto;
      }

      .n-carousel__track {
        display: flex;
        transition: transform 360ms cubic-bezier(0.22, 1, 0.36, 1);
        will-change: transform;
      }

      .n-carousel--vertical .n-carousel__track {
        flex-direction: column;
        height: 100%;
      }

      .n-carousel__slide {
        flex: 0 0 calc(100% / var(--n-carousel-visible, 1));
        min-width: 0;
        padding: 0 6px;
        box-sizing: border-box;
      }

      .n-carousel--vertical .n-carousel__slide {
        min-height: 0;
        padding: 6px 0;
        overflow: hidden;
      }

      .n-carousel__nav:focus-visible,
      .n-carousel__play:focus-visible,
      .n-carousel__dot:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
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
        .n-carousel__nav:hover:not([aria-disabled='true']) {
          background: color-mix(in srgb, var(--n-color-secondary) 16%, transparent);
          border-color: var(--n-color-primary);
          color: var(--n-text-1);
        }
      }

      .n-carousel__nav[aria-disabled='true'] {
        opacity: 0.32;
        cursor: not-allowed;
      }

      .n-carousel__footer {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
      }

      .n-carousel__play {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 28px;
        height: 28px;
        padding: 0;
        border: 1px solid var(--n-border-1);
        border-radius: 999px;
        background: var(--n-surface-2);
        color: var(--n-text-2);
        cursor: pointer;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-carousel__indicators {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 16px 6px;
      }

      /* The dots are small, but the area to press them is not. */
      .n-carousel__dot::before {
        position: absolute;
        inset: -8px -3px;
        content: '';
      }

      .n-carousel__dot {
        position: relative;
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

      @media (forced-colors: active) {
        .n-carousel__dot {
          border: 1px solid ButtonBorder;
        }

        .n-carousel__dot--active {
          border-color: Highlight;
          background: Highlight;
        }
      }
    `,
  ],
})
export class NCarousel<T = any> {
  protected readonly t = injectNeuralMessages();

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
   * Milliseconds between automatic page changes. `0` turns autoplay off. A
   * button lets users stop it.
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

  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  /** Whether the user stopped the autoplay. */
  protected readonly stopped = signal(false);
  protected readonly paused = computed(
    () => this.stopped() || this.hovered() || this.focused(),
  );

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

  private readonly firstVisible = computed(() =>
    Math.min(
      Math.max(0, this.value().length - this.effectiveVisible()),
      this.currentPage() * this.step(),
    ),
  );

  protected readonly trackTransform = computed(() => {
    const pct = (this.firstVisible() * 100) / this.effectiveVisible();
    return this.orientation() === 'vertical'
      ? `translate3d(0, -${pct}%, 0)`
      : `translate3d(calc(-${pct}% * var(--n-dir, 1)), 0, 0)`;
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
    // Each page stays the whole interval, also after the user changes it.
    afterRenderEffect((onCleanup) => {
      const ms = this.autoplayInterval();
      this.currentPage();
      if (
        ms <= 0 ||
        this.pageCount() < 2 ||
        this.paused() ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      const timer = window.setTimeout(() => this.next(true), ms);
      onCleanup(() => window.clearTimeout(timer));
    });
  }

  /** Slides out of view take no focus and are not read. */
  protected isVisible(index: number): boolean {
    const first = this.firstVisible();
    return index >= first && index < first + this.effectiveVisible();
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
    // The arrows of a control in a slide belong to the control.
    if (
      event.defaultPrevented ||
      (event.target as Element).closest(
        'input, textarea, select, [contenteditable="true"], [role="slider"]',
      )
    ) {
      return;
    }
    const key = logicalKey(event, event.currentTarget as Element);
    if (key === 'ArrowRight' || key === 'ArrowDown') {
      event.preventDefault();
      this.next();
    } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
      event.preventDefault();
      this.prev();
    }
  }
}
