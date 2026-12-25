import { computed, Injectable, signal } from '@angular/core';
import type { NIconName } from '@neuralangular/angular-ui';

export type VoiceMode = 'fast' | 'deep-think' | 'web-search';
export type VoicePhase = 'idle' | 'listening' | 'processing';

export interface ContextAttachment {
  readonly id: string;
  readonly name: string;
  readonly kind: 'doc' | 'image' | 'code';
  readonly icon: NIconName;
  readonly tokens: number;
  readonly active: boolean;
}

export interface VoiceSubmission {
  readonly prompt: string;
  readonly mode: VoiceMode;
  readonly attachments: readonly string[];
  readonly viaVoice: boolean;
}

const DEFAULT_ATTACHMENTS: readonly ContextAttachment[] = [
  {
    id: 'arch',
    name: 'architecture.md',
    kind: 'doc',
    icon: 'file-text',
    tokens: 1240,
    active: true,
  },
  {
    id: 'spec',
    name: 'dashboard-ui.png',
    kind: 'image',
    icon: 'file-image',
    tokens: 850,
    active: true,
  },
  {
    id: 'tokens',
    name: 'theme-tokens.css',
    kind: 'code',
    icon: 'code',
    tokens: 610,
    active: false,
  },
];

const DICTATION_SAMPLES = [
  'Audit our Angular 22 SSR routes for hydration mismatches and suggest cache headers.',
  'Generate a Signal-based reducer for multi-step checkout with optimistic retries.',
  'Compare token contrast ratios in light mode across our card and table surfaces.',
];

@Injectable()
export class VoiceSessionMachine {
  private sampleIndex = 0;

  readonly phase = signal<VoicePhase>('idle');
  readonly mode = signal<VoiceMode>('deep-think');
  readonly prompt = signal('');
  readonly attachments = signal<readonly ContextAttachment[]>(DEFAULT_ATTACHMENTS);
  readonly viaVoice = signal(false);
  readonly lastSubmission = signal<VoiceSubmission | null>(null);

  readonly waveformHeights = [26, 48, 72, 40, 86, 60, 92, 54, 78, 36, 66, 44];

  readonly activeAttachments = computed(() =>
    this.attachments().filter((item) => item.active),
  );

  readonly estimatedTokens = computed(() => {
    const attachmentTokens = this.activeAttachments().reduce(
      (sum, item) => sum + item.tokens,
      0,
    );
    const promptTokens = Math.ceil(this.prompt().trim().length / 4);
    return attachmentTokens + promptTokens;
  });

  readonly canSubmit = computed(
    () => this.prompt().trim().length > 0 && this.phase() !== 'processing',
  );

  setMode(mode: VoiceMode) {
    this.mode.set(mode);
  }

  setPrompt(value: string) {
    this.prompt.set(value);
    if (this.phase() === 'idle') {
      this.viaVoice.set(false);
    }
  }

  toggleListening() {
    if (this.phase() === 'listening') {
      const sample = DICTATION_SAMPLES[this.sampleIndex % DICTATION_SAMPLES.length];
      this.sampleIndex += 1;
      this.prompt.set(sample);
      this.viaVoice.set(true);
      this.phase.set('idle');
      return;
    }
    this.phase.set('listening');
  }

  toggleAttachment(id: string) {
    this.attachments.update((list) =>
      list.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item,
      ),
    );
  }

  submit(): VoiceSubmission | null {
    const clean = this.prompt().trim();
    if (!clean) return null;
    const submission: VoiceSubmission = {
      prompt: clean,
      mode: this.mode(),
      attachments: this.activeAttachments().map((a) => a.name),
      viaVoice: this.viaVoice(),
    };
    this.lastSubmission.set(submission);
    this.prompt.set('');
    this.viaVoice.set(false);
    this.phase.set('idle');
    return submission;
  }

  reset() {
    this.phase.set('idle');
    this.prompt.set('');
    this.viaVoice.set(false);
    this.lastSubmission.set(null);
  }
}
