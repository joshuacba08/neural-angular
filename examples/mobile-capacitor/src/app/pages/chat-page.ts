import {
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NeuralMobileService } from '@neural/angular-mobile';
import { type NAIMessage, NChat, NPromptInput } from '@neural/angular-ui';

@Component({
  selector: 'app-chat-page',
  imports: [NChat, NPromptInput],
  template: `
    <div #log class="log">
      <n-chat surface="inline" [messages]="messages()" [loading]="loading()" />
    </div>
    <div class="composer">
      <n-prompt-input
        size="md"
        placeholder="Write a message"
        [minRows]="1"
        [maxRows]="4"
        [clearable]="false"
        [loading]="loading()"
        [value]="draft()"
        (valueChange)="draft.set($event)"
        (submitted)="send($event)"
      />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
    }

    .log {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: var(--n-space-4);
    }

    .composer {
      flex: none;
      padding: var(--n-space-2) var(--n-space-3);
    }
  `,
})
export class ChatPage {
  private readonly mobile = inject(NeuralMobileService);
  private readonly log = viewChild.required<ElementRef<HTMLElement>>('log');
  private replyTimer?: ReturnType<typeof setTimeout>;
  private nextId = 1;

  protected readonly draft = signal('');
  protected readonly loading = signal(false);
  protected readonly messages = signal<readonly NAIMessage[]>([
    {
      id: '0',
      role: 'assistant',
      content: 'Hi! This chat runs offline, so my answers are canned.',
    },
  ]);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.replyTimer));

    afterRenderEffect(() => {
      this.messages();
      this.loading();
      // The log shrinks when the keyboard opens: keep the last message visible.
      this.mobile.keyboardOpen();
      const element = this.log().nativeElement;
      element.scrollTop = element.scrollHeight;
    });
  }

  protected send(content: string): void {
    this.mobile.haptic();
    this.append({ role: 'user', content });
    this.draft.set('');
    this.loading.set(true);
    this.replyTimer = setTimeout(() => {
      this.loading.set(false);
      this.append({ role: 'assistant', content: `You said: ${content}` });
    }, 900);
  }

  private append(message: NAIMessage): void {
    this.messages.update((messages) => [
      ...messages,
      { ...message, id: String(this.nextId++) },
    ]);
  }
}
