import { Component, inject, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NInput,
} from '@neuralangular/angular-ui';
import { AiChatStore } from './ai-chat.store';
export * from './ai-chat.store';

@Component({
  selector: 'n-ai-chat',
  imports: [NBadge, NButton, NCard, NIcon, NInput],
  providers: [AiChatStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .chat-wrap {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .stream {
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-height: 330px;
      overflow-y: auto;
      padding-right: 4px;
    }
    .bubble {
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .bubble.is-user {
      align-self: flex-end;
      max-width: 82%;
      background: color-mix(in srgb, var(--n-color-primary) 14%, transparent);
      border-color: color-mix(in srgb, var(--n-color-primary) 38%, transparent);
    }
    .bubble.is-assistant {
      background: var(--n-surface-1, transparent);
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
    .thinking-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: transparent;
      border: 1px solid var(--n-border-1);
      border-radius: 8px;
      padding: 4px 9px;
      font: inherit;
      font-size: 12px;
      color: var(--n-text-2);
      cursor: pointer;
    }
    .thinking-box {
      padding: 10px 12px;
      border-left: 2px solid var(--n-color-primary);
      background: color-mix(in srgb, var(--n-border-1) 24%, transparent);
      border-radius: 0 8px 8px 0;
      font-size: 12.5px;
      color: var(--n-text-2);
    }
    .msg-text {
      color: var(--n-text-1);
      font-size: 13.5px;
      line-height: 1.65;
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
    .composer-row {
      display: flex;
      gap: 8px;
      align-items: flex-start;
    }
    .composer-row n-input {
      flex: 1;
      margin-bottom: 0;
    }
  `,
  templateUrl: './ai-chat.html',
})
export class AiChatWorkspace {
  readonly promptSent = output<{ model: string; prompt: string }>();
  readonly store = inject(AiChatStore);

  readonly starters = [
    'Refactor inputs to Signals',
    'Audit SSR safety',
    'Design state pattern',
  ] as const;

  submit(prompt?: string) {
    const text = (prompt ?? this.store.draft()).trim();
    if (!text) return;
    this.store.send(text);
    this.promptSent.emit({ model: this.store.selectedModel(), prompt: text });
  }
}
