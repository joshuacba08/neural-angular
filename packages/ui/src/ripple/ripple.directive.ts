import {
  booleanAttribute,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  NgZone,
  Renderer2,
} from '@angular/core';

/** Shortest time that the wave stays, so that a quick press also shows it. */
const MIN_VISIBLE_MS = 250;
/** Longer than the fade of `.n-ripple-ink--out` in neural-motion.css. */
const FADE_MS = 350;

/** Adds a ripple effect where the element is pressed. */
@Directive({
  selector: '[nRipple]',
  standalone: true,
  host: {
    class: 'n-ripple-host',
  },
})
export class NRippleDirective {
  /** Turns the wave off. */
  readonly disabled = input(false, { alias: 'nRippleDisabled', transform: booleanAttribute });
  /** Color of the wave. By default, the text color of the element. */
  readonly color = input<string | undefined>(undefined, { alias: 'nRippleColor' });

  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly cleanups = new Set<() => void>();

  constructor() {
    // The wave changes no state, so it does not need change detection.
    const stop = inject(NgZone).runOutsideAngular(() =>
      this.renderer.listen(this.host, 'pointerdown', (event: PointerEvent) => {
        if (!this.disabled() && event.button === 0) {
          this.showWave(event);
        }
      }),
    );
    inject(DestroyRef).onDestroy(() => {
      stop();
      this.cleanups.forEach((cleanup) => cleanup());
    });
  }

  private showWave(event: PointerEvent): void {
    const { left, top, width, height } = this.host.getBoundingClientRect();
    const x = event.clientX - left;
    const y = event.clientY - top;
    // Reaches the corner that is farthest from the pointer.
    const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));

    const ink = this.renderer.createElement('span') as HTMLElement;
    this.renderer.addClass(ink, 'n-ripple-ink');
    this.renderer.setStyle(ink, 'width', `${radius * 2}px`);
    this.renderer.setStyle(ink, 'height', `${radius * 2}px`);
    this.renderer.setStyle(ink, 'left', `${x - radius - this.host.clientLeft}px`);
    this.renderer.setStyle(ink, 'top', `${y - radius - this.host.clientTop}px`);
    const color = this.color();
    if (color) {
      this.renderer.setStyle(ink, 'background', color);
    }
    this.renderer.appendChild(this.host, ink);

    const start = event.timeStamp;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stopListening = () => releases.forEach((stop) => stop());
    const cleanup = () => {
      stopListening();
      clearTimeout(timer);
      this.renderer.removeChild(this.host, ink);
      this.cleanups.delete(cleanup);
    };
    // The wave stays while the element is pressed.
    const release = (end: Event) => {
      stopListening();
      timer = setTimeout(
        () => {
          this.renderer.addClass(ink, 'n-ripple-ink--out');
          timer = setTimeout(cleanup, FADE_MS);
        },
        Math.max(0, MIN_VISIBLE_MS - (end.timeStamp - start)),
      );
    };
    const releases = ['pointerup', 'pointercancel'].map((name) =>
      this.renderer.listen('document', name, release, { capture: true }),
    );
    this.cleanups.add(cleanup);
  }
}
