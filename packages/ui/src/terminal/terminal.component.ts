import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Subscription } from 'rxjs';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NTerminalService } from './terminal.service.js';

/** Command of an `n-terminal` and its response. */
export interface NTerminalEntry {
  command: string;
  response: string;
}

/**
 * Console that sends commands and shows responses. Connect it with
 * `NTerminalService`.
 */
@Component({
  selector: 'n-terminal',
  standalone: true,
  template: `
    <div class="n-terminal" data-n-theme="dark" (click)="onPress()">
      <div class="n-terminal__bar" aria-hidden="true">
        <span class="n-terminal__dot n-terminal__dot--red"></span>
        <span class="n-terminal__dot n-terminal__dot--amber"></span>
        <span class="n-terminal__dot n-terminal__dot--green"></span>
        <span class="n-terminal__title">{{ title() }}</span>
      </div>

      <div #outputBox class="n-terminal__screen" role="log" aria-live="polite">
        @if (welcomeMessage()) {
          <div class="n-terminal__welcome">{{ welcomeMessage() }}</div>
        }

        @for (entry of entries(); track $index) {
          <div class="n-terminal__entry">
            <div class="n-terminal__line">
              <span class="n-terminal__prompt">{{ prompt() }}</span>
              <span class="n-terminal__cmd">{{ entry.command }}</span>
            </div>
            @if (entry.response) {
              <div class="n-terminal__response">{{ entry.response }}</div>
            }
          </div>
        }

        <div class="n-terminal__input-row">
          <span class="n-terminal__prompt">{{ prompt() }}</span>
          <input
            #cmdInput
            type="text"
            class="n-terminal__input"
            [value]="draft()"
            [attr.aria-label]="ariaLabel()"
            autocomplete="off"
            spellcheck="false"
            (input)="draft.set(cmdInput.value)"
            (keydown)="onKeyDown($event)"
          />
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      /* Commands read from left to right in every language. */
      .n-terminal {
        direction: ltr;
        overflow: hidden;
        border: 1px solid var(--n-border-2);
        border-radius: var(--n-radius-lg);
        background: var(--n-bg-canvas);
        color: var(--n-text-1);
        font-family: var(--n-font-mono);
        font-size: 12.5px;
        line-height: 1.6;
        box-shadow: var(--n-elevation-3);
      }

      .n-terminal__bar {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 10px 14px;
        border-bottom: 1px solid var(--n-border-1);
        background: rgba(255, 255, 255, 0.03);
      }

      .n-terminal__dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
      }

      .n-terminal__dot--red {
        background: #ef4444;
      }

      .n-terminal__dot--amber {
        background: #f59e0b;
      }

      .n-terminal__dot--green {
        background: #22c55e;
      }

      .n-terminal__title {
        margin-inline-start: 8px;
        color: var(--n-text-3);
        font-size: 11.5px;
      }

      .n-terminal__screen {
        box-sizing: content-box;
        min-height: 170px;
        max-height: 300px;
        overflow-y: auto;
        padding: 14px 16px;
        cursor: text;
      }

      .n-terminal__welcome {
        margin-bottom: 10px;
        color: var(--n-text-2);
      }

      .n-terminal__entry {
        margin-bottom: 8px;
      }

      .n-terminal__line,
      .n-terminal__input-row {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }

      .n-terminal__prompt {
        color: var(--n-color-primary-bright);
        font-weight: 600;
        flex: 0 0 auto;
      }

      .n-terminal__cmd {
        min-width: 0;
        overflow-wrap: anywhere;
        white-space: pre-wrap;
        color: var(--n-text-1);
      }

      .n-terminal__response {
        margin-top: 2px;
        color: var(--n-color-success);
        overflow-wrap: anywhere;
        white-space: pre-wrap;
      }

      .n-terminal__input {
        flex: 1;
        min-width: 0;
        height: auto !important;
        padding: 0 !important;
        border: 0 !important;
        border-radius: 0 !important;
        background: transparent !important;
        color: var(--n-text-1);
        font: inherit;
        outline: none !important;
        box-shadow: none !important;
      }
    `,
  ],
})
export class NTerminal implements OnInit, OnDestroy {
  protected readonly t = injectNeuralMessages();
  /** Initial banner printed at the top of the console. */
  readonly welcomeMessage = input<string>(this.t.terminalWelcome);
  /** Prefix rendered before every command line. */
  readonly prompt = input<string>('neural@edge:~$');
  /** Window header title bar label. */
  readonly title = input<string>('neural-cli');
  /** Accessible name for screen readers. */
  readonly ariaLabel = input<string>(this.t.terminalInput);
  /** Commands and responses to show at the start. Read once. */
  readonly initialEntries = input<readonly NTerminalEntry[]>([]);

  /** Emitted directly whenever the user submits a command. */
  readonly command = output<string>();

  protected readonly entries = signal<NTerminalEntry[]>([]);
  protected readonly draft = signal('');

  private readonly cmdInput =
    viewChild<ElementRef<HTMLInputElement>>('cmdInput');
  private readonly outputBox = viewChild<ElementRef<HTMLElement>>('outputBox');
  private readonly terminalService = inject(NTerminalService);
  private readonly subs = new Subscription();
  private readonly injector = inject(Injector);
  /** Commands sent, also those that "clear" removed from the screen. */
  private history: string[] = [];
  private historyIndex = -1;

  ngOnInit(): void {
    if (this.initialEntries().length > 0) {
      this.entries.set([...this.initialEntries()]);
      this.history = this.initialEntries().map(({ command }) => command);
    }

    this.subs.add(
      this.terminalService.responseHandler.subscribe((response) => {
        this.entries.update((list) => {
          if (list.length === 0) {
            return [{ command: '', response }];
          }
          const copy = [...list];
          copy[copy.length - 1] = { ...copy[copy.length - 1], response };
          return copy;
        });
        this.scrollBottom();
      }),
    );
  }

  /** Moves the focus to the command field. */
  focusInput(): void {
    this.cmdInput()?.nativeElement.focus();
  }

  /** A click writes in the console, unless it ends a text selection. */
  protected onPress(): void {
    const host = this.outputBox()?.nativeElement;
    if (host?.ownerDocument.getSelection()?.isCollapsed !== false) {
      this.focusInput();
    }
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (event.isComposing) {
      return;
    }
    if (event.key.toLowerCase() === 'l' && event.ctrlKey && !event.altKey) {
      event.preventDefault();
      this.entries.set([]);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const cmd = this.draft().trim();
      if (!cmd) return;
      if (this.history.at(-1) !== cmd) {
        this.history.push(cmd);
      }

      if (cmd === 'clear') {
        this.entries.set([]);
        this.draft.set('');
        this.historyIndex = -1;
        return;
      }

      this.entries.update((list) => [...list, { command: cmd, response: '' }]);
      this.draft.set('');
      this.historyIndex = -1;
      this.command.emit(cmd);
      this.terminalService.sendCommand(cmd);
      this.scrollBottom();
      return;
    }

    if (event.key === 'ArrowUp') {
      const list = this.history;
      if (list.length === 0) return;
      event.preventDefault();
      this.historyIndex =
        this.historyIndex < 0
          ? list.length - 1
          : Math.max(0, this.historyIndex - 1);
      this.recall(list[this.historyIndex] ?? '');
    } else if (event.key === 'ArrowDown') {
      const list = this.history;
      if (this.historyIndex < 0) return;
      event.preventDefault();
      if (this.historyIndex >= list.length - 1) {
        this.historyIndex = -1;
        this.draft.set('');
      } else {
        this.historyIndex += 1;
        this.recall(list[this.historyIndex] ?? '');
      }
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  /** Puts a past command in the field, with the caret at its end. */
  private recall(command: string): void {
    this.draft.set(command);
    afterNextRender(
      () => {
        const field = this.cmdInput()?.nativeElement;
        field?.setSelectionRange(command.length, command.length);
      },
      { injector: this.injector },
    );
  }

  /** The new lines are not on the page until the next render. */
  private scrollBottom(): void {
    afterNextRender(
      () => {
        const box = this.outputBox()?.nativeElement;
        if (box) {
          box.scrollTop = box.scrollHeight;
        }
      },
      { injector: this.injector },
    );
  }
}
