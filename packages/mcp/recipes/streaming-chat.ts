import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import {
  NButton,
  NChat,
  NPromptInput,
  type NAIMessage,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'app-streaming-chat',
  imports: [NButton, NChat, NPromptInput],
  template: `
    <n-chat
      [messages]="messages()"
      [loading]="waiting()"
      emptyTitle="Ask something"
      emptyDescription="Answers appear here as they are written."
    />
    @if (error()) {
      <p role="alert">{{ error() }}</p>
    }
    <n-prompt-input
      label="Message"
      placeholder="Write a message"
      [value]="draft()"
      [loading]="busy()"
      (valueChange)="draft.set($event)"
      (submitted)="send($event)"
    />
    @if (busy()) {
      <n-button variant="outline" (click)="stop()">Stop</n-button>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StreamingChat {
  protected readonly messages = signal<readonly NAIMessage[]>([]);
  protected readonly draft = signal('');
  protected readonly busy = signal(false);
  /** True until the first words of the answer arrive. */
  protected readonly waiting = signal(false);
  protected readonly error = signal('');
  private request?: AbortController;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected async send(text: string): Promise<void> {
    const content = text.trim();
    if (!content || this.busy()) return;
    this.messages.update((messages) => [
      ...messages,
      { id: crypto.randomUUID(), role: 'user', content },
    ]);
    this.draft.set('');
    this.error.set('');
    this.busy.set(true);
    this.waiting.set(true);
    const request = new AbortController();
    this.request = request;
    const id = crypto.randomUUID();
    try {
      let answer = '';
      for await (const chunk of this.ask(request.signal)) {
        answer += chunk;
        this.waiting.set(false);
        this.showAnswer({
          id,
          role: 'assistant',
          content: answer,
          status: 'streaming',
        });
      }
      if (answer) {
        this.showAnswer({ id, role: 'assistant', content: answer });
      }
    } catch {
      // Stopping the answer also ends the request with an error.
      if (!request.signal.aborted) {
        this.error.set('The answer could not be loaded. Try again.');
      }
    } finally {
      this.busy.set(false);
      this.waiting.set(false);
    }
  }

  protected stop(): void {
    this.request?.abort();
  }

  /** Calls your server, which keeps the model key and streams plain text. */
  private async *ask(signal: AbortSignal): AsyncGenerator<string> {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: this.messages().map(({ role, content }) => ({
          role,
          content,
        })),
      }),
      signal,
    });
    if (!response.ok || !response.body) {
      throw new Error(`The server answered ${response.status}`);
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      yield decoder.decode(value, { stream: true });
    }
  }

  private showAnswer(answer: NAIMessage): void {
    this.messages.update((messages) => [
      ...messages.filter(({ id }) => id !== answer.id),
      answer,
    ]);
  }
}
