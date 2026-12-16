import { booleanAttribute, Component, input } from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import type { NAIMessage } from '../ai/ai.types.js';
import { NEmptyState } from '../empty-state/empty-state.component.js';
import type { NChatSurface } from './chat.types.js';
import { NChatMessage } from './chat-message.component.js';

/** Conversation log for a list of AI messages, with empty and typing states. */
@Component({
  selector: 'n-chat',
  standalone: true,
  imports: [NChatMessage, NEmptyState],
  template: `
    <section
      class="n-chat"
      [class.n-chat--compact]="compact()"
      [class.n-chat--inline]="surface() === 'inline'"
      [attr.aria-busy]="loading() ? 'true' : null"
    >
      @if (messages().length > 0) {
        <div class="n-chat__log" role="log">
          @for (message of messages(); track message.id ?? $index) {
            <n-chat-message
              [message]="message"
              [showAvatar]="showAvatars()"
              [showTimestamp]="showTimestamps()"
              [compact]="compact()"
            />
          }
        </div>
      } @else {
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
}
