import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  ContentChild,
  Directive,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

/** Range of items that `n-virtual-scroller` shows. */
export interface NVirtualLazyLoadEvent {
  /** Index of the first item. */
  first: number;
  /** Index after the last item. */
  last: number;
}

/** Template for each item of an `n-virtual-scroller`. */
@Directive({
  selector: '[nVirtualItem]',
  standalone: true,
})
export class NVirtualItemTemplate {
  /** The template itself. */
  readonly templateRef = inject<TemplateRef<any>>(TemplateRef);
}

/**
 * Renders only the visible items of a long list with a fixed row height.
 */
@Component({
  selector: 'n-virtual-scroller',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="n-vscroll">
      @if (showStats()) {
        <div class="n-vscroll__hud">
          <span>
            {{ t.renderedRows }} <strong>{{ visibleSlice().length }}</strong> /
            {{ t.totalRows(itemCount()) }}
          </span>
          <span class="n-vscroll__hud-pill">
            {{ t.prunedRows(prunedPercent()) }}
          </span>
        </div>
      }

      <div
        #viewport
        class="n-vscroll__viewport"
        role="list"
        tabindex="0"
        [attr.aria-label]="ariaLabel()"
        [style.height.px]="scrollHeight()"
        (scroll)="onScroll($event)"
      >
        <div class="n-vscroll__spacer" [style.height.px]="totalHeight()">
          <div
            class="n-vscroll__content"
            [style.transform]="'translate3d(0, ' + offsetY() + 'px, 0)'"
          >
            @for (entry of visibleSlice(); track entry.index) {
              <div
                class="n-vscroll__row"
                role="listitem"
                [attr.data-index]="entry.index"
                [attr.aria-setsize]="items().length"
                [attr.aria-posinset]="entry.index + 1"
                [style.height.px]="itemSize()"
              >
                @if (loading()) {
                  <div class="n-vscroll__skeleton"></div>
                } @else if (itemTemplate) {
                  <ng-container
                    *ngTemplateOutlet="
                      itemTemplate.templateRef;
                      context: {
                        $implicit: entry.item,
                        index: entry.index,
                        first: entry.index === 0,
                        last: entry.index === items().length - 1,
                      }
                    "
                  />
                } @else {
                  <div class="n-vscroll__default-row">
                    <span class="n-vscroll__idx">#{{ entry.index + 1 }}</span>
                    <span>{{ entry.item }}</span>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-vscroll {
        border-radius: var(--n-radius-lg);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
        overflow: hidden;
      }

      .n-vscroll__hud {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 14px;
        border-bottom: 1px solid var(--n-border-0);
        background: var(--n-surface-3);
        font-family: var(--n-font-mono);
        font-size: 11.5px;
        color: var(--n-text-3);
      }

      .n-vscroll__hud strong {
        color: var(--n-color-primary-bright);
      }

      .n-vscroll__hud-pill {
        padding: 2px 8px;
        border-radius: var(--n-radius-full, 999px);
        background: var(--n-color-success-alpha-10);
        border: 1px solid
          color-mix(in srgb, var(--n-color-success) 30%, transparent);
        color: color-mix(in srgb, var(--n-color-success) 80%, var(--n-text-1));
        font-weight: 600;
      }

      .n-vscroll__viewport {
        position: relative;
        overflow-y: auto;
        overflow-x: hidden;
        contain: strict;
      }

      .n-vscroll__viewport:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: -2px;
      }

      .n-vscroll__spacer {
        position: relative;
        width: 100%;
      }

      .n-vscroll__content {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        will-change: transform;
      }

      .n-vscroll__row {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        border-bottom: 1px solid var(--n-border-0);
      }

      .n-vscroll__default-row {
        width: 100%;
        padding: 0 14px;
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 13px;
        color: var(--n-text-2);
      }

      .n-vscroll__idx {
        font-family: var(--n-font-mono);
        font-size: 11px;
        color: var(--n-text-3);
        min-width: 52px;
      }

      .n-vscroll__skeleton {
        margin: 0 14px;
        height: 14px;
        width: 68%;
        border-radius: 6px;
        background: linear-gradient(
          90deg,
          var(--n-surface-3) 25%,
          var(--n-surface-4) 50%,
          var(--n-surface-3) 75%
        );
        background-size: 200% 100%;
      }
    `,
  ],
})
export class NVirtualScroller<T = any> {
  protected readonly t = injectNeuralMessages();
  // Server and browser must format alike, so never rely on their own locale.
  private readonly numberFormat = new Intl.NumberFormat(inject(LOCALE_ID));
  /** Items to show. */
  readonly items = input<ReadonlyArray<T>>([]);
  /** Fixed row height in pixels. */
  readonly itemSize = input(44);
  /** Viewport height in pixels. */
  readonly scrollHeight = input(320);
  /** Extra buffer rows rendered above/below viewport. */
  readonly overscan = input(5);
  /** Exact row count rendered during SSR before hydration. */
  readonly ssrInitialCount = input(12);
  /** Displays live DOM window & pruned % telemetry HUD. */
  readonly showStats = input(false, { transform: booleanAttribute });
  /** Shows placeholders instead of the items. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.virtualItems);

  /** Emitted with the visible range while scrolling, to load more data. */
  readonly lazyLoad = output<NVirtualLazyLoadEvent>();

  @ContentChild(NVirtualItemTemplate) itemTemplate?: NVirtualItemTemplate;
  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');

  private readonly scrollTop = signal(0);
  private readonly hydrated = signal(false);
  private lastEmittedRange = '';

  constructor() {
    afterNextRender(() => {
      this.hydrated.set(true);
    });
  }

  protected readonly totalHeight = computed(
    () => this.items().length * Math.max(1, this.itemSize()),
  );

  protected readonly range = computed(() => {
    const total = this.items().length;
    if (total === 0) {
      return { start: 0, end: 0 };
    }
    if (!this.hydrated()) {
      return {
        start: 0,
        end: Math.min(total, Math.max(1, this.ssrInitialCount())),
      };
    }
    const size = Math.max(1, this.itemSize());
    const visibleCount = Math.ceil(this.scrollHeight() / size);
    const rawStart = Math.floor(this.scrollTop() / size);
    const start = Math.max(0, rawStart - this.overscan());
    const end = Math.min(total, rawStart + visibleCount + this.overscan());
    return { start, end };
  });

  protected readonly offsetY = computed(
    () => this.range().start * Math.max(1, this.itemSize()),
  );

  protected readonly visibleSlice = computed(() => {
    const list = this.items();
    const { start, end } = this.range();
    const out: Array<{ item: T; index: number }> = [];
    for (let i = start; i < end; i++) {
      out.push({ item: list[i], index: i });
    }
    return out;
  });

  protected readonly itemCount = computed(() =>
    this.numberFormat.format(this.items().length),
  );
  protected readonly prunedPercent = computed(() => {
    const total = this.items().length;
    if (total === 0) return '0.0';
    const pct = Math.max(0, (1 - this.visibleSlice().length / total) * 100);
    return pct.toFixed(1);
  });

  /** Scrolls to the item at an index. */
  scrollToIndex(index: number, behavior: ScrollBehavior = 'smooth'): void {
    const el = this.viewport()?.nativeElement;
    if (!el) return;
    const clamped = Math.max(0, Math.min(this.items().length - 1, index));
    const reduced =
      el.ownerDocument.defaultView?.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches ?? false;
    el.scrollTo({
      top: clamped * this.itemSize(),
      behavior: reduced ? 'auto' : behavior,
    });
  }

  protected onScroll(event: Event): void {
    const el = event.target as HTMLElement;
    this.scrollTop.set(el.scrollTop);
    const { start, end } = this.range();
    // A focused control whose row leaves the DOM would drop focus on the page.
    const focused = el.ownerDocument.activeElement;
    const row = Number(
      el.contains(focused)
        ? focused?.closest('.n-vscroll__row')?.getAttribute('data-index')
        : NaN,
    );
    if (focused !== el && (row < start || row >= end)) {
      el.focus({ preventScroll: true });
    }
    const key = `${start}:${end}`;
    if (key !== this.lastEmittedRange) {
      this.lastEmittedRange = key;
      this.lazyLoad.emit({ first: start, last: end });
    }
  }
}
