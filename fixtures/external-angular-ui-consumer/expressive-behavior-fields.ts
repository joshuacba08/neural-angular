import { Component, computed, inject, signal } from '@angular/core';
import {
  NButton,
  NButtonGroup,
  NExpressiveMorphDirective,
  NFabMenu,
  type NFabMenuItem,
  NFloatingToolbar,
  NMotionScopeDirective,
  NMorphLoader,
  NEURAL_MOTION_SCHEMES,
  NEURAL_SPRING_PRESETS,
  NShape,
  NWavyProgress,
  NeuralThemeService,
  createNeuralSpring2D,
  generateNeuralSpringLinear,
} from '@neuralangular/angular-ui';

/** End-to-end coverage for Neural Expressive primitives, directive, and spring physics. */
@Component({
  selector: 'app-expressive-behavior-fields',
  imports: [
    NButton,
    NButtonGroup,
    NExpressiveMorphDirective,
    NFabMenu,
    NFloatingToolbar,
    NMotionScopeDirective,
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

      <a href="#pinned" nExpressiveMorph [nExpressiveSelected]="true">Pinned link</a>
      <n-button href="#current" [selected]="true">Current page</n-button>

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
        showValue
      />
      <n-wavy-progress [value]="3" [max]="8" />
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
        <n-button [disabled]="dockLocked()">Dock lock</n-button>
        <n-button (click)="dockExtra.set(true)">Dock more</n-button>
        @if (dockExtra()) {
          <n-button>Dock extra</n-button>
        }
      </n-floating-toolbar>
      <button type="button" (click)="dockLocked.set(false)">Unlock dock</button>

      <n-floating-toolbar orientation="vertical" ariaLabel="Zoom dock">
        <button type="button">Zoom in</button>
        <button type="button">Zoom out</button>
      </n-floating-toolbar>

      <n-floating-toolbar ariaLabel="Search dock">
        <button type="button">Find</button>
        <input aria-label="Find text" value="ab" />
      </n-floating-toolbar>

      <div style="width: 220px">
        <n-floating-toolbar ariaLabel="Narrow dock">
          <n-button>First long action</n-button>
          <n-button>Second long action</n-button>
        </n-floating-toolbar>
        <n-button-group ariaLabel="Full group" fullWidth>
          <n-button variant="secondary">A</n-button>
          <n-button variant="secondary">Longer</n-button>
        </n-button-group>
      </div>

      <div [nMotionScope]="schemes.extraStiff" data-testid="motion-scope-stiff">
        <n-fab-menu
          [items]="fabItems"
          tone="vibrant"
          ariaLabel="Create actions"
          (itemSelect)="lastFabItem.set($event.id)"
        />
      </div>
      <div [nMotionScope]="schemes.lowStiffness" data-testid="motion-scope-soft"></div>
      <output aria-label="Selected FAB item">{{ lastFabItem() }}</output>

      <button type="button" (click)="orb.setTarget(120, 48)">Move spring orb</button>
      <output aria-label="Spring orb position">{{ orbPos() }}</output>

      <output aria-label="Spring curve summary">{{ springSummary() }}</output>
    </section>
  `,
})
export class ExpressiveBehaviorFields {
  protected readonly theme = inject(NeuralThemeService);
  protected readonly schemes = NEURAL_MOTION_SCHEMES;
  protected readonly fabItems: readonly NFabMenuItem[] = [
    { id: 'doc', label: 'Document', icon: 'file-text' },
    { id: 'msg', label: 'Message', icon: 'message-square' },
    { id: 'folder', label: 'Folder', icon: 'folder' },
  ];
  protected readonly lastFabItem = signal('none');
  protected readonly orb = createNeuralSpring2D(
    { x: 0, y: 0 },
    { stiffness: 500, dampingRatio: 0.7 },
  );
  protected readonly orbPos = computed(
    () => `${Math.round(this.orb.x())},${Math.round(this.orb.y())}`,
  );
  protected readonly selectedMode = signal<'spatial' | 'effects'>('spatial');
  protected readonly morphPinned = signal(false);
  protected readonly dockLocked = signal(true);
  protected readonly dockExtra = signal(false);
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
