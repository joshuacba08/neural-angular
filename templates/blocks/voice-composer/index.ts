import { DecimalPipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
} from '@angular/core';
import {
  NButton,
  NCard,
  NIcon,
  NInput,
  NMessage,
  NSelectButton,
} from '@neuralangular/angular-ui';
import {
  VoiceSessionMachine,
  type ContextAttachment,
  type Dictation,
  type VoiceMode,
  type VoiceSubmission,
} from './voice-composer.machine';
export * from './voice-composer.machine';

@Component({
  selector: 'n-voice-composer',
  imports: [
    DecimalPipe,
    NButton,
    NCard,
    NIcon,
    NInput,
    NMessage,
    NSelectButton,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    .voice-stage {
      position: relative;
      display: flex;
      align-items: center;
      gap: 18px;
      padding: 18px 20px;
      margin-bottom: 16px;
      border-radius: 16px;
      border: 1px solid var(--n-border-1);
      background:
        radial-gradient(
          120% 100% at 15% 0%,
          color-mix(in srgb, var(--n-color-primary) 14%, transparent),
          transparent 60%
        ),
        color-mix(in srgb, var(--n-text-1) 2.5%, transparent);
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .voice-stage.listening {
      border-color: var(--n-color-primary);
      box-shadow: 0 0 0 3px
        color-mix(in srgb, var(--n-color-primary) 16%, transparent);
    }
    .mic-trigger {
      flex-shrink: 0;
      width: 54px;
      height: 54px;
      border-radius: 999px;
      border: 1px solid color-mix(in srgb, var(--n-color-primary) 45%, transparent);
      background: var(--n-color-primary);
      color: var(--n-color-primary-contrast, #ffffff);
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: transform 0.16s ease, filter 0.16s ease;
    }
    .mic-trigger:hover {
      transform: scale(1.04);
      filter: brightness(1.06);
    }
    .mic-trigger:focus-visible,
    .attach-chip:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 2px;
    }
    .mic-trigger[aria-disabled] {
      opacity: 0.6;
      cursor: progress;
    }
    .listening .mic-trigger {
      background: var(--n-color-danger, #ef4444);
      border-color: transparent;
    }
    .waveform {
      display: flex;
      align-items: center;
      gap: 4px;
      height: 36px;
      min-width: 112px;
    }
    .wave-bar {
      width: 4px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--n-text-2) 38%, transparent);
      transition: height 0.2s ease, background-color 0.2s ease;
    }
    .voice-stage.listening .wave-bar {
      background: var(--n-color-primary);
      animation: voicePulse 0.9s ease-in-out infinite alternate;
    }
    @keyframes voicePulse {
      from {
        transform: scaleY(0.45);
        opacity: 0.65;
      }
      to {
        transform: scaleY(1.1);
        opacity: 1;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .voice-stage.listening .wave-bar {
        animation: none;
      }
    }
    @container (max-width: 470px) {
      .waveform {
        display: none;
      }
    }
    .stage-copy {
      flex: 1;
      min-width: 0;
    }
    .stage-title {
      margin: 0 0 4px;
      font-size: 14px;
      font-weight: 600;
      color: var(--n-text-1);
    }
    .attach-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .attach-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .attach-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: var(--n-touch-target, 30px);
      padding: 6px 11px;
      border-radius: 999px;
      border: 1px solid var(--n-border-1);
      background: transparent;
      color: var(--n-text-2);
      font: inherit;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease,
        color 0.15s ease;
    }
    .attach-chip[aria-pressed='true'] {
      border-color: color-mix(in srgb, var(--n-color-primary) 50%, transparent);
      background: color-mix(in srgb, var(--n-color-primary) 11%, transparent);
      color: var(--n-text-1);
    }
    :host-context([data-n-theme='light']) .voice-stage {
      background:
        radial-gradient(
          120% 100% at 15% 0%,
          color-mix(in srgb, var(--n-color-primary) 10%, transparent),
          transparent 60%
        ),
        #f8fafc;
    }
  `,
  templateUrl: './voice-composer.html',
})
export class VoiceComposer {
  /** Your speech to text. It opens the microphone and returns what was said. */
  readonly dictate = input.required<Dictation>();
  readonly attachments = input<readonly ContextAttachment[]>([]);
  readonly submitted = output<VoiceSubmission>();
  readonly machine = new VoiceSessionMachine(this.attachments);

  readonly modes: readonly { id: VoiceMode; label: string }[] = [
    { id: 'fast', label: 'Fast' },
    { id: 'deep-think', label: 'Deep think' },
    { id: 'web-search', label: 'Web search' },
  ];
  readonly currentMode = computed(() =>
    this.modes.find((mode) => mode.id === this.machine.mode()),
  );
  readonly waveform = [26, 48, 72, 40, 86, 60, 92, 54, 78, 36, 66, 44];

  constructor() {
    // Turns off the microphone if the block goes away.
    inject(DestroyRef).onDestroy(() => this.machine.cancel());
  }

  toggleMic() {
    if (this.machine.phase() === 'listening') this.machine.stop();
    else void this.machine.listen(this.dictate());
  }

  send() {
    const submission = this.machine.submit();
    if (submission) this.submitted.emit(submission);
  }
}
