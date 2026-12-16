import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Directive,
  ElementRef,
  HostListener,
  Injector,
  OnDestroy,
  PLATFORM_ID,
  ViewContainerRef,
  inject,
  input,
} from '@angular/core';
import {
  addAriaReferencedId,
  type FocusTrap,
  FocusTrapFactory,
  removeAriaReferencedId,
} from '@angular/cdk/a11y';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { Subscription } from 'rxjs';

import { interactiveTarget } from '../overlay/interactive-target.js';
import {
  connectedPositions,
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_FAST_MS,
} from '../overlay/overlay-utils.js';
import { NPopoverComponent } from './popover.component.js';
import { N_POPOVER_DATA } from './popover.tokens.js';
import type {
  NPopoverContent,
  NPopoverData,
  NPopoverPosition,
  NPopoverTrigger,
} from './popover.types.js';

let nextPopoverId = 0;

/** Opens a popover from the element on click, hover or focus. */
@Directive({
  selector: '[nPopover]',
  standalone: true,
})
export class NPopoverDirective implements OnDestroy {
  /** Text or template to show. */
  readonly content = input<NPopoverContent>('', { alias: 'nPopover' });
  /** Preferred side of the element. */
  readonly position = input<NPopoverPosition>('bottom', { alias: 'nPopoverPosition' });
  /** Prevents the popover from opening. */
  readonly disabled = input(false, { alias: 'nPopoverDisabled' });
  /** Interaction that opens the popover. */
  readonly trigger = input<NPopoverTrigger>('click', { alias: 'nPopoverTrigger' });

  private readonly overlay = inject(Overlay);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly focusTrapFactory = inject(FocusTrapFactory);
  private readonly popoverId = `n-popover-${++nextPopoverId}`;
  private focusTrap: FocusTrap | undefined;
  private announced: HTMLElement | undefined;
  private overlayRef: OverlayRef | undefined;
  private exitingOverlayRef: OverlayRef | undefined;
  private subscriptions = new Subscription();
  private exitSub = new Subscription();

  constructor() {
    afterNextRender(() => {
      if (this.trigger() === 'click') {
        const target = interactiveTarget(this.elementRef.nativeElement);
        target.setAttribute('aria-haspopup', 'dialog');
        target.setAttribute('aria-expanded', 'false');
      }
    });
  }

  @HostListener('click')
  handleClick(): void {
    if (this.trigger() === 'click') {
      this.toggle();
    }
  }

  @HostListener('mouseenter')
  handleMouseEnter(): void {
    if (this.trigger() === 'hover') {
      this.open();
    }
  }

  @HostListener('mouseleave')
  handleMouseLeave(): void {
    if (this.trigger() === 'hover') {
      this.close();
    }
  }

  @HostListener('focusin')
  handleFocusIn(): void {
    if (this.trigger() === 'focus') {
      this.open();
    }
  }

  @HostListener('focusout')
  handleFocusOut(): void {
    if (this.trigger() === 'focus') {
      this.close();
    }
  }

  ngOnDestroy(): void {
    this.flushExitingOverlay();
    this.close(false);
  }

  open(): void {
    if (
      !isPlatformBrowser(this.platformId) ||
      this.disabled() ||
      !this.content() ||
      this.overlayRef?.hasAttached()
    ) {
      return;
    }

    this.flushExitingOverlay();

    this.subscriptions.unsubscribe();
    this.subscriptions = new Subscription();
    this.overlayRef = this.overlay.create({
      hasBackdrop: this.trigger() === 'click',
      backdropClass: 'n-overlay-transparent-backdrop',
      panelClass: 'n-popover-overlay-panel',
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(this.elementRef)
        .withPositions(connectedPositions(this.position()))
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
    });
    const takesFocus = this.trigger() === 'click';
    const data: NPopoverData = {
      content: this.content(),
      id: this.popoverId,
      role: takesFocus ? 'dialog' : 'tooltip',
    };
    const portalInjector = Injector.create({
      parent: this.injector,
      providers: [{ provide: N_POPOVER_DATA, useValue: data }],
    });

    this.overlayRef.attach(
      new ComponentPortal(NPopoverComponent, this.viewContainerRef, portalInjector),
    );
    const target = interactiveTarget(this.elementRef.nativeElement);
    this.announced = target;
    if (takesFocus) {
      target.setAttribute('aria-expanded', 'true');
      this.moveFocusInside(this.overlayRef.overlayElement);
    } else {
      addAriaReferencedId(target, 'aria-describedby', this.popoverId);
    }
    this.subscriptions.add(this.overlayRef.backdropClick().subscribe(() => this.close()));
    this.subscriptions.add(
      this.overlayRef.keydownEvents().subscribe((event) => {
        if (event.key === 'Escape') {
          this.close();
        }
      }),
    );
  }

  close(animate = true): void {
    const activeRef = this.overlayRef;
    this.overlayRef = undefined;
    this.subscriptions.unsubscribe();
    this.releaseTarget(activeRef);

    if (activeRef) {
      if (animate) {
        this.flushExitingOverlay();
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
  }

  /** Focuses the first control of the panel, or the panel when it has none. */
  private moveFocusInside(panel: HTMLElement): void {
    const trap = this.focusTrapFactory.create(panel);
    this.focusTrap = trap;
    void trap.focusFirstTabbableElementWhenReady().then((focused) => {
      if (!focused && this.focusTrap === trap) {
        panel.querySelector<HTMLElement>('.n-popover')?.focus();
      }
    });
  }

  private releaseTarget(activeRef: OverlayRef | undefined): void {
    const target = this.announced;
    this.announced = undefined;
    if (target) {
      removeAriaReferencedId(target, 'aria-describedby', this.popoverId);
      if (target.hasAttribute('aria-expanded')) {
        target.setAttribute('aria-expanded', 'false');
      }
      if (
        activeRef?.overlayElement.contains(target.ownerDocument.activeElement)
      ) {
        target.focus();
      }
    }
    this.focusTrap?.destroy();
    this.focusTrap = undefined;
  }

  private flushExitingOverlay(): void {
    this.exitSub.unsubscribe();
    this.exitSub = new Subscription();
    this.exitingOverlayRef?.dispose();
    this.exitingOverlayRef = undefined;
  }

  private toggle(): void {
    if (this.overlayRef?.hasAttached()) {
      this.close();
    } else {
      this.open();
    }
  }
}
