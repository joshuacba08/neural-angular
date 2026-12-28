import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  ElementRef,
  input,
  signal,
  viewChild,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import type { NAIMessage } from '../ai/ai.types.js';
import { NIcon } from '../icon/icon.component.js';
import { NEmptyState } from '../empty-state/empty-state.component.js';
import type { NChatSurface } from './chat.types.js';
import { NChatMessage } from './chat-message.component.js';

/** Conversation log for a list of AI messages, with empty and typing states. */
@Component({
  selector: 'n-chat',
  standalone: true,
  imports: [NChatMessage, NEmptyState, NIcon],
  template: `
    <section
      class="n-chat"
      [class.n-chat--compact]="compact()"
      [class.n-chat--inline]="surface() === 'inline'"
      [attr.aria-busy]="loading() ? 'true' : null"
    >
      @if (messages().length > 0) {
        <div class="n-chat__frame">
        <div
          #scroller
          class="n-chat__log"
          role="log"
          [class.n-chat__log--scroll]="maxHeight()"
          [style.max-height]="maxHeight() || null"
          [attr.tabindex]="maxHeight() ? 0 : null"
          [attr.aria-label]="ariaLabel()"
          (scroll)="updateAtEnd(scroller)"
        >
          @for (message of messages(); track message.id ?? $index) {
            <n-chat-message
              [message]="message"
              [showAvatar]="showAvatars()"
              [showTimestamp]="showTimestamps()"
              [compact]="compact()"
            />
          }
        </div>
        @if (!atEnd()) {
          <button
            type="button"
            class="n-chat__latest"
            [attr.aria-label]="t.scrollToLatest"
            (click)="scrollToEnd(true)"
          >
            <n-icon name="arrow-down" size="xs" />
          </button>
        }
        </div>
      } @else if (!loading()) {
        <n-empty-state
          variant="neutral"
          icon="sparkles"
          [title]="emptyTitle()"
          [description]="emptyDescription()"
        />
      }

      @if (loading()) {
        <div class="n-chat__typing" role="status" [attr.aria-label]="t.assistantResponding">
          <span class="n-chat__typing-dot"></span>
          <span class="n-chat__typing-dot"></span>
          <span class="n-chat__typing-dot"></span>
        </div>
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-chat {
        display: grid;
        gap: var(--n-space-4);
        padding: var(--n-space-4);
        border: 1px solid var(--n-ai-surface-border);
        border-radius: var(--n-radius-xl);
        background: var(--n-ai-surface-bg);
        box-shadow: var(--n-elevation-1);
      }

      .n-chat--inline {
        gap: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        box-shadow: none;
      }

      .n-chat--compact {
        gap: var(--n-space-3);
        padding: var(--n-space-3);
      }

      .n-chat--inline.n-chat--compact {
        gap: 0;
        padding: 0;
      }

      .n-chat__log {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        max-width: 540px;
      }

      .n-chat__frame {
        position: relative;
        width: 100%;
        max-width: 540px;
        min-width: 0;
      }

      .n-chat__log--scroll {
        box-sizing: border-box;
        padding-inline-end: 4px;
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      .n-chat__log--scroll:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 4px;
        border-radius: var(--n-radius-md);
      }

      .n-chat__latest {
        position: absolute;
        bottom: 10px;
        left: 50%;
        display: grid;
        place-items: center;
        width: max(34px, var(--n-touch-target, 0px));
        height: max(34px, var(--n-touch-target, 0px));
        padding: 0;
        border: 1px solid var(--n-border-2);
        border-radius: var(--n-radius-full);
        background: var(--n-surface-3);
        color: var(--n-text-1);
        box-shadow: var(--n-elevation-2);
        cursor: pointer;
        transform: translateX(-50%);
      }

      .n-chat__latest:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      .n-chat--compact .n-chat__log {
        gap: 10px;
      }

      .n-chat__typing {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        width: fit-content;
        padding: 13px 17px;
        border: 1px solid transparent;
        border-radius: var(--n-radius-2xl) var(--n-radius-2xl) var(--n-radius-2xl)
          var(--n-radius-xs);
        background:
          linear-gradient(var(--n-chat-assistant-bg), var(--n-chat-assistant-bg)) padding-box,
          var(--n-chat-border-assistant) border-box;
      }

      .n-chat__typing-dot {
        width: 7px;
        height: 7px;
        border-radius: var(--n-radius-full);
        background: var(--n-color-secondary);
        animation: n-chat-typing 1s ease-in-out infinite;
      }

      .n-chat__typing-dot:nth-child(2) {
        animation-delay: 120ms;
      }

      .n-chat__typing-dot:nth-child(3) {
        animation-delay: 240ms;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-chat__typing-dot {
          animation: none;
        }
      }

      @keyframes n-chat-typing {
        0%,
        80%,
        100% {
          transform: translateY(0);
          opacity: 0.48;
        }

        40% {
          transform: translateY(-2px);
          opacity: 1;
        }
      }

      @media (forced-colors: active) {
        .n-chat__typing-dot {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NChat {
  protected readonly t = injectNeuralMessages();
  /** Messages to show, oldest first. */
  readonly messages = input<readonly NAIMessage[]>([]);
  /** Heading shown when there are no messages. */
  readonly emptyTitle = input(this.t.emptyChat);
  /** Text shown below the heading when there are no messages. */
  readonly emptyDescription = input(this.t.emptyChatDescription);
  /** Shows the avatar of each message. */
  readonly showAvatars = input(true, { transform: booleanAttribute });
  /** Shows the time of each message that has one. */
  readonly showTimestamps = input(true, { transform: booleanAttribute });
  /** Reduces the space around messages. */
  readonly compact = input(false, { transform: booleanAttribute });
  /** Shows the typing indicator after the last message. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Draws the log as a card, or inline without a surface. */
  readonly surface = input<NChatSurface>('card');
  /**
   * CSS height after which the messages scroll. The log then follows the new
   * messages, unless the user scrolled up to read.
   */
  readonly maxHeight = input('');
  /** Accessible name of the conversation. */
  readonly ariaLabel = input(this.t.conversation);

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  protected readonly atEnd = signal(true);
  private following = true;
  private lastCount = 0;

  constructor() {
    afterRenderEffect(() => {
      const messages = this.messages();
      this.loading();
      if (!this.maxHeight() || !this.scroller()) {
        return;
      }
      const sent =
        messages.length > this.lastCount && messages.at(-1)?.role === 'user';
      this.lastCount = messages.length;
      if (this.following || sent) {
        this.scrollToEnd();
      }
    });
  }

  protected updateAtEnd(element: HTMLElement): void {
    const left =
      element.scrollHeight - element.clientHeight - element.scrollTop;
    this.following = left < 24;
    this.atEnd.set(this.following);
  }

  /** Shows the latest message. */
  protected scrollToEnd(fromButton = false): void {
    const element = this.scroller()?.nativeElement;
    if (!element) {
      return;
    }
    if (fromButton) {
      // The button goes away, so the log takes the focus.
      element.focus({ preventScroll: true });
    }
    element.scrollTop = element.scrollHeight;
    this.following = true;
    this.atEnd.set(true);
  }
}
