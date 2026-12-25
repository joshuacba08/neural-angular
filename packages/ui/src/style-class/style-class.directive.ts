import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Directive,
  ElementRef,
  HostListener,
  inject,
  input,
  OnDestroy,
  PLATFORM_ID,
  Renderer2,
  signal,
} from '@angular/core';
import { Subscription, timer } from 'rxjs';

/**
 * Toggles classes or an animation on another element when the host is clicked.
 */
@Directive({
  selector: '[nStyleClass]',
  standalone: true,
  host: { '[attr.aria-expanded]': 'expanded()' },
})
export class NStyleClassDirective implements OnDestroy {
  /**
   * Element to change: `@self`, `@next`, `@prev`, `@parent`, `@grandparent` or
   * a CSS selector.
   */
  readonly selector = input<string>('@next', { alias: 'nStyleClass' });
  /**
   * Toggles space-separated utility classes on click without enter/leave
   * hiding.
   */
  readonly toggleClass = input<string | undefined>(undefined);
  /** Classes at the start of the enter animation. */
  readonly enterFromClass = input<string | undefined>(undefined);
  /** Classes during the enter animation. Defaults to a scale-in animation. */
  readonly enterActiveClass = input<string | undefined>(undefined);
  /** Classes at the end of the enter animation. */
  readonly enterToClass = input<string | undefined>(undefined);
  /** Classes at the start of the leave animation. */
  readonly leaveFromClass = input<string | undefined>(undefined);
  /** Classes during the leave animation. Defaults to a scale-out animation. */
  readonly leaveActiveClass = input<string | undefined>(undefined);
  /** Classes once the element is hidden. Defaults to `n-hidden`. */
  readonly leaveToClass = input<string | undefined>(undefined);
  /** Hides the element when Escape is pressed on the trigger or inside it. */
  readonly hideOnEscape = input(false, { transform: booleanAttribute });
  /** Hides the element when the user presses outside it and the trigger. */
  readonly hideOnOutsideClick = input(false, { transform: booleanAttribute });

  /** Whether the element shows. Unknown while it only toggles classes. */
  protected readonly expanded = signal<boolean | null>(null);

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly renderer = inject(Renderer2);
  private readonly platformId = inject(PLATFORM_ID);
  private animSub = new Subscription();

  constructor() {
    afterNextRender(() => {
      const target = this.resolveTarget();
      if (target && !this.toggleClass() && this.selector() !== '@self') {
        this.expanded.set(!this.isHidden(target));
      }
    });
  }

  @HostListener('click')
  onClick(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const target = this.resolveTarget();
    if (!target) {
      return;
    }

    if (this.toggleClass()) {
      this.toggleClasses(target, this.toggleClass()!);
      return;
    }

    if (this.isHidden(target)) {
      this.enter(target);
    } else {
      this.leave(target);
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event?: Event): void {
    const target = this.hideOnEscape() ? this.shownTarget() : null;
    if (!target) {
      return;
    }
    const host = this.el.nativeElement;
    const origin = (event?.target ?? host) as Node;
    if (host.contains(origin)) {
      this.leave(target);
    } else if (target.contains(origin)) {
      this.leave(target);
      host.focus();
    }
  }

  @HostListener('document:pointerdown', ['$event'])
  protected onPointerDown(event: Event): void {
    const target = this.hideOnOutsideClick() ? this.shownTarget() : null;
    const origin = event.target as Node;
    if (
      target &&
      !target.contains(origin) &&
      !this.el.nativeElement.contains(origin)
    ) {
      this.leave(target);
    }
  }

  ngOnDestroy(): void {
    this.animSub.unsubscribe();
  }

  private isHidden(target: HTMLElement): boolean {
    return (
      target.classList.contains('n-hidden') ||
      target.style.display === 'none' ||
      target.hasAttribute('hidden')
    );
  }

  private shownTarget(): HTMLElement | null {
    if (!isPlatformBrowser(this.platformId) || this.toggleClass()) {
      return null;
    }
    const target = this.resolveTarget();
    return target && !this.isHidden(target) ? target : null;
  }

  private setExpanded(expanded: boolean): void {
    if (this.expanded() !== null) {
      this.expanded.set(expanded);
    }
  }

  private enter(target: HTMLElement): void {
    this.setExpanded(true);
    this.animSub.unsubscribe();
    this.renderer.removeStyle(target, 'display');
    this.renderer.removeAttribute(target, 'hidden');
    this.renderer.removeClass(target, 'n-hidden');
    this.removeClasses(target, this.leaveActiveClass());
    this.removeClasses(target, this.leaveToClass());
    this.removeClasses(target, this.enterFromClass());
    this.addClasses(target, this.enterActiveClass() ?? 'n-anim-scale-in');
    this.addClasses(target, this.enterToClass());
  }

  private leave(target: HTMLElement): void {
    this.setExpanded(false);
    this.animSub.unsubscribe();
    this.removeClasses(target, this.enterActiveClass() ?? 'n-anim-scale-in');
    this.removeClasses(target, this.enterToClass());
    this.addClasses(target, this.leaveFromClass());
    const leaveAnim = this.leaveActiveClass() ?? 'n-anim-scale-out';
    this.addClasses(target, leaveAnim);

    this.animSub = timer(170).subscribe(() => {
      this.removeClasses(target, leaveAnim);
      this.addClasses(target, this.leaveToClass() ?? 'n-hidden');
    });
  }

  private resolveTarget(): HTMLElement | null {
    const sel = this.selector();
    const host = this.el.nativeElement;
    if (sel === '@self') return host;
    if (sel === '@next') return host.nextElementSibling as HTMLElement | null;
    if (sel === '@prev') return host.previousElementSibling as HTMLElement | null;
    if (sel === '@parent') return host.parentElement;
    if (sel === '@grandparent') return host.parentElement?.parentElement ?? null;
    return this.doc.querySelector<HTMLElement>(sel);
  }

  private addClasses(target: HTMLElement, classes: string | undefined): void {
    if (!classes) return;
    for (const c of classes.split(/\s+/).filter(Boolean)) {
      this.renderer.addClass(target, c);
    }
  }

  private removeClasses(target: HTMLElement, classes: string | undefined): void {
    if (!classes) return;
    for (const c of classes.split(/\s+/).filter(Boolean)) {
      this.renderer.removeClass(target, c);
    }
  }

  private toggleClasses(target: HTMLElement, classes: string): void {
    for (const c of classes.split(/\s+/).filter(Boolean)) {
      if (target.classList.contains(c)) {
        this.renderer.removeClass(target, c);
      } else {
        this.renderer.addClass(target, c);
      }
    }
  }
}
