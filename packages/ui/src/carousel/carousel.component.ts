import {
  Component,
  ContentChild,
  DestroyRef,
  Directive,
  PLATFORM_ID,
  TemplateRef,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';

import { NIcon } from '../icon/icon.component.js';
import type {
  NCarouselPageEvent,
  NCarouselResponsiveOption,
} from './carousel.types.js';

@Directive({
  selector: '[nCarouselItem]',
  standalone: true,
})
export class NCarouselItemTemplate {
  constructor(public readonly templateRef: TemplateRef<any>) {}
}

@Component({
  selector: 'n-carousel',
  standalone: true,
  imports: [CommonModule, NIcon],
  template: `
    <section
      class="n-carousel"
      [class.n-carousel--vertical]="orientation() === 'vertical'"
      role="region"
      aria-roledescription="carousel"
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
            aria-label="Previous slide"
            [disabled]="!circular() && page() <= 0"
            (click)="prev()"
          >
            <n-icon
              [name]="orientation() === 'vertical' ? 'chevron-up' : 'chevron-left'"
              size="sm"
              aria-hidden="true"
            />
          </button>
        }

        <div
          class="n-carousel__viewport"
          (pointerdown)="onPointerDown($event)"
          (pointerup)="onPointerUp($event)"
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
                aria-roledescription="slide"
                [attr.aria-label]="'Slide ' + ($index + 1) + ' of ' + value().length"
              >
                @if (itemTemplate) {
                  <ng-container
                    *ngTemplateOutlet="itemTemplate.templateRef; context: { $implicit: item, index: $index }"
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
            aria-label="Next slide"
            [disabled]="!circular() && page() >= pageCount() - 1"
            (click)="next()"
          >
            <n-icon
              [name]="orientation() === 'vertical' ? 'chevron-down' : 'chevron-right'"
              size="sm"
              aria-hidden="true"
            />
          </button>
        }
      </div>

      @if (showIndicators() && pageCount() > 1) {
        <div class="n-carousel__footer">
          <div class="n-carousel__indicators" role="tablist" aria-label="Choose a slide">
            @for (idx of indicatorIndices(); track idx) {
              <button
                type="button"
                role="tab"
                class="n-carousel__dot"
                [class.n-carousel__dot--active]="idx === page()"
                [attr.aria-selected]="idx === page()"
                [attr.aria-label]="'Go to page ' + (idx + 1)"
                (click)="goToPage(idx)"
              ></button>
            }
          </div>

          @if (showProgress() || autoplayInterval() > 0) {
            <span class="n-carousel__counter">
              {{ page() + 1 }} / {{ pageCount() }}
              @if (autoplayInterval() > 0 && paused()) {
                · paused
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
      }

      .n-carousel--vertical .n-carousel__viewport {
        width: 100%;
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
        transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
      }

      .n-carousel__nav:hover:not(:disabled) {
        background: rgba(123, 92, 246, 0.16);
        border-color: var(--n-color-primary);
        color: var(--n-text-1);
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
        transition: width 180ms ease, background 180ms ease;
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
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  readonly value = input<ReadonlyArray<T>>([]);
  readonly numVisible = input(3);
  readonly numScroll = input(1);
  readonly circular = input(false);
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly autoplayInterval = input(0);
  readonly showNavigators = input(true);
  readonly showIndicators = input(true);
  readonly showProgress = input(false);
  readonly responsiveOptions = input<NCarouselResponsiveOption[]>([]);
  readonly ariaLabel = input('Content carousel');

  readonly page = model(0);
  readonly slideChange = output<NCarouselPageEvent>();

  @ContentChild(NCarouselItemTemplate) itemTemplate?: NCarouselItemTemplate;

  protected readonly paused = signal(false);
  private pointerStartX = 0;

  protected readonly effectiveVisible = computed(() =>
    Math.max(1, Math.min(this.numVisible(), Math.max(1, this.value().length))),
  );

  protected readonly pageCount = computed(() => {
    const total = this.value().length;
    const vis = this.effectiveVisible();
    const step = Math.max(1, this.numScroll());
    if (total <= vis) return 1;
    return Math.ceil((total - vis) / step) + 1;
  });

  protected readonly indicatorIndices = computed(() =>
    Array.from({ length: this.pageCount() }, (_, i) => i),
  );

  protected readonly trackTransform = computed(() => {
    const step = Math.max(1, this.numScroll());
    const vis = this.effectiveVisible();
    const maxOffset = Math.max(0, this.value().length - vis);
    const offsetItems = Math.min(maxOffset, this.page() * step);
    const pct = (offsetItems * 100) / vis;
    return this.orientation() === 'vertical'
      ? `translate3d(0, -${pct}%, 0)`
      : `translate3d(-${pct}%, 0, 0)`;
  });

  constructor() {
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
    const curr = this.page();
    if (curr > 0) {
      this.goToPage(curr - 1);
    } else if (this.circular()) {
      this.goToPage(this.pageCount() - 1);
    }
  }

  next(fromAutoplay = false): void {
    const curr = this.page();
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

  protected onPointerUp(event: PointerEvent): void {
    const delta = event.clientX - this.pointerStartX;
    if (Math.abs(delta) > 40 && this.orientation() === 'horizontal') {
      if (delta < 0) this.next();
      else this.prev();
    }
  }
}
