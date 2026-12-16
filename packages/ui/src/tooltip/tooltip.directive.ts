import { isPlatformBrowser } from '@angular/common';
import {
  Directive,
  ElementRef,
  HostListener,
  Injector,
  OnDestroy,
  PLATFORM_ID,
  ViewContainerRef,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import {
  addAriaReferencedId,
  removeAriaReferencedId,
} from '@angular/cdk/a11y';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { Subscription, timer } from 'rxjs';

import { interactiveTarget } from '../overlay/interactive-target.js';
import { connectedPositions } from '../overlay/overlay-utils.js';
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
  readonly disabled = input(false, { alias: 'nTooltipDisabled' });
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
  private described: HTMLElement | undefined;
  private showSubscription = new Subscription();
  private hideSubscription = new Subscription();
  private keySubscription = new Subscription();

  @HostListener('mouseenter')
  handleMouseEnter(): void {
    if (this.event() === 'hover' || this.event() === 'both') {
      this.show();
    }
  }

  @HostListener('focusin')
  handleFocusIn(): void {
    if (this.event() === 'focus' || this.event() === 'both') {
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
    this.showSubscription = timer(this.showDelay()).subscribe(() => this.attach());
  }

  hide(): void {
    this.clearTimer('show');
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

    this.overlayRef = this.overlay.create({
      hasBackdrop: false,
      panelClass: 'n-tooltip-overlay-panel',
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(this.elementRef)
        .withPositions(connectedPositions(this.position()))
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
    });
    const portalInjector = Injector.create({
      parent: this.injector,
      providers: [
        {
          provide: N_TOOLTIP_DATA,
          useValue: {
            id: this.tooltipId,
            text: this.tooltip(),
            position: this.position(),
          },
        },
      ],
    });

    this.overlayRef.attach(
      new ComponentPortal(NTooltipComponent, this.viewContainerRef, portalInjector),
    );
    this.described = interactiveTarget(this.elementRef.nativeElement);
    addAriaReferencedId(this.described, 'aria-describedby', this.tooltipId);
    this.keySubscription.unsubscribe();
    this.keySubscription = this.overlayRef.keydownEvents().subscribe((keyEvent) => {
      if (keyEvent.key === 'Escape') {
        this.detach();
      }
    });
  }

  private detach(): void {
    this.keySubscription.unsubscribe();
    this.keySubscription = new Subscription();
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
