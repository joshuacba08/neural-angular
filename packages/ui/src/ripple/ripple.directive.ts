import { isPlatformBrowser } from '@angular/common';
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

/** Adds a ripple effect where the element is pressed. */
@Directive({
  selector: '[nRipple]',
  standalone: true,
  host: {
    class: 'n-ripple-host',
  },
})
export class NRippleDirective implements OnDestroy {
  /** Disables ink wave creation when true. */
  readonly disabled = input(false, { alias: 'nRippleDisabled', transform: booleanAttribute });
  /** Custom radial wave color override. */
  readonly color = input<string | undefined>(undefined, { alias: 'nRippleColor' });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly cleanupSubs = new Subscription();

  @HostListener('pointerdown', ['$event'])
  onPointerDown(event: PointerEvent): void {
    if (!isPlatformBrowser(this.platformId) || this.disabled()) {
      return;
    }

    const host = this.el.nativeElement;
    const rect = host.getBoundingClientRect();
    const diameter = Math.max(rect.width, rect.height) * 2;
    const radius = diameter / 2;
    const left = event.clientX - rect.left - radius;
    const top = event.clientY - rect.top - radius;

    const ink = this.renderer.createElement('span') as HTMLElement;
    this.renderer.addClass(ink, 'n-ripple-ink');
    this.renderer.setStyle(ink, 'width', `${diameter}px`);
    this.renderer.setStyle(ink, 'height', `${diameter}px`);
    this.renderer.setStyle(ink, 'left', `${left}px`);
    this.renderer.setStyle(ink, 'top', `${top}px`);
    if (this.color()) {
      this.renderer.setStyle(ink, 'background', this.color());
    }

    this.renderer.appendChild(host, ink);
    this.cleanupSubs.add(
      timer(560).subscribe(() => {
        this.renderer.removeChild(host, ink);
      }),
    );
  }

  ngOnDestroy(): void {
    this.cleanupSubs.unsubscribe();
  }
}
