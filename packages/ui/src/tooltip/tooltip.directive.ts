import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  type ComponentRef,
  Directive,
  effect,
  ElementRef,
  HostListener,
  Injector,
  OnDestroy,
  PLATFORM_ID,
  ViewContainerRef,
  inject,
  input,
  numberAttribute,
  untracked,
} from '@angular/core';
import {
  addAriaReferencedId,
  removeAriaReferencedId,
} from '@angular/cdk/a11y';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { fromEvent, Subscription, timer } from 'rxjs';

import { interactiveTarget } from '../overlay/interactive-target.js';
import { connectedPositions, connectedSide } from '../overlay/overlay-utils.js';
import { directionOf, physicalPosition, type PhysicalPosition } from '../overlay/direction.js';
import { NTooltipComponent } from './tooltip.component.js';
import { N_TOOLTIP_DATA } from './tooltip.tokens.js';
import type { NTooltipEvent, NTooltipPosition } from './tooltip.types.js';

let nextTooltipId = 0;

/** Shows a short description of the element on hover or focus. */
@Directive({
  selector: '[nTooltip]',
  standalone: true,
})
export class NTooltipDirective implements OnDestroy {
  /** Text content displayed inside the tooltip bubble. */
  readonly tooltip = input('', { alias: 'nTooltip' });
  /** Preferred placement and arrow direction. */
  readonly position = input<NTooltipPosition>('top', { alias: 'nTooltipPosition' });
  /** Interaction trigger mode (use focus for form inputs). */
  readonly event = input<NTooltipEvent>('both', { alias: 'nTooltipEvent' });
  /** Suppresses tooltip display when true. */
  readonly disabled = input(false, {
    alias: 'nTooltipDisabled',
    transform: booleanAttribute,
  });
  /** Milliseconds before the tooltip appears. */
  readonly showDelay = input(120, {
    alias: 'nTooltipShowDelay',
    transform: numberAttribute,
  });
  /** Milliseconds before the tooltip disappears. */
  readonly hideDelay = input(80, {
    alias: 'nTooltipHideDelay',
    transform: numberAttribute,
  });

  private readonly overlay = inject(Overlay);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly tooltipId = `n-tooltip-${++nextTooltipId}`;
  private overlayRef: OverlayRef | undefined;
  private bubble: ComponentRef<NTooltipComponent> | undefined;
  private described: HTMLElement | undefined;
  private showSubscription = new Subscription();
  private hideSubscription = new Subscription();
  private openSubscriptions = new Subscription();

  constructor() {
    effect(() => {
      const text = this.disabled() ? '' : this.tooltip();
      untracked(() => this.update(text));
    });
  }

  @HostListener('mouseenter')
  handleMouseEnter(): void {
    if (this.event() === 'hover' || this.event() === 'both') {
      this.show();
    }
  }

  @HostListener('focusin', ['$event'])
  handleFocusIn(event: FocusEvent): void {
    // A click also focuses a button, but the pointer already shows the tooltip.
    if (
      this.event() === 'focus' ||
      (this.event() === 'both' && (event.target as Element).matches(':focus-visible'))
    ) {
      this.show();
    }
  }

  @HostListener('mouseleave')
  handleMouseLeave(): void {
    if (this.event() === 'hover' || this.event() === 'both') {
      this.hide();
    }
  }

  @HostListener('focusout')
  handleFocusOut(): void {
    if (this.event() === 'focus' || this.event() === 'both') {
      this.hide();
    }
  }

  show(): void {
    if (!isPlatformBrowser(this.platformId) || this.disabled() || !this.tooltip()) {
      return;
    }

    this.clearTimer('hide');
    this.clearTimer('show');
    this.showSubscription = timer(this.showDelay()).subscribe(() => this.attach());
  }

  hide(): void {
    this.clearTimer('show');
    this.clearTimer('hide');
    this.hideSubscription = timer(this.hideDelay()).subscribe(() => this.detach());
  }

  ngOnDestroy(): void {
    this.clearTimer('show');
    this.clearTimer('hide');
    this.detach();
  }

  private attach(): void {
    if (!isPlatformBrowser(this.platformId) || this.overlayRef?.hasAttached()) {
      return;
    }

    const direction = directionOf(this.elementRef.nativeElement);
    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(this.elementRef)
      .withPositions(connectedPositions(this.position(), direction))
      .withPush(true);
    const overlayRef = this.overlay.create({
      direction,
      hasBackdrop: false,
      panelClass: 'n-tooltip-overlay-panel',
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
    });
    this.overlayRef = overlayRef;
    this.openSubscriptions = positionStrategy.positionChanges.subscribe(
      ({ connectionPair }) => this.pointAtTrigger(connectedSide(connectionPair, direction)),
    );
    const portalInjector = Injector.create({
      parent: this.injector,
      providers: [
        {
          provide: N_TOOLTIP_DATA,
          useValue: {
            id: this.tooltipId,
            text: this.tooltip(),
            position: physicalPosition(this.position(), direction),
          },
        },
      ],
    });

    this.bubble = overlayRef.attach(
      new ComponentPortal(NTooltipComponent, this.viewContainerRef, portalInjector),
    );
    this.described = interactiveTarget(this.elementRef.nativeElement);
    addAriaReferencedId(this.described, 'aria-describedby', this.tooltipId);
    this.openSubscriptions.add(
      overlayRef.keydownEvents().subscribe((keyEvent) => {
        if (keyEvent.key === 'Escape') {
          this.detach();
        }
      }),
    );

    if (this.event() !== 'focus') {
      // The pointer can go over the bubble, for example to read it with zoom.
      this.openSubscriptions.add(
        fromEvent(overlayRef.overlayElement, 'mouseenter').subscribe(() =>
          this.clearTimer('hide'),
        ),
      );
      this.openSubscriptions.add(
        fromEvent(overlayRef.overlayElement, 'mouseleave').subscribe(() =>
          this.hide(),
        ),
      );
    }
  }

  /** Shows a new text in the open tooltip, or removes it without text. */
  private update(text: string): void {
    if (!text) {
      this.clearTimer('show');
      this.detach();
    } else if (this.bubble) {
      this.bubble.instance.text.set(text);
      afterNextRender(() => this.overlayRef?.updatePosition(), {
        injector: this.injector,
      });
    }
  }

  /** Puts the arrow in front of the trigger, also when the bubble moved. */
  private pointAtTrigger(side: PhysicalPosition<NTooltipPosition>): void {
    const panel = this.overlayRef?.overlayElement.getBoundingClientRect();
    if (!panel || !this.bubble) return;

    const host = this.elementRef.nativeElement.getBoundingClientRect();
    const vertical = side === 'top' || side === 'bottom';
    const size = vertical ? panel.width : panel.height;
    const center = vertical
      ? host.left + host.width / 2 - panel.left
      : host.top + host.height / 2 - panel.top;
    const arrow = Math.min(Math.max(center, 10), size - 10);
    this.bubble.instance.position.set(side);
    this.bubble.instance.arrow.set(size > 20 ? `${arrow}px` : null);
  }

  private detach(): void {
    this.openSubscriptions.unsubscribe();
    this.bubble = undefined;
    if (this.described) {
      removeAriaReferencedId(
        this.described,
        'aria-describedby',
        this.tooltipId,
      );
      this.described = undefined;
    }
    this.overlayRef?.dispose();
    this.overlayRef = undefined;
  }

  private clearTimer(type: 'show' | 'hide'): void {
    if (type === 'show') {
      this.showSubscription.unsubscribe();
      this.showSubscription = new Subscription();
    } else {
      this.hideSubscription.unsubscribe();
      this.hideSubscription = new Subscription();
    }
  }
}
