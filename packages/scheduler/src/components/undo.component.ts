import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  NgZone,
  PLATFORM_ID,
} from '@angular/core';

import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';

/** How long people can undo something, in milliseconds. */
const TIME = 10_000;

/** What changed, with a button to undo it. It goes away by itself. */
@Component({
  selector: 'ns-undo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (store.undoOffer(); as offer) {
      <div
        class="ns-undo"
        data-slot="scheduler-undo"
        role="group"
        [attr.aria-label]="t.undo"
        (pointerenter)="wait()"
        (pointerleave)="start()"
        (focusin)="wait()"
        (focusout)="start()"
      >
        <span class="ns-undo__text">{{ offer.text }}</span>
        <button
          type="button"
          class="ns-button ns-undo__button"
          aria-keyshortcuts="Control+Z"
          (click)="undo()"
        >
          {{ t.undo }}
        </button>
        <button
          type="button"
          class="ns-button ns-button--icon"
          [attr.aria-label]="t.close"
          (click)="close()"
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </div>
    }
  `,
})
export class NSchedulerUndo {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  private readonly zone = inject(NgZone);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    effect(() => {
      if (this.store.undoOffer() && browser) this.start();
      else this.wait();
    });
    inject(DestroyRef).onDestroy(() => this.wait());
  }

  protected start(): void {
    clearTimeout(this.timer);
    this.zone.runOutsideAngular(() => {
      this.timer = setTimeout(() => this.store.dismissUndo(), TIME);
    });
  }

  /** While the mouse or the keyboard are on it, it stays. */
  protected wait(): void {
    clearTimeout(this.timer);
  }

  protected undo(): void {
    this.store.undoLast();
    this.store.focusCell(this.store.cursor());
  }

  protected close(): void {
    this.store.dismissUndo();
    this.store.focusCell(this.store.cursor());
  }
}
