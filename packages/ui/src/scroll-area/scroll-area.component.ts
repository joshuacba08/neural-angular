import {
  afterNextRender,
  booleanAttribute,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import type {
  NScrollAreaOrientation,
  NScrollAreaScrollbarSize,
} from './scroll-area.types.js';

/** Scrollable area with a custom scrollbar. */
@Component({
  selector: 'n-scroll-area',
  standalone: true,
  template: `
    <div
      #area
      class="n-scroll-area"
      [class.n-scroll-area--vertical]="orientation() === 'vertical'"
      [class.n-scroll-area--horizontal]="orientation() === 'horizontal'"
      [class.n-scroll-area--both]="orientation() === 'both'"
      [class.n-scroll-area--md]="scrollbarSize() === 'md'"
      [class.n-scroll-area--bordered]="bordered()"
      [class.n-scroll-area--padded]="padded()"
      [style.height]="height() || null"
      [style.max-height]="maxHeight() || null"
      [style.width]="width() || null"
      [attr.tabindex]="scrollable() ? 0 : null"
      [attr.role]="scrollable() ? 'region' : null"
      [attr.aria-label]="scrollable() ? ariaLabel() : null"
    >
      <div #content class="n-scroll-area__content">
        <ng-content />
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-scroll-area {
        --n-scrollbar-size: 6px;
        --n-scrollbar-thumb: color-mix(in srgb, var(--n-color-primary-bright) 34%, var(--n-border-2));
        --n-scrollbar-thumb-hover: color-mix(in srgb, var(--n-color-primary-bright) 64%, var(--n-border-2));
        --n-scrollbar-track: transparent;

        position: relative;
        width: 100%;
        box-sizing: border-box;
        border-radius: var(--n-radius-lg);
        background: var(--n-surface-1);
        color: var(--n-text-2);
        scroll-behavior: smooth;
        outline: none;
      }

      /* These properties turn off the ::-webkit-scrollbar styles below. */
      @supports not selector(::-webkit-scrollbar) {
        .n-scroll-area {
          scrollbar-width: thin;
          scrollbar-color: var(--n-scrollbar-thumb) var(--n-scrollbar-track);
        }

        .n-scroll-area--md {
          scrollbar-width: auto;
        }
      }

      .n-scroll-area:focus-visible {
        box-shadow: var(--n-focus-ring);
      }

      .n-scroll-area--bordered {
        border: 1px solid var(--n-border-1);
      }

      .n-scroll-area--padded {
        padding: var(--n-space-4);
      }

      .n-scroll-area--md {
        --n-scrollbar-size: 10px;
      }

      .n-scroll-area--vertical {
        overflow-y: auto;
        overflow-x: hidden;
      }

      .n-scroll-area--horizontal {
        overflow-x: auto;
        overflow-y: hidden;
      }

      .n-scroll-area--both {
        overflow: auto;
      }

      .n-scroll-area::-webkit-scrollbar {
        width: var(--n-scrollbar-size);
        height: var(--n-scrollbar-size);
      }

      .n-scroll-area::-webkit-scrollbar-track {
        background: var(--n-scrollbar-track);
        border-radius: var(--n-radius-full);
      }

      .n-scroll-area::-webkit-scrollbar-thumb {
        background: var(--n-scrollbar-thumb);
        border-radius: var(--n-radius-full);
        transition: background-color var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-scroll-area::-webkit-scrollbar-thumb:hover {
          background: var(--n-scrollbar-thumb-hover);
        }
      }

      .n-scroll-area__content {
        min-width: 0;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-scroll-area {
          scroll-behavior: auto;
        }
      }
    `,
  ],
})
export class NScrollArea {
  protected readonly t = injectNeuralMessages();
  /** Controls overflow-x and overflow-y axes. */
  readonly orientation = input<NScrollAreaOrientation>('vertical');
  /** CSS height of the area. */
  readonly height = input<string | undefined>(undefined);
  /** CSS maximum height of the area. */
  readonly maxHeight = input<string | undefined>(undefined);
  /** CSS width of the area. */
  readonly width = input<string | undefined>(undefined);
  /** Thickness of the scrollbar. */
  readonly scrollbarSize = input<NScrollAreaScrollbarSize>('thin');
  /** Draws a border around the area. */
  readonly bordered = input(true, { transform: booleanAttribute });
  /** Adds inner spacing. */
  readonly padded = input(true, { transform: booleanAttribute });
  /** Accessible label for role="region". */
  readonly ariaLabel = input(this.t.scrollableContent);

  private readonly area = viewChild.required<ElementRef<HTMLElement>>('area');
  private readonly content =
    viewChild.required<ElementRef<HTMLElement>>('content');
  /** Without overflow, the area leaves the tab order and the landmarks. */
  protected readonly scrollable = signal(true);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const area = this.area().nativeElement;
      const observer = new ResizeObserver(() => {
        // The width of the content does not tell if its children overflow.
        this.scrollable.set(
          this.orientation() !== 'vertical' ||
            area.scrollHeight > area.clientHeight + 1,
        );
      });
      observer.observe(area);
      observer.observe(this.content().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
