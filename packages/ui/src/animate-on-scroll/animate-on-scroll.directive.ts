import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  numberAttribute,
  OnDestroy,
  output,
  PLATFORM_ID,
  Renderer2,
  RendererStyleFlags2,
} from '@angular/core';

interface ObserverEntryLike {
  isIntersecting: boolean;
  intersectionRatio: number;
}

interface ObserverOptionsLike {
  root?: Element | null;
  rootMargin?: string;
  threshold?: number;
}

type ObserverCtorLike = new (
  cb: (entries: ObserverEntryLike[]) => void,
  opts?: ObserverOptionsLike,
) => { observe(el: Element): void; disconnect(): void };

/** Adds enter and leave classes as the element scrolls into and out of view. */
@Directive({
  selector: '[nAnimateOnScroll]',
  standalone: true,
})
export class NAnimateOnScrollDirective implements OnDestroy {
  /** Space-separated CSS animation classes applied when entering the viewport. */
  readonly enterClass = input<string>('n-anim-slide-up');

  /** Optional space-separated CSS animation classes applied when leaving (requires once="false"). */
  readonly leaveClass = input<string | undefined>(undefined);

  /** CSS margin around the root bounding box used to shrink or expand the intersection area. */
  readonly rootMargin = input<string>('0px 0px -36px 0px');

  /** Visibility ratio (0 to 1) required to trigger viewport entry. */
  readonly threshold = input(0.15, { transform: numberAttribute });

  /** Milliseconds to wait before the animation, to reveal a list step by step. */
  readonly delay = input(0, { transform: numberAttribute });

  /** When true, disconnects the observer after the first reveal. Set false for enter & leave cycles. */
  readonly once = input(true, { transform: booleanAttribute });

  /** Optional scroll root container: HTMLElement reference, CSS selector, '@closest-scroll', or null for viewport. */
  readonly scrollRoot = input<HTMLElement | string | null>(null);

  /** Keeps host at opacity 0 before first intersection (bypassed under prefers-reduced-motion: reduce). */
  readonly initialHidden = input(true, { transform: booleanAttribute });

  /** Emits when the element enters the observed viewport. */
  readonly entered = output<void>();

  /** Emits when the element leaves the observed viewport (when once is false). */
  readonly left = output<void>();

  /** Emits the measured IntersectionObserver ratio (0..1) on state transition. */
  readonly intersectionRatio = output<number>();

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly renderer = inject(Renderer2);
  private readonly platformId = inject(PLATFORM_ID);
  private observer: { disconnect(): void } | undefined;
  private isCurrentlyIntersecting = false;

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      const prefersReducedMotion =
        this.doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

      if (prefersReducedMotion) {
        this.renderer.removeStyle(this.el.nativeElement, 'opacity');
        this.applyClasses(this.enterClass(), true);
        this.isCurrentlyIntersecting = true;
        this.entered.emit();
        this.intersectionRatio.emit(1);
        return;
      }

      const ObserverCtor = (globalThis as Record<string, unknown>)['IntersectionObserver'] as
        | ObserverCtorLike
        | undefined;

      if (!ObserverCtor) {
        this.applyClasses(this.enterClass(), true);
        this.isCurrentlyIntersecting = true;
        this.entered.emit();
        return;
      }

      if (this.initialHidden()) {
        this.renderer.setStyle(this.el.nativeElement, 'opacity', '0');
      }

      const rootEl = this.resolveRoot();

      const obs = new ObserverCtor(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && !this.isCurrentlyIntersecting) {
              this.isCurrentlyIntersecting = true;
              this.renderer.removeStyle(this.el.nativeElement, 'opacity');
              this.applyClasses(this.leaveClass(), false);
              if (this.delay() > 0) {
                this.renderer.setStyle(
                  this.el.nativeElement,
                  '--n-anim-delay',
                  `${this.delay()}ms`,
                  RendererStyleFlags2.DashCase,
                );
              }
              this.applyClasses(this.enterClass(), true);
              this.entered.emit();
              this.intersectionRatio.emit(Number(entry.intersectionRatio.toFixed(2)));
              if (this.once()) {
                obs.disconnect();
              }
            } else if (!entry.isIntersecting && !this.once() && this.isCurrentlyIntersecting) {
              this.isCurrentlyIntersecting = false;
              this.applyClasses(this.enterClass(), false);
              if (this.leaveClass()) {
                this.applyClasses(this.leaveClass(), true);
              } else if (this.initialHidden()) {
                this.renderer.setStyle(this.el.nativeElement, 'opacity', '0');
              }
              this.left.emit();
              this.intersectionRatio.emit(Number(entry.intersectionRatio.toFixed(2)));
            }
          }
        },
        {
          root: rootEl,
          rootMargin: this.rootMargin(),
          threshold: this.reachableThreshold(rootEl),
        },
      );

      obs.observe(this.el.nativeElement);
      this.observer = obs;
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  /** An element taller than the view never shows a large part of itself. */
  private reachableThreshold(root: Element | null): number {
    const view = root?.clientHeight ?? this.doc.documentElement.clientHeight;
    const height = this.el.nativeElement.offsetHeight;
    return height > 0
      ? Math.min(this.threshold(), (view / height) * 0.5)
      : this.threshold();
  }

  private resolveRoot(): Element | null {
    const raw = this.scrollRoot();
    if (!raw) {
      return null;
    }
    if (typeof raw !== 'string') {
      return raw;
    }
    if (raw === '@closest-scroll') {
      const view = this.doc.defaultView;
      let parent = this.el.nativeElement.parentElement;
      while (parent && view) {
        const overflowY = view.getComputedStyle(parent).overflowY;
        if (overflowY === 'auto' || overflowY === 'scroll') {
          return parent;
        }
        parent = parent.parentElement;
      }
      return null;
    }
    return this.doc.querySelector(raw);
  }

  private applyClasses(classList: string | undefined, add: boolean): void {
    if (!classList) {
      return;
    }
    for (const cls of classList.split(/\s+/).filter(Boolean)) {
      if (add) {
        this.renderer.addClass(this.el.nativeElement, cls);
      } else {
        this.renderer.removeClass(this.el.nativeElement, cls);
      }
    }
  }
}
