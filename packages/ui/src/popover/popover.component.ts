import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { type FocusTrap, FocusTrapFactory } from '@angular/cdk/a11y';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { Subscription } from 'rxjs';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { interactiveTarget } from '../overlay/interactive-target.js';
import {
  connectedPositions,
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_FAST_MS,
  normalizePanelClass,
} from '../overlay/overlay-utils.js';
import { focusPanel } from '../overlay/panel-focus.js';
import { directionOf } from '../overlay/direction.js';
import { N_POPOVER_DATA } from './popover.tokens.js';
import type { NPopoverPosition } from './popover.types.js';

/**
 * Floating panel anchored to an element. Open it through a template reference:
 * `#op`, then `op.toggle($event)`.
 */
@Component({
  selector: 'n-popover',
  standalone: true,
  imports: [NgTemplateOutlet, NIcon],
  template: `
    @if (isDirectiveMode) {
      <section
        class="n-popover"
        tabindex="-1"
        [attr.id]="data?.id"
        [attr.role]="data?.role ?? 'dialog'"
      >
        @if (templateContent) {
          <ng-container [ngTemplateOutlet]="templateContent" />
        } @else {
          <p>{{ textContent }}</p>
        }
      </section>
    } @else {
      <ng-template #declarativePortal>
        <section
          class="n-popover n-popover--declarative"
          role="dialog"
          tabindex="-1"
          [attr.aria-label]="ariaLabel()"
        >
          @if (showCloseIcon()) {
            <button
              type="button"
              class="n-popover__close"
              [attr.aria-label]="t.closePopover"
              (click)="hide()"
            >
              <n-icon name="x" size="xs" />
            </button>
          }
          <div class="n-popover__body">
            <ng-content />
          </div>
        </section>
      </ng-template>
    }
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .n-popover {
        box-sizing: border-box;
        min-width: 180px;
        max-width: min(360px, calc(100vw - 32px));
        max-height: calc(100dvh - 32px);
        overflow: auto;
        padding: 16px;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: 14px;
        background: var(--n-popover-bg);
        backdrop-filter: blur(16px);
        color: var(--n-text-1);
        box-shadow: var(--n-overlay-panel-shadow);
      }

      .n-popover--declarative {
        display: flex;
        flex-direction: row-reverse;
        gap: var(--n-space-2);
        overflow: hidden;
      }

      .n-popover:focus {
        outline: none;
      }

      .n-popover p {
        margin: 0;
        color: var(--n-text-2);
        font-size: 12.5px;
        line-height: 1.6;
      }

      .n-popover__close {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 26px;
        height: 26px;
        margin-block-start: -6px;
        margin-inline-end: -6px;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-full);
        background: transparent;
        color: var(--n-text-2);
        cursor: pointer;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-popover__close:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (hover: hover) {
        .n-popover__close:hover {
          border-color: var(--n-border-2);
          color: var(--n-text-1);
        }
      }

      .n-popover__body {
        flex: 1;
        min-width: 0;
        overflow: auto;
      }
    `,
  ],
})
export class NPopoverComponent implements OnDestroy {
  protected readonly t = injectNeuralMessages();
  /** Accessible name of the panel. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Preferred side of the anchor. Flips when there is no room. */
  readonly position = input<NPopoverPosition>('bottom');
  /** Closes the panel on a click outside. */
  readonly dismissable = input(true, { transform: booleanAttribute });
  /** Shows a close button. */
  readonly showCloseIcon = input(false, { transform: booleanAttribute });
  /** Closes the panel with the Escape key. */
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  /** Extra CSS classes for the floating panel. */
  readonly panelClass = input<string | string[] | undefined>(undefined);

  /** Emitted when the panel opens. */
  readonly opened = output<void>();
  /** Emitted when the panel closes. */
  readonly closed = output<void>();

  readonly data = inject(N_POPOVER_DATA, { optional: true });
  readonly isDirectiveMode = Boolean(this.data);
  readonly templateContent =
    this.data && this.data.content instanceof TemplateRef ? this.data.content : null;
  readonly textContent =
    this.data && !(this.data.content instanceof TemplateRef) ? this.data.content : '';

  readonly visible = signal(false);

  private readonly declarativePortal = viewChild<TemplateRef<unknown>>('declarativePortal');
  private readonly overlay = inject(Overlay);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly focusTrapFactory = inject(FocusTrapFactory);
  private focusTrap: FocusTrap | undefined;
  private overlayRef: OverlayRef | undefined;
  private exitingOverlayRef: OverlayRef | undefined;
  private overlaySubs = new Subscription();
  private exitSub = new Subscription();
  private lastTarget: ElementRef<HTMLElement> | HTMLElement | null = null;
  private announced: HTMLElement | undefined;

  /** Opens or closes the panel next to the element that triggered the event. */
  toggle(
    event: Event | EventTarget | ElementRef<HTMLElement> | HTMLElement,
    target?: ElementRef<HTMLElement> | HTMLElement,
  ): void {
    const resolved = this.resolveTarget(target ?? event);
    if (this.visible() && resolved === this.lastTarget) {
      this.hide();
      return;
    }
    this.show(event, target);
  }

  /** Opens the panel next to the element that triggered the event. */
  show(
    event: Event | EventTarget | ElementRef<HTMLElement> | HTMLElement,
    target?: ElementRef<HTMLElement> | HTMLElement,
  ): void {
    if (this.isDirectiveMode || !isPlatformBrowser(this.platformId)) {
      return;
    }

    const resolvedTarget = this.resolveTarget(target ?? event);
    const tpl = this.declarativePortal();
    if (!resolvedTarget || !tpl) {
      return;
    }

    this.flushExitingOverlay();
    this.hide(false, false);
    this.lastTarget = resolvedTarget;

    const direction = directionOf(this.viewContainerRef.element.nativeElement);
    this.overlayRef = this.overlay.create({
      direction,
      hasBackdrop: this.dismissable(),
      backdropClass: 'n-overlay-transparent-backdrop',
      panelClass: normalizePanelClass('n-popover-overlay-panel', this.panelClass()),
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(resolvedTarget)
        .withPositions(connectedPositions(this.position(), direction))
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      disposeOnNavigation: true,
    });

    this.overlayRef.attach(new TemplatePortal(tpl, this.viewContainerRef));
    this.visible.set(true);
    this.opened.emit();
    this.focusTrap = this.focusTrapFactory.create(
      this.overlayRef.overlayElement,
    );
    const pane = this.overlayRef.overlayElement;
    focusPanel(this.focusTrap, () => pane.querySelector('.n-popover'));
    this.announce(resolvedTarget);

    // The browser history can also remove the overlay.
    this.overlaySubs.add(
      this.overlayRef.detachments().subscribe(() => this.hide()),
    );

    if (this.dismissable()) {
      this.overlaySubs.add(
        this.overlayRef.backdropClick().subscribe(() => this.hide()),
      );
    }

    if (this.closeOnEscape()) {
      this.overlaySubs.add(
        this.overlayRef.keydownEvents().subscribe((keyEvent) => {
          if (keyEvent.key === 'Escape') {
            this.hide();
          }
        }),
      );
    }
  }

  /** Closes the panel. */
  hide(emitEvent = true, animate = true): void {
    const wasVisible = this.visible();
    const activeRef = this.overlayRef;
    if (
      activeRef?.hasAttached() &&
      activeRef.overlayElement.contains(
        activeRef.overlayElement.ownerDocument.activeElement,
      )
    ) {
      const target = this.lastTarget;
      (target instanceof ElementRef ? target.nativeElement : target)?.focus();
    }
    this.announced?.setAttribute('aria-expanded', 'false');
    this.announced = undefined;
    this.focusTrap?.destroy();
    this.focusTrap = undefined;
    this.overlayRef = undefined;
    this.overlaySubs.unsubscribe();
    this.overlaySubs = new Subscription();
    this.lastTarget = null;
    this.visible.set(false);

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

    if (wasVisible && emitEvent) {
      this.closed.emit();
    }
  }

  ngOnDestroy(): void {
    this.flushExitingOverlay();
    this.hide(false, false);
  }

  /** Tells screen readers that the button next to the panel has opened it. */
  private announce(target: ElementRef<HTMLElement> | HTMLElement): void {
    const control = interactiveTarget(
      target instanceof ElementRef ? target.nativeElement : target,
    );
    if (control.matches('button, a[href], [role="button"]')) {
      control.setAttribute('aria-haspopup', 'dialog');
      control.setAttribute('aria-expanded', 'true');
      this.announced = control;
    }
  }

  private flushExitingOverlay(): void {
    this.exitSub.unsubscribe();
    this.exitSub = new Subscription();
    this.exitingOverlayRef?.dispose();
    this.exitingOverlayRef = undefined;
  }

  private resolveTarget(
    target: Event | EventTarget | ElementRef<HTMLElement> | HTMLElement | null | undefined,
  ): ElementRef<HTMLElement> | HTMLElement | null {
    if (!target) {
      return null;
    }
    if (target instanceof ElementRef) {
      return target;
    }
    if (typeof target === 'object' && 'currentTarget' in target && target.currentTarget) {
      return target.currentTarget as HTMLElement;
    }
    if (typeof target === 'object' && 'target' in target && target.target) {
      return target.target as HTMLElement;
    }
    if (typeof target === 'object' && 'nodeType' in target) {
      return target as HTMLElement;
    }
    return null;
  }
}
