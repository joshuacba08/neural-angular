import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ElementRef,
  inject,
  Injector,
  type OutputEmitterRef,
  signal,
  type TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import type { Direction } from '@angular/cdk/bidi';
import {
  Overlay,
  type OverlayRef,
  type PositionStrategy,
  type ScrollStrategy,
} from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { fromEvent, Subscription } from 'rxjs';

import { interactiveTarget } from '../overlay/interactive-target.js';
import {
  connectedPositions,
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_FAST_MS,
  normalizePanelClass,
} from '../overlay/overlay-utils.js';
import type { NOverlayPosition } from '../overlay/overlay.types.js';
import { directionOf } from '../overlay/direction.js';
import { focusMenuItem, restoreMenuFocus } from './menu-keyboard.js';

/** What `show()` and `toggle()` of a menu accept to find the trigger. */
export type NMenuTarget =
  | Event
  | EventTarget
  | ElementRef<HTMLElement>
  | HTMLElement;

interface MenuPopupOptions {
  opened: OutputEmitterRef<void>;
  closed: OutputEmitterRef<void>;
  panelClass: () => string | string[] | undefined;
  /** Runs each time the popup closes, before its exit animation. */
  reset?: () => void;
}

interface MenuPopupPlace {
  positionStrategy: PositionStrategy;
  scrollStrategy: ScrollStrategy;
  /** Element that opens the menu, which announces whether it is open. */
  trigger?: HTMLElement;
}

/**
 * Overlay of a popup menu: opens it, moves the focus in and out, and closes it.
 * Create it in an injection context, and call `destroy()` with the component.
 */
export class MenuPopup {
  readonly visible = signal(false);

  readonly overlay = inject(Overlay);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private overlayRef: OverlayRef | undefined;
  private exitingOverlayRef: OverlayRef | undefined;
  private overlaySubs = new Subscription();
  private exitSub = new Subscription();
  private focusOrigin: HTMLElement | null = null;
  private announced: HTMLElement | undefined;

  constructor(private readonly options: MenuPopupOptions) {}

  /** Opens the popup next to the element that triggered the event. */
  openNextTo(
    target: NMenuTarget,
    position: NOverlayPosition,
    template: TemplateRef<unknown> | undefined,
  ): void {
    const trigger = resolveTarget(target);
    if (trigger) {
      this.open(template, {
        trigger,
        positionStrategy: this.overlay
          .position()
          .flexibleConnectedTo(trigger)
          .withPositions(connectedPositions(position, this.direction()))
          .withPush(true),
        scrollStrategy: this.overlay.scrollStrategies.reposition(),
      });
    }
  }

  /** The popup reads like the menu that owns it. */
  private direction(): Direction {
    return directionOf(this.viewContainerRef.element.nativeElement);
  }

  open(
    template: TemplateRef<unknown> | undefined,
    { trigger, positionStrategy, scrollStrategy }: MenuPopupPlace,
  ): void {
    if (!template) return;
    this.destroy();

    const overlayRef = this.overlay.create({
      direction: this.direction(),
      hasBackdrop: true,
      backdropClass: 'n-overlay-transparent-backdrop',
      panelClass: normalizePanelClass(
        'n-popover-overlay-panel',
        this.options.panelClass(),
      ),
      positionStrategy,
      scrollStrategy,
      disposeOnNavigation: true,
    });
    this.overlayRef = overlayRef;
    const control = trigger && interactiveTarget(trigger);
    const focused = this.document.activeElement as HTMLElement | null;
    // Safari does not focus a button on click.
    this.focusOrigin =
      focused && focused !== this.document.body ? focused : (control ?? null);
    overlayRef.attach(new TemplatePortal(template, this.viewContainerRef));
    this.visible.set(true);
    this.announce(control);
    afterNextRender(() => focusMenuItem(overlayRef.overlayElement), {
      injector: this.injector,
    });
    this.options.opened.emit();

    // Scrolling and the browser history can also remove the overlay.
    this.overlaySubs.add(
      overlayRef.detachments().subscribe(() => this.close()),
    );
    this.overlaySubs.add(
      overlayRef.backdropClick().subscribe(() => this.close()),
    );
    if (overlayRef.backdropElement) {
      this.overlaySubs.add(
        fromEvent(overlayRef.backdropElement, 'contextmenu').subscribe(
          (event) => {
            event.preventDefault();
            this.close();
          },
        ),
      );
    }
    this.overlaySubs.add(
      overlayRef.keydownEvents().subscribe(({ key }) => {
        if (key === 'Escape' || key === 'Tab') this.close();
      }),
    );
  }

  close(emitEvent = true, animate = true): void {
    const wasVisible = this.visible();
    const activeRef = this.overlayRef;
    this.overlayRef = undefined;
    this.overlaySubs.unsubscribe();
    this.overlaySubs = new Subscription();
    this.announced?.setAttribute('aria-expanded', 'false');
    this.announced = undefined;
    this.options.reset?.();
    this.visible.set(false);

    if (activeRef) {
      if (activeRef.hasAttached()) {
        restoreMenuFocus(activeRef.overlayElement, this.focusOrigin);
      }
      this.focusOrigin = null;
      if (animate) {
        this.flushExiting();
        this.exitingOverlayRef = activeRef;
        this.exitSub = disposeOverlayWithAnimation(
          activeRef,
          N_OVERLAY_EXIT_FAST_MS,
          () => {
            if (this.exitingOverlayRef === activeRef) {
              this.exitingOverlayRef = undefined;
            }
          },
        );
      } else {
        activeRef.dispose();
      }
    }

    if (wasVisible && emitEvent) {
      this.options.closed.emit();
    }
  }

  /** Removes the popup at once, without events. */
  destroy(): void {
    this.flushExiting();
    this.close(false, false);
  }

  /** Tells screen readers that the trigger opens a menu, and that it is open. */
  private announce(control: HTMLElement | undefined): void {
    if (control?.matches('button, a[href], [role="button"]')) {
      control.setAttribute('aria-haspopup', 'menu');
      control.setAttribute('aria-expanded', 'true');
      this.announced = control;
    }
  }

  private flushExiting(): void {
    this.exitSub.unsubscribe();
    this.exitSub = new Subscription();
    this.exitingOverlayRef?.dispose();
    this.exitingOverlayRef = undefined;
  }
}

function resolveTarget(
  target: NMenuTarget | null | undefined,
): HTMLElement | null {
  if (!target) return null;
  if (target instanceof ElementRef) return target.nativeElement;
  if ('nodeType' in target) return target as HTMLElement;
  const { currentTarget, target: origin } = target as Event;
  return (currentTarget ?? origin) as HTMLElement | null;
}
