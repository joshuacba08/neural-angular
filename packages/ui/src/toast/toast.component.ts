import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  numberAttribute,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
  untracked,
} from '@angular/core';
import { Subscription, timer } from 'rxjs';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NIconName } from '../icon/icon.types.js';
import { NMessageService } from '../message/message.service.js';
import type { NMessageSeverity, NToastMessage } from '../message/message.types.js';
import { directionOf, physicalPosition } from '../overlay/direction.js';
import { Countdown } from './countdown.js';
import { NToastRef } from './toast-ref.js';
import { N_TOAST_DATA } from './toast.tokens.js';
import type { NToastPosition, NToastVariant } from './toast.types.js';

interface ManagedToastItem {
  uid: number;
  message: NToastMessage;
  severity: 'success' | 'info' | 'warn' | 'error' | 'secondary' | 'contrast';
  icon: NIconName;
  leaving: boolean;
}

let nextManagedToastId = 0;

/** Stack of temporary notifications sent with `NMessageService`. */
@Component({
  selector: 'n-toast',
  standalone: true,
  imports: [NIcon],
  host: {
    '(pointerenter)': 'onPointerEnter($event)',
    '(pointerleave)': 'updateHeld()',
    '(focusin)': 'updateHeld()',
    '(focusout)': 'updateHeld()',
  },
  template: `
    @if (isServiceMode && data) {
      <article
        class="n-toast"
        [class.n-toast--success]="serviceSeverity === 'success'"
        [class.n-toast--info]="serviceSeverity === 'info'"
        [class.n-toast--warn]="serviceSeverity === 'warn'"
        [class.n-toast--error]="serviceSeverity === 'error'"
        [class.n-toast--secondary]="serviceSeverity === 'secondary'"
        [class.n-toast--contrast]="serviceSeverity === 'contrast'"
        [attr.role]="serviceSeverity === 'warn' || serviceSeverity === 'error' ? 'alert' : 'status'"
        [attr.aria-live]="serviceSeverity === 'warn' || serviceSeverity === 'error' ? 'assertive' : 'polite'"
      >
        @if (data.icon) {
          <span class="n-toast__icon" aria-hidden="true">
            <n-icon [name]="data.icon" size="sm" />
          </span>
        }

        <div class="n-toast__body">
          @if (data.title) {
            <strong>{{ data.title }}</strong>
          }
          <p>{{ data.message }}</p>
        </div>

        @if (data.dismissible) {
          <button
            type="button"
            class="n-toast__close"
            [attr.aria-label]="t.dismissToast"
            (click)="toastRef?.dismiss()"
          >
            <n-icon name="x" size="sm" />
          </button>
        }
      </article>
    } @else if (items().length > 0) {
      <div
        class="n-toast-container"
        [class.n-toast-container--top-right]="side() === 'top-right'"
        [class.n-toast-container--top-left]="side() === 'top-left'"
        [class.n-toast-container--top-center]="side() === 'top-center'"
        [class.n-toast-container--bottom-right]="side() === 'bottom-right'"
        [class.n-toast-container--bottom-left]="side() === 'bottom-left'"
        [class.n-toast-container--bottom-center]="side() === 'bottom-center'"
        [class.n-toast-container--center]="side() === 'center'"
        [style.z-index]="baseZIndex() || null"
      >
        @for (item of items(); track item.uid) {
          <article
            class="n-toast n-toast--managed"
            [class.n-toast--success]="item.severity === 'success'"
            [class.n-toast--info]="item.severity === 'info'"
            [class.n-toast--warn]="item.severity === 'warn'"
            [class.n-toast--error]="item.severity === 'error'"
            [class.n-toast--secondary]="item.severity === 'secondary'"
            [class.n-toast--contrast]="item.severity === 'contrast'"
            [class.n-toast--leaving]="item.leaving"
            [attr.role]="item.severity === 'warn' || item.severity === 'error' ? 'alert' : 'status'"
            [attr.aria-live]="item.severity === 'warn' || item.severity === 'error' ? 'assertive' : 'polite'"
          >
            <span class="n-toast__icon" aria-hidden="true">
              <n-icon [name]="item.icon" size="sm" />
            </span>

            <div class="n-toast__body">
              @if (item.message.summary) {
                <strong>{{ item.message.summary }}</strong>
              }
              @if (item.message.detail) {
                <p>{{ item.message.detail }}</p>
              }
            </div>

            @if (item.message.closable ?? closable()) {
              <button
                type="button"
                class="n-toast__close"
                [attr.aria-label]="t.closeToast"
                (click)="dismissItem(item.uid)"
              >
                <n-icon name="x" size="sm" />
              </button>
            }
          </article>
        }
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .n-toast-container {
        position: fixed;
        z-index: var(--n-z-toast, 500);
        display: flex;
        flex-direction: column;
        gap: var(--n-space-3);
        width: min(380px, calc(100vw - 32px));
        pointer-events: none;
      }

      .n-toast-container--top-right {
        top: calc(16px + var(--n-safe-top));
        right: calc(16px + var(--n-safe-right));
      }

      .n-toast-container--top-left {
        top: calc(16px + var(--n-safe-top));
        left: calc(16px + var(--n-safe-left));
      }

      .n-toast-container--top-center {
        top: calc(16px + var(--n-safe-top));
        left: 50%;
        transform: translateX(-50%);
      }

      .n-toast-container--bottom-right {
        bottom: calc(16px + var(--n-safe-bottom));
        right: calc(16px + var(--n-safe-right));
      }

      .n-toast-container--bottom-left {
        bottom: calc(16px + var(--n-safe-bottom));
        left: calc(16px + var(--n-safe-left));
      }

      .n-toast-container--bottom-center {
        bottom: calc(16px + var(--n-safe-bottom));
        left: 50%;
        transform: translateX(-50%);
      }

      .n-toast-container--center {
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
      }

      .n-toast {
        --n-toast-accent: var(--n-color-primary-bright);
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        gap: var(--n-space-3);
        align-items: start;
        box-sizing: border-box;
        width: min(380px, calc(100vw - 32px));
        padding: 14px 16px;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-xl);
        background: var(--n-toast-bg, var(--n-overlay-panel-bg));
        color: var(--n-text-1);
        box-shadow: var(--n-overlay-panel-shadow);
        backdrop-filter: blur(14px);
        pointer-events: auto;
      }

      .n-toast--managed {
        width: 100%;
        animation: n-scale-in 220ms var(--n-ease-decelerate) both;
      }

      .n-toast-container--top-right .n-toast--managed,
      .n-toast-container--bottom-right .n-toast--managed {
        animation: n-slide-in-right 240ms var(--n-ease-decelerate) both;
      }

      .n-toast-container--top-left .n-toast--managed,
      .n-toast-container--bottom-left .n-toast--managed {
        animation: n-slide-in-left 240ms var(--n-ease-decelerate) both;
      }

      .n-toast-container--top-center .n-toast--managed {
        animation: n-slide-in-top 220ms var(--n-ease-decelerate) both;
      }

      .n-toast-container--bottom-center .n-toast--managed {
        animation: n-slide-in-bottom 220ms var(--n-ease-decelerate) both;
      }

      .n-toast--leaving {
        animation: n-scale-out 160ms var(--n-ease-standard) both !important;
        pointer-events: none;
      }

      .n-toast--success {
        --n-toast-accent: var(--n-color-success);
        border-color: color-mix(in srgb, var(--n-color-success) 42%, var(--n-border-1));
      }

      .n-toast--info {
        --n-toast-accent: var(--n-color-primary-bright);
        border-color: color-mix(in srgb, var(--n-color-primary) 42%, var(--n-border-1));
      }

      .n-toast--warn {
        --n-toast-accent: var(--n-color-warning);
        border-color: color-mix(in srgb, var(--n-color-warning) 44%, var(--n-border-1));
      }

      .n-toast--error {
        --n-toast-accent: var(--n-color-danger);
        border-color: color-mix(in srgb, var(--n-color-danger) 44%, var(--n-border-1));
      }

      .n-toast--secondary {
        --n-toast-accent: var(--n-text-2);
        border-color: var(--n-border-2);
      }

      .n-toast--contrast {
        --n-toast-accent: var(--n-contrast-fg, #0b0c12);
        background: var(--n-contrast-bg, #f4f5f8);
        border-color: var(--n-contrast-border, #dde1ec);
        color: var(--n-contrast-fg, #0b0c12);
      }

      .n-toast--contrast .n-toast__body p {
        color: var(--n-contrast-fg-muted, #3f4556);
      }

      .n-toast--contrast .n-toast__close {
        color: var(--n-contrast-fg-muted, #4f566b);
      }

      .n-toast__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border-radius: var(--n-radius-full);
        background: color-mix(in srgb, var(--n-toast-accent) 14%, transparent);
        color: var(--n-toast-accent);
      }

      .n-toast__body {
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .n-toast__body strong,
      .n-toast__body p {
        margin: 0;
      }

      .n-toast__body strong {
        display: block;
        margin-bottom: 2px;
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.35;
      }

      .n-toast__body p {
        color: var(--n-text-2);
        font-size: var(--n-font-size-13);
        line-height: 1.5;
      }

      .n-toast__close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 26px;
        height: 26px;
        border: 0;
        border-radius: var(--n-radius-full);
        background: transparent;
        color: var(--n-text-2);
        cursor: pointer;
        transition:
          color var(--n-transition-fast),
          background-color var(--n-transition-fast);
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-toast__close:focus-visible {
        color: inherit;
        background: color-mix(in srgb, currentColor 12%, transparent);
        outline: 2px solid currentColor;
        outline-offset: 1px;
      }

      @media (hover: hover) {
        .n-toast__close:hover {
          color: inherit;
          background: color-mix(in srgb, currentColor 12%, transparent);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .n-toast--managed,
        .n-toast--leaving {
          animation-duration: 0.01ms !important;
        }
      }
    `,
  ],
})
export class NToastComponent implements OnDestroy {
  protected readonly t = injectNeuralMessages();
  /** Filters NMessageService messages targeting this specific container. */
  readonly key = input<string | undefined>(undefined);
  /** Corner or edge of the screen where the messages appear. */
  readonly position = input<NToastPosition>('top-end');
  /**
   * Default auto-dismiss timeout unless overridden per message or sticky: true.
   */
  readonly life = input(3000, { transform: numberAttribute });
  /** Displays close button on each toast item. */
  readonly closable = input(true, { transform: booleanAttribute });
  /**
   * Ignores incoming messages matching an already-open toast severity, summary,
   * and detail.
   */
  readonly preventOpenDuplicates = input(false, { transform: booleanAttribute });
  /** Optional explicit z-index override for custom stacking contexts. */
  readonly baseZIndex = input(0, { transform: numberAttribute });
  /** Messages shown on first render. */
  readonly initialMessages = input<readonly NToastMessage[]>([]);

  /** Emitted after a toast finishes its exit animation. */
  readonly closed = output<NToastMessage>();

  readonly data = inject(N_TOAST_DATA, { optional: true });
  readonly toastRef = inject(NToastRef, { optional: true });
  readonly isServiceMode = Boolean(this.data);
  readonly serviceSeverity = this.data
    ? this.normalizeSeverity(this.data.variant)
    : 'info';

  readonly items = signal<ManagedToastItem[]>([]);

  private readonly messageService = inject(NMessageService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly serviceSubs = new Subscription();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Side of the screen for the position. New messages read the direction again. */
  protected readonly side = computed(() => {
    this.items();
    return physicalPosition(
      this.position(),
      directionOf(this.host.nativeElement),
    );
  });
  private readonly injector = inject(Injector);
  private readonly countdowns = new Map<number, Countdown>();
  private readonly exits = new Subscription();
  /** The user is reading: the pointer or the focus is on a toast. */
  private held = false;
  private seeded = false;

  constructor() {
    if (!this.isServiceMode) {
      this.serviceSubs.add(
        this.messageService.messageObserver.subscribe((incoming) => {
          const list = Array.isArray(incoming) ? incoming : [incoming];
          for (const msg of list) {
            if ((msg.key ?? undefined) !== (this.key() ?? undefined)) {
              continue;
            }
            this.enqueueMessage(msg);
          }
        }),
      );

      this.serviceSubs.add(
        this.messageService.clearObserver.subscribe((targetKey) => {
          if (targetKey === undefined || targetKey === this.key()) {
            this.clearAll();
          }
        }),
      );

      effect(() => {
        const seed = this.initialMessages();
        if (this.seeded || seed.length === 0) return;
        this.seeded = true;
        untracked(() => seed.forEach((msg) => this.enqueueMessage(msg)));
      });
    }
  }

  dismissItem(uid: number): void {
    const existing = this.items().find((i) => i.uid === uid);
    if (!existing || existing.leaving) {
      return;
    }

    this.stopCountdown(uid);
    this.items.update((list) =>
      list.map((i) => (i.uid === uid ? { ...i, leaving: true } : i)),
    );

    this.exits.add(
      timer(165).subscribe(() => {
        this.items.update((list) => list.filter((i) => i.uid !== uid));
        this.closed.emit(existing.message);
        // The browser does not always report that the pointer or the focus
        // left an element that is no longer in the page.
        afterNextRender(() => this.updateHeld(), { injector: this.injector });
      }),
    );
  }

  /** A finger does not leave the toast, so a tap does not stop the time. */
  protected onPointerEnter(event: PointerEvent): void {
    if (event.pointerType !== 'touch') this.updateHeld();
  }

  protected updateHeld(): void {
    const held = this.host.nativeElement.matches(':hover, :focus-within');
    if (held === this.held) return;
    this.held = held;

    if (held) {
      this.toastRef?.pause();
      this.countdowns.forEach((countdown) => countdown.pause());
    } else {
      this.toastRef?.resume();
      this.countdowns.forEach((countdown) => countdown.start());
    }
  }

  /** Removes every notification. */
  clearAll(): void {
    for (const item of this.items()) {
      this.dismissItem(item.uid);
    }
  }

  ngOnDestroy(): void {
    this.serviceSubs.unsubscribe();
    this.exits.unsubscribe();
    this.countdowns.forEach((countdown) => countdown.stop());
    this.countdowns.clear();
  }

  private enqueueMessage(message: NToastMessage): void {
    if (this.preventOpenDuplicates()) {
      const dup = this.items().some(
        (i) =>
          !i.leaving &&
          i.message.severity === message.severity &&
          i.message.summary === message.summary &&
          i.message.detail === message.detail,
      );
      if (dup) {
        return;
      }
    }

    const severity = this.normalizeSeverity(message.severity ?? 'info');
    const uid = ++nextManagedToastId;
    const item: ManagedToastItem = {
      uid,
      message,
      severity,
      icon: message.icon ?? this.defaultIcon(severity),
      leaving: false,
    };

    this.items.update((list) => [...list, item]);

    const lifeMs = message.sticky ? 0 : (message.life ?? this.life());
    if (isPlatformBrowser(this.platformId) && lifeMs > 0) {
      const countdown = new Countdown(lifeMs, () => this.dismissItem(uid));
      this.countdowns.set(uid, countdown);
      if (!this.held) countdown.start();
    }
  }

  private stopCountdown(uid: number): void {
    this.countdowns.get(uid)?.stop();
    this.countdowns.delete(uid);
  }

  private normalizeSeverity(
    raw: NToastVariant | NMessageSeverity,
  ): 'success' | 'info' | 'warn' | 'error' | 'secondary' | 'contrast' {
    switch (raw) {
      case 'success':
        return 'success';
      case 'warning':
      case 'warn':
        return 'warn';
      case 'danger':
      case 'error':
        return 'error';
      case 'neutral':
      case 'secondary':
        return 'secondary';
      case 'contrast':
        return 'contrast';
      default:
        return 'info';
    }
  }

  private defaultIcon(
    severity: 'success' | 'info' | 'warn' | 'error' | 'secondary' | 'contrast',
  ): NIconName {
    switch (severity) {
      case 'success':
        return 'circle-check';
      case 'warn':
        return 'alert-circle';
      case 'error':
        return 'circle-x';
      default:
        return 'info';
    }
  }
}
