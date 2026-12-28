import { computed, linkedSignal, signal, type Signal } from '@angular/core';

export interface ChatMessage {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly text: string;
  /** Model that wrote the answer. */
  readonly model?: string;
  readonly thinking?: string;
  readonly toolUsed?: string;
  readonly citations?: readonly string[];
  readonly tokens?: number;
  readonly liked?: boolean;
}

export type ChatReply = Omit<ChatMessage, 'id' | 'role' | 'model' | 'liked'>;

export interface ChatRequest {
  readonly model: string;
  readonly prompt: string;
  /** The conversation, with the new prompt at the end. */
  readonly messages: readonly ChatMessage[];
  /** Aborted when the person stops the answer or starts a new chat. */
  readonly signal: AbortSignal;
}

export type ChatResponder = (request: ChatRequest) => Promise<ChatReply>;

export class AiChatStore {
  private readonly messagesState = linkedSignal(() => this.initial());
  private readonly modelState = linkedSignal(() => this.models()[0] ?? '');
  private readonly draftState = signal('');
  private readonly expandedState = signal<ReadonlySet<string>>(new Set());
  private readonly errorState = signal('');
  private readonly request = signal<AbortController | null>(null);
  private nextId = 0;

  readonly messages = this.messagesState.asReadonly();
  readonly selectedModel = this.modelState.asReadonly();
  readonly draft = this.draftState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly pending = computed(() => this.request() !== null);
  readonly totalTokens = computed(() =>
    this.messages().reduce((sum, message) => sum + (message.tokens ?? 0), 0),
  );

  constructor(
    private readonly models: Signal<readonly string[]>,
    private readonly initial: Signal<readonly ChatMessage[]>,
  ) {}

  selectModel(model: string) {
    this.modelState.set(model);
  }

  write(draft: string) {
    this.draftState.set(draft);
  }

  isExpanded(id: string) {
    return this.expandedState().has(id);
  }

  toggleThinking(id: string) {
    const next = new Set(this.expandedState());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.expandedState.set(next);
  }

  toggleLike(id: string) {
    this.messagesState.update((list) =>
      list.map((message) =>
        message.id === id ? { ...message, liked: !message.liked } : message,
      ),
    );
  }

  stop() {
    this.request()?.abort();
    this.request.set(null);
  }

  clear() {
    this.stop();
    this.messagesState.set([]);
    this.draftState.set('');
    this.errorState.set('');
  }

  /** Adds the prompt to the conversation. Returns false if there is no text. */
  async send(prompt: string, respond: ChatResponder) {
    const text = prompt.trim();
    if (!text || this.pending()) return false;
    this.add({ role: 'user', text });
    this.draftState.set('');
    await this.ask(text, respond);
    return true;
  }

  /** Asks again for the last prompt, after an error. */
  async retry(respond: ChatResponder) {
    const last = this.messages().at(-1);
    if (last?.role === 'user' && !this.pending())
      await this.ask(last.text, respond);
  }

  private async ask(prompt: string, respond: ChatResponder) {
    const controller = new AbortController();
    const model = this.selectedModel();
    this.request.set(controller);
    this.errorState.set('');
    try {
      const reply = await respond({
        model,
        prompt,
        messages: this.messages(),
        signal: controller.signal,
      });
      // The person can stop the answer while it is on its way.
      if (!controller.signal.aborted)
        this.add({ ...reply, role: 'assistant', model });
    } catch {
      if (!controller.signal.aborted)
        this.errorState.set('The answer did not arrive.');
    } finally {
      if (this.request() === controller) this.request.set(null);
    }
  }

  private add(message: Omit<ChatMessage, 'id'>) {
    const id = `local-${this.nextId++}`;
    this.messagesState.update((list) => [...list, { ...message, id }]);
  }
}
