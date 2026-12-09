import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NButton, NColorPicker, NKnob } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-color-and-knob-fields',
  imports: [NButton, NColorPicker, NKnob, ReactiveFormsModule],
  template: `
    <section aria-label="Accent settings">
      <n-color-picker
        [formControl]="accent"
        (valueChange)="accentEdits.set(accentEdits() + 1)"
        (change)="lastColor.set($event); accentChanges.set(accentChanges() + 1)"
      />
      <output aria-label="Accent value">{{ accent.value ?? '(null)' }}</output>
      <output aria-label="Accent touched">{{ accent.touched }}</output>
      <output aria-label="Accent edits">{{ accentEdits() }}</output>
      <output aria-label="Accent changes">{{ accentChanges() }}</output>
      <output aria-label="Color from change">{{ lastColor() }}</output>
      <n-button (click)="accent.setValue('#4285f4')">Write accent</n-button>
      <n-button (click)="accent.reset()">Reset accent</n-button>
      <n-button (click)="accent.disable()">Disable accent</n-button>
      <n-button (click)="accent.enable()">Enable accent</n-button>
    </section>
    <section aria-label="Standalone accent">
      <n-color-picker
        [(value)]="standaloneColor"
        (change)="standaloneColorEvent.set($event)"
      />
      <output aria-label="Standalone color value">{{
        standaloneColor()
      }}</output>
      <output aria-label="Standalone color change">{{
        standaloneColorEvent()
      }}</output>
    </section>

    <form [formGroup]="settings" aria-label="Gain settings">
      <n-knob
        label="Gain"
        [min]="10"
        [max]="80"
        formControlName="gain"
        (valueChange)="gainEdits.set(gainEdits() + 1)"
        (change)="lastGain.set($event)"
      />
      <output aria-label="Gain value">{{ gain.value ?? '(null)' }}</output>
      <output aria-label="Gain touched">{{ gain.touched }}</output>
      <output aria-label="Gain edits">{{ gainEdits() }}</output>
      <output aria-label="Gain from change">{{ lastGain() }}</output>
      <n-button (click)="gain.setValue(99)">Write gain</n-button>
      <n-button (click)="gain.reset()">Reset gain</n-button>
      <n-button (click)="gain.disable()">Disable gain</n-button>
      <n-button (click)="gain.enable()">Enable gain</n-button>
    </form>
    <n-knob
      label="Standalone gain"
      [(value)]="standaloneGain"
      (change)="standaloneGainEvent.set($event)"
    />
    <output aria-label="Standalone gain value">{{ standaloneGain() }}</output>
    <output aria-label="Standalone gain change">{{
      standaloneGainEvent()
    }}</output>
  `,
})
export class ColorAndKnobFields {
  protected readonly accent = new FormControl('34A853', { updateOn: 'blur' });
  protected readonly accentEdits = signal(0);
  protected readonly accentChanges = signal(0);
  protected readonly lastColor = signal('');
  protected readonly standaloneColor = signal('7B5CF6');
  protected readonly standaloneColorEvent = signal('');

  protected readonly gain = new FormControl(30, { updateOn: 'blur' });
  protected readonly settings = new FormGroup({ gain: this.gain });
  protected readonly gainEdits = signal(0);
  protected readonly lastGain = signal<number | null>(null);
  protected readonly standaloneGain = signal(15);
  protected readonly standaloneGainEvent = signal<number | null>(null);
}
