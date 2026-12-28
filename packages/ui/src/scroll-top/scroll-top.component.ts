import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  ElementRef,
  inject,
  input,
  numberAttribute,
  OnDestroy,
  PLATFORM_ID,
  signal,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NIconName } from '../icon/icon.types.js';

export type NScrollTopTarget = 'window' | 'parent';

/** Button that appears after scrolling down and returns to the top. */
@Component({
  selector: 'n-scroll-top',
  standalone: true,
  imports: [NIcon],
  template: `
    @if (visible() || alwaysVisible()) {
      <button
        type="button"
        class="n-scroll-top"
        [class.n-scroll-top--parent]="target() === 'parent'"
        [attr.aria-label]="ariaLabel()"
        (click)="scrollToTop()"
      >
        @if (showProgress()) {
          <span
            class="n-scroll-top__ring"
            aria-hidden="true"
            [style.--n-scroll-progress]="progress() + '%'"
          ></span>
        }
        <n-icon [name]="icon()" size="sm" />
      </button>
    }
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .n-scroll-top {
        position: fixed;
        inset-inline-end: calc(24px + max(var(--n-safe-left), var(--n-safe-right)));
        bottom: calc(24px + var(--n-safe-bottom));
        z-index: var(--n-z-overlay, 300);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-full);
        background: var(--n-gradient-primary-secondary);
        color: #fff;
        box-shadow: var(--n-elevation-4), var(--n-glow-primary-xs);
        cursor: pointer;
        animation: n-pop-in 180ms var(--n-ease-decelerate) both;
        transition:
          transform var(--n-transition-fast),
          filter var(--n-transition-fast);
      }

      .n-scroll-top--parent {
        position: sticky;
        float: inline-end;
        margin: 0 0 12px;
        margin-inline-end: 12px;
        inset-inline-end: 12px;
        bottom: 12px;
      }

      .n-scroll-top__ring {
        position: absolute;
        inset: -5px;
        border-radius: inherit;
        background: conic-gradient(
          var(--n-color-primary-bright) var(--n-scroll-progress, 0%),
          rgb(var(--n-ink) / 0.12) 0
        );
        mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2.5px));
        pointer-events: none;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-scroll-top {
          animation: none;
          transition: none;
        }
      }

      @media (hover: hover) {
        .n-scroll-top:hover {
          filter: brightness(1.1);
          transform: translateY(-2px);
        }
      }

      .n-scroll-top:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 3px;
      }
    `,
  ],
})
export class NScrollTop implements OnDestroy {
  protected readonly t = injectNeuralMessages();
  /** Vertical scroll offset in pixels before the button appears. */
  readonly threshold = input(240, { transform: numberAttribute });
  /** Scroll container observed by the button. */
  readonly target = input<NScrollTopTarget>('window');
  /** Lucide icon displayed inside the floating button. */
  readonly icon = input<NIconName>('arrow-up');
  /** Native scrollTo behavior. Reduced motion turns `smooth` off. */
  readonly behavior = input<ScrollBehavior>('smooth');
  /** Keeps the button rendered regardless of scroll offset. */
  readonly alwaysVisible = input(false, { transform: booleanAttribute });
  /** Draws around the button how much of the content has been scrolled. */
  readonly showProgress = input(false, { transform: booleanAttribute });
  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.scrollToTop);

  readonly visible = signal(false);
  protected readonly progress = signal(0);

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private unlisten: (() => void) | undefined;

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      if (this.target() === 'parent') {
        const parent = this.el.nativeElement.parentElement;
        if (!parent) return;
        const onScroll = () => this.update(parent);
        parent.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        this.unlisten = () => parent.removeEventListener('scroll', onScroll);
        return;
      }

      const view = this.doc.defaultView;
      if (!view) return;
      const onScroll = () => this.update(this.doc.documentElement, view.scrollY);
      view.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
      this.unlisten = () => view.removeEventListener('scroll', onScroll);
    });
  }

  scrollToTop(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const view = this.doc.defaultView;
    const reduced =
      view?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false;
    const behavior =
      reduced && this.behavior() === 'smooth' ? 'auto' : this.behavior();
    const scroller =
      this.target() === 'parent' ? this.el.nativeElement.parentElement : view;
    scroller?.scrollTo({ top: 0, behavior });
  }

  private update(content: HTMLElement, scrolled = content.scrollTop): void {
    this.visible.set(scrolled > this.threshold());
    const distance = content.scrollHeight - content.clientHeight;
    this.progress.set(
      distance > 0
        ? Math.min(100, Math.max(0, Math.round((scrolled / distance) * 100)))
        : 0,
    );
  }

  ngOnDestroy(): void {
    this.unlisten?.();
  }
}
