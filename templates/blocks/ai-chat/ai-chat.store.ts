import { computed, Injectable, signal } from '@angular/core';

export interface ChatMessage {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly text: string;
  readonly thinking?: string;
  readonly toolUsed?: string;
  readonly citations?: readonly string[];
  readonly tokens?: number;
  readonly liked?: boolean;
}

const CANNED_REPLIES: Record<
  string,
  { thinking: string; toolUsed: string; text: string; citations: string[] }
> = {
  signals: {
    thinking:
      'Inspecting component inputs and derived state. Converting NgOnChanges setters into computed() signals removes manual subscriptions and guarantees SSR-safe rendering.',
    toolUsed: 'Analyzed 4 Angular components',
    text: 'Replace mutable @Input() setters with `input.required<T>()` and derive view state via `computed()`. Your template stays zone-free and updates only affected bindings.',
    citations: ['angular-signals.md', 'ssr-guidelines.md'],
  },
  ssr: {
    thinking:
      'Checking browser-global references (window, document, localStorage) across standalone components and services.',
    toolUsed: 'Scanned 12 workspace files',
    text: 'All 12 components passed SSR safety checks. Move any DOM measurement into `afterNextRender()` and inject `DOCUMENT` instead of reading `window.document` directly.',
    citations: ['ssr-safety.md', 'hydration.md'],
  },
  default: {
    thinking:
      'Reviewing workspace architecture, design tokens and Angular 22 standalone conventions before drafting a concise recommendation.',
    toolUsed: 'Searched Neural Angular docs · 3 sources',
    text: 'Here is a clean standalone approach: isolate workflow state in a pure Signal store, bind UI primitives to `--n-*` tokens, and keep router/API calls in the host via DI contracts.',
    citations: ['blocks-guide.md', 'state-patterns.md'],
  },
};

@Injectable()
export class AiChatStore {
  readonly models = ['Gemini 2.5 Pro', 'Gemini 2.5 Flash', 'Claude Sonnet 4'] as const;
  readonly selectedModel = signal<(typeof this.models)[number]>('Gemini 2.5 Pro');
  readonly draft = signal('');
  readonly streaming = signal(false);
  readonly expandedThinkingId = signal<string | null>('m2');
  readonly messages = signal<readonly ChatMessage[]>([
    {
      id: 'm1',
      role: 'user',
      text: 'How should I structure SSR-safe state for an Angular 22 block?',
    },
    {
      id: 'm2',
      role: 'assistant',
      thinking:
        'Evaluating Angular 22 Signals, DI boundaries, and hydration determinism across standalone components.',
      toolUsed: 'Searched Neural Angular docs · 2 sources',
      text: 'Keep workflow state in a pure TypeScript Signal controller or reducer, avoid touching window/document during render, and pass external APIs through an InjectionToken gateway.',
      citations: ['state.md', 'blocks-documentation'],
      tokens: 148,
    },
  ]);

  readonly totalTokens = computed(() =>
    this.messages().reduce((sum, m) => sum + (m.tokens ?? 24), 0),
  );

  toggleThinking(id: string) {
    this.expandedThinkingId.update((cur) => (cur === id ? null : id));
  }

  toggleLike(id: string) {
    this.messages.update((list) =>
      list.map((m) => (m.id === id ? { ...m, liked: !m.liked } : m)),
    );
  }

  clear() {
    this.messages.set([]);
    this.draft.set('');
  }

  send(promptText?: string) {
    const content = (promptText ?? this.draft()).trim();
    if (!content || this.streaming()) return;

    const userMsg: ChatMessage = {
      id: 'u-' + Date.now(),
      role: 'user',
      text: content,
      tokens: Math.max(12, Math.round(content.length / 3.5)),
    };
    this.messages.update((list) => [...list, userMsg]);
    this.draft.set('');
    this.streaming.set(true);

    const lower = content.toLowerCase();
    const reply = lower.includes('signal')
      ? CANNED_REPLIES['signals']
      : lower.includes('ssr')
        ? CANNED_REPLIES['ssr']
        : CANNED_REPLIES['default'];

    const assistantId = 'a-' + (Date.now() + 1);
    setTimeout(() => {
      this.messages.update((list) => [
        ...list,
        {
          id: assistantId,
          role: 'assistant',
          thinking: reply.thinking,
          toolUsed: reply.toolUsed,
          text: reply.text,
          citations: reply.citations,
          tokens: 164,
        },
      ]);
      this.expandedThinkingId.set(assistantId);
      this.streaming.set(false);
    }, 450);
  }
}
