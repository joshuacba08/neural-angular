import { computed, linkedSignal, signal, type Signal } from '@angular/core';
import type { NIconName } from '@neuralangular/angular-ui';

export type VoiceMode = 'fast' | 'deep-think' | 'web-search';
export type VoicePhase = 'idle' | 'listening' | 'processing';

/**
 * Listens to the microphone and returns the text. `stop` is aborted when the
 * person stops: finish the transcript then. Reject if there is no permission.
 */
export type Dictation = (stop: AbortSignal) => Promise<string>;

export interface ContextAttachment {
  readonly id: string;
  readonly name: string;
  readonly icon: NIconName;
  readonly tokens: number;
  readonly active: boolean;
}

export interface VoiceSubmission {
  readonly prompt: string;
  readonly mode: VoiceMode;
  /** Ids of the attachments that are on. */
  readonly attachments: readonly string[];
  readonly viaVoice: boolean;
}

export class VoiceSessionMachine {
  private readonly phaseState = signal<VoicePhase>('idle');
  private readonly modeState = signal<VoiceMode>('fast');
  private readonly promptState = signal('');
  private readonly viaVoiceState = signal(false);
  private readonly errorState = signal('');
  private readonly attachmentsState = linkedSignal(() => this.files());
  private session: AbortController | null = null;

  readonly phase = this.phaseState.asReadonly();
  readonly mode = this.modeState.asReadonly();
  readonly prompt = this.promptState.asReadonly();
  readonly viaVoice = this.viaVoiceState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly attachments = this.attachmentsState.asReadonly();

  readonly activeAttachments = computed(() =>
    this.attachments().filter((item) => item.active),
  );
  /** About four characters for each token. */
  readonly estimatedTokens = computed(
    () =>
      this.activeAttachments().reduce((sum, item) => sum + item.tokens, 0) +
      Math.ceil(this.prompt().trim().length / 4),
  );
  readonly canSubmit = computed(
    () => this.prompt().trim().length > 0 && this.phase() === 'idle',
  );

  constructor(private readonly files: Signal<readonly ContextAttachment[]>) {}

  setMode(mode: VoiceMode) {
    this.modeState.set(mode);
  }

  setPrompt(value: string) {
    this.promptState.set(value);
    if (!value.trim()) this.viaVoiceState.set(false);
  }

  toggleAttachment(id: string) {
    this.attachmentsState.update((list) =>
      list.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item,
      ),
    );
  }

  /** Adds the dictated text after what is already written. */
  async listen(dictate: Dictation) {
    if (this.phase() !== 'idle') return;
    const session = new AbortController();
    this.session = session;
    this.errorState.set('');
    this.phaseState.set('listening');
    try {
      const text = (await dictate(session.signal)).trim();
      if (this.session !== session) return;
      if (text) {
        const written = this.prompt().trim();
        this.promptState.set(written ? `${written} ${text}` : text);
        this.viaVoiceState.set(true);
      }
    } catch {
      if (this.session !== session) return;
      this.errorState.set('Could not use the microphone. Check its permission.');
    }
    this.session = null;
    this.phaseState.set('idle');
  }

  /** Stops listening and waits for the transcript. */
  stop() {
    if (this.phase() !== 'listening') return;
    this.phaseState.set('processing');
    this.session?.abort();
  }

  /** Stops listening and forgets the transcript. */
  cancel() {
    const session = this.session;
    this.session = null;
    session?.abort();
    this.phaseState.set('idle');
  }

  submit(): VoiceSubmission | null {
    if (!this.canSubmit()) return null;
    const submission: VoiceSubmission = {
      prompt: this.prompt().trim(),
      mode: this.mode(),
      attachments: this.activeAttachments().map((item) => item.id),
      viaVoice: this.viaVoice(),
    };
    this.setPrompt('');
    return submission;
  }
}
