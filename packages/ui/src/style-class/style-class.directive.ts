import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  Directive,
  ElementRef,
  HostListener,
  inject,
  input,
  OnDestroy,
  PLATFORM_ID,
  Renderer2,
} from '@angular/core';
import { Subscription, timer } from 'rxjs';

@Directive({
  selector: '[nStyleClass]',
  standalone: true,
})
export class NStyleClassDirective implements OnDestroy {
  readonly selector = input<string>('@next', { alias: 'nStyleClass' });
  readonly toggleClass = input<string | undefined>(undefined);
  readonly enterFromClass = input<string | undefined>(undefined);
  readonly enterActiveClass = input<string | undefined>(undefined);
  readonly enterToClass = input<string | undefined>(undefined);
  readonly leaveFromClass = input<string | undefined>(undefined);
  readonly leaveActiveClass = input<string | undefined>(undefined);
  readonly leaveToClass = input<string | undefined>(undefined);
  readonly hideOnEscape = input(false, { transform: booleanAttribute });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly renderer = inject(Renderer2);
  private readonly platformId = inject(PLATFORM_ID);
  private animSub = new Subscription();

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

    const hidden =
      target.classList.contains('n-hidden') ||
      target.style.display === 'none' ||
      target.hasAttribute('hidden');

    if (hidden) {
      this.enter(target);
    } else {
      this.leave(target);
    }
  }

  @HostListener('keydown.escape')
  onEscape(): void {
    if (!this.hideOnEscape() || !isPlatformBrowser(this.platformId)) {
      return;
    }
    const target = this.resolveTarget();
    if (target) {
      this.leave(target);
    }
  }

  ngOnDestroy(): void {
    this.animSub.unsubscribe();
  }

  private enter(target: HTMLElement): void {
    this.animSub.unsubscribe();
    this.renderer.removeAttribute(target, 'hidden');
    this.renderer.removeClass(target, 'n-hidden');
    this.removeClasses(target, this.leaveActiveClass());
    this.removeClasses(target, this.leaveToClass());
    this.removeClasses(target, this.enterFromClass());
    this.addClasses(target, this.enterActiveClass() ?? 'n-anim-scale-in');
    this.addClasses(target, this.enterToClass());
  }

  private leave(target: HTMLElement): void {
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

export { NStyleClassDirective as NStyleClass };
