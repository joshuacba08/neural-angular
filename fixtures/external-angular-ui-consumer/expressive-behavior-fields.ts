import { Component, computed, inject, signal } from '@angular/core';
import {
  NButton,
  NButtonGroup,
  NExpressiveMorphDirective,
  NFloatingToolbar,
  NMorphLoader,
  NEURAL_SPRING_PRESETS,
  NShape,
  NWavyProgress,
  NeuralThemeService,
  generateNeuralSpringLinear,
} from '@neuralangular/angular-ui';

/** End-to-end coverage for Neural Expressive primitives, directive, and spring physics. */
@Component({
  selector: 'app-expressive-behavior-fields',
  imports: [
    NButton,
    NButtonGroup,
    NExpressiveMorphDirective,
    NFloatingToolbar,
    NMorphLoader,
    NShape,
    NWavyProgress,
  ],
  template: `
    <section aria-label="Expressive behavior">
      <div class="expressive-motion-controls">
        <n-button
          type="button"
          [expressive]="true"
          [selected]="theme.motionScheme() === 'expressive'"
          (click)="toggleMotion()"
        >
          Toggle expressive motion
        </n-button>
        <output aria-label="Active motion scheme">{{ theme.motionScheme() }}</output>
      </div>

      <n-button-group variant="connected" ariaLabel="Expressive modes">
        <n-button
          variant="primary"
          [expressive]="true"
          [selected]="selectedMode() === 'spatial'"
          (click)="selectedMode.set('spatial')"
        >
          Spatial mode
        </n-button>
        <n-button
          variant="secondary"
          [expressive]="true"
          [selected]="selectedMode() === 'effects'"
          (click)="selectedMode.set('effects')"
        >
          Effects mode
        </n-button>
      </n-button-group>

      <button
        type="button"
        nExpressiveMorph
        [nExpressiveSelected]="morphPinned()"
        (click)="morphPinned.set(!morphPinned())"
      >
        Pin morph
      </button>

      <button
        type="button"
        nExpressiveMorph
        [nExpressiveMorphDisabled]="true"
        data-testid="disabled-morph"
      >
        Static morph
      </button>

      <n-shape
        shape="clover"
        size="lg"
        tone="gemini"
        [interactive]="true"
        [decorative]="false"
        label="AI emblem"
        data-testid="expressive-shape"
      >
        <span>AI</span>
      </n-shape>

      <n-shape
        shape="starburst"
        [customSize]="64"
        tone="primary"
        data-testid="custom-size-shape"
      />

      <n-morph-loader size="md" [contained]="true" label="Generating tokens" />
      <n-morph-loader size="sm" [contained]="false" data-testid="decorative-loader" />

      <n-wavy-progress
        [value]="progress()"
        tone="gemini"
        size="md"
        label="Expressive build"
      />
      <n-wavy-progress
        [indeterminate]="true"
        tone="primary"
        size="sm"
        label="Streaming response"
      />
      <button type="button" (click)="progress.set(140)">Overfill progress</button>
      <button type="button" (click)="progress.set(-20)">Reset underflow</button>

      <n-floating-toolbar tone="vibrant" ariaLabel="Expressive dock">
        <button type="button" nExpressiveMorph>Dock action</button>
      </n-floating-toolbar>

      <output aria-label="Spring curve summary">{{ springSummary() }}</output>
    </section>
  `,
})
export class ExpressiveBehaviorFields {
  protected readonly theme = inject(NeuralThemeService);
  protected readonly selectedMode = signal<'spatial' | 'effects'>('spatial');
  protected readonly morphPinned = signal(false);
  protected readonly progress = signal(64);
  protected readonly springSummary = computed(() => {
    const curve = generateNeuralSpringLinear(NEURAL_SPRING_PRESETS.expressiveFast);
    const peak = Math.max(...curve.points);
    return `${curve.durationMs}ms:${peak.toFixed(3)}:${curve.easing.startsWith('linear(0,')}`;
  });

  protected toggleMotion(): void {
    this.theme.setMotionScheme(
      this.theme.motionScheme() === 'expressive' ? 'standard' : 'expressive',
    );
  }
}
