import { DecimalPipe } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  DestroyRef,
  type ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NIcon,
  NInput,
  NMessage,
  NSelectButton,
} from '@neuralangular/angular-ui';
import {
  AiChatStore,
  type ChatMessage,
  type ChatResponder,
} from './ai-chat.store';
export * from './ai-chat.store';

@Component({
  selector: 'n-ai-chat',
  imports: [
    DecimalPipe,
    NBadge,
    NButton,
    NCard,
    NEmptyState,
    NIcon,
    NInput,
    NMessage,
    NSelectButton,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    .chat-wrap {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    header {
      margin-bottom: 0;
    }
    .stream {
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-height: min(420px, 60vh);
      overflow-y: auto;
      padding: 4px;
      margin: -4px;
      border-radius: 10px;
    }
    .stream:focus-visible,
    .small-btn:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 1px;
    }
    .bubble {
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 8px;
      overflow-wrap: anywhere;
    }
    .bubble.is-user {
      align-self: flex-end;
      max-width: 82%;
      background: color-mix(in srgb, var(--n-color-primary) 14%, transparent);
      border-color: color-mix(in srgb, var(--n-color-primary) 38%, transparent);
    }
    .meta-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 12px;
      color: var(--n-text-2);
    }
    .small-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: transparent;
      border: 1px solid var(--n-border-1);
      border-radius: 8px;
      min-height: var(--n-touch-target, 26px);
      padding: 4px 9px;
      font: inherit;
      font-size: 12px;
      color: var(--n-text-2);
      cursor: pointer;
    }
    .small-btn[aria-pressed='true'] {
      border-color: var(--n-color-primary);
      color: var(--n-text-1);
      background: color-mix(in srgb, var(--n-color-primary) 14%, transparent);
    }
    .thinking-box {
      padding: 10px 12px;
      border-inline-start: 2px solid var(--n-color-primary);
      background: color-mix(in srgb, var(--n-border-1) 24%, transparent);
      border-radius: 0 8px 8px 0;
      font-size: 12.5px;
      color: var(--n-text-2);
    }
    .msg-text {
      color: var(--n-text-1);
      font-size: 13.5px;
      line-height: 1.65;
      white-space: pre-wrap;
    }
    .citations {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      align-items: center;
    }
    .cite-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-family: monospace;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 99px;
      border: 1px solid var(--n-border-1);
      color: var(--n-text-2);
    }
    .composer {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding-top: 12px;
      border-top: 1px solid var(--n-border-1);
    }
  `,
  templateUrl: './ai-chat.html',
})
export class AiChatWorkspace {
  readonly title = input('AI copilot');
  readonly models = input.required<readonly string[]>();
  /** Calls your model. Reject to show an error with a button to try again. */
  readonly respond = input.required<ChatResponder>();
  readonly messages = input<readonly ChatMessage[]>([]);
  readonly starters = input<readonly string[]>([]);
  readonly promptSent = output<{ model: string; prompt: string }>();
  readonly store = new AiChatStore(this.models, this.messages);
  private readonly stream =
    viewChild.required<ElementRef<HTMLElement>>('stream');

  constructor() {
    let first = true;
    afterRenderEffect(() => {
      this.store.messages();
      this.store.pending();
      const element = this.stream().nativeElement;
      if (!first) element.scrollTop = element.scrollHeight;
      first = false;
    });
    inject(DestroyRef).onDestroy(() => this.store.stop());
  }

  submit(prompt = this.store.draft()) {
    if (!prompt.trim() || this.store.pending()) return;
    this.promptSent.emit({
      model: this.store.selectedModel(),
      prompt: prompt.trim(),
    });
    void this.store.send(prompt, this.respond());
  }
}
