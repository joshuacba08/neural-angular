import { Component, inject, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NInput,
} from '@neuralangular/angular-ui';
import {
  VoiceSessionMachine,
  type VoiceMode,
  type VoiceSubmission,
} from './voice-composer.machine';
export * from './voice-composer.machine';

@Component({
  selector: 'n-voice-composer',
  imports: [NBadge, NButton, NCard, NIcon, NInput],
  providers: [VoiceSessionMachine],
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
    .mic-trigger.listening {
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
    .stage-sub {
      margin: 0;
      font-size: 12.5px;
      color: var(--n-text-2);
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
    .attach-chip.active {
      border-color: color-mix(in srgb, var(--n-color-primary) 50%, transparent);
      background: color-mix(in srgb, var(--n-color-primary) 11%, transparent);
      color: var(--n-text-1);
    }
    .composer-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .composer-bar n-input {
      flex: 1;
      min-width: 210px;
      margin-bottom: 0;
    }
    .receipt {
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-text-1) 2.5%, transparent);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 12.5px;
      color: var(--n-text-2);
    }
    .receipt strong {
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
  readonly submitted = output<VoiceSubmission>();
  readonly machine = inject(VoiceSessionMachine);

  readonly modes: readonly { id: VoiceMode; label: string }[] = [
    { id: 'fast', label: 'Fast' },
    { id: 'deep-think', label: 'Deep Think' },
    { id: 'web-search', label: 'Web Search' },
  ];

  send() {
    const result = this.machine.submit();
    if (result) this.submitted.emit(result);
  }
}
