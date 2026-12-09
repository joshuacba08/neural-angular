import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  NButton,
  NSelectButton,
  NToggleButton,
} from '@neuralangular/angular-ui';

type Mode = { name: string };

@Component({
  selector: 'app-toggle-and-select-buttons',
  imports: [NButton, NSelectButton, NToggleButton, ReactiveFormsModule],
  template: `
    <section aria-label="Live mode settings">
      <n-toggle-button
        onLabel="Live"
        offLabel="Paused"
        onIcon="play"
        offIcon="pause-circle"
        [formControl]="live"
        (change)="lastToggle.set($event); toggleEdits.set(toggleEdits() + 1)"
      />
      <output aria-label="Live mode value">{{ live.value ?? '(null)' }}</output>
      <output aria-label="Live mode touched">{{ live.touched }}</output>
      <output aria-label="Live mode edits">{{ toggleEdits() }}</output>
      <output aria-label="Live mode change">{{ lastToggle() }}</output>
      <n-button (click)="live.setValue(true)">Write live mode</n-button>
      <n-button (click)="live.reset()">Reset live mode</n-button>
      <n-button (click)="live.disable()">Disable live mode</n-button>
      <n-button (click)="live.enable()">Enable live mode</n-button>
    </section>
    <section aria-label="Standalone toggle">
      <n-toggle-button
        onLabel="Active"
        offLabel="Inactive"
        [(checked)]="standaloneToggle"
        (change)="standaloneToggleEvent.set($event)"
      />
      <output aria-label="Standalone toggle value">{{
        standaloneToggle()
      }}</output>
      <output aria-label="Standalone toggle change">{{
        standaloneToggleEvent()
      }}</output>
    </section>

    <form [formGroup]="preferences" aria-label="Segmented settings">
      <section aria-label="View modes">
        <n-select-button
          [options]="modes"
          field="name"
          formControlName="mode"
          (valueChange)="modeEdits.set(modeEdits() + 1)"
          (select)="lastMode.set(modeText($event))"
        />
        <output aria-label="View mode value">{{ modeText(mode.value) }}</output>
        <output aria-label="View mode edits">{{ modeEdits() }}</output>
        <output aria-label="View mode select">{{ lastMode() }}</output>
        <n-button (click)="mode.setValue({ name: 'Grid' })"
          >Write view mode</n-button
        >
        <n-button (click)="mode.reset()">Reset view mode</n-button>
        <n-button (click)="mode.disable()">Disable view mode</n-button>
        <n-button (click)="mode.enable()">Enable view mode</n-button>
      </section>

      <section aria-label="Enabled filters">
        <n-select-button
          [options]="filters"
          [multiple]="true"
          formControlName="enabledFilters"
          (valueChange)="filterEdits.set(filterEdits() + 1)"
        />
        <output aria-label="Filters value">{{
          enabledFilters.value?.join(', ') ?? '(null)'
        }}</output>
        <output aria-label="Filters touched">{{
          enabledFilters.touched
        }}</output>
        <output aria-label="Filters edits">{{ filterEdits() }}</output>
        <n-button (click)="enabledFilters.setValue(['Recent', 'Archived'])"
          >Write filters</n-button
        >
        <n-button (click)="enabledFilters.reset()">Reset filters</n-button>
      </section>
    </form>

    <section aria-label="Standalone choice">
      <n-select-button
        [options]="filters"
        [(value)]="standaloneChoice"
        (select)="standaloneChoiceEvent.set($event)"
      />
      <output aria-label="Standalone choice value">{{
        standaloneChoice()
      }}</output>
      <output aria-label="Standalone choice event">{{
        standaloneChoiceEvent()
      }}</output>
    </section>
  `,
})
export class ToggleAndSelectButtons {
  protected readonly live = new FormControl(true, { updateOn: 'blur' });
  protected readonly toggleEdits = signal(0);
  protected readonly lastToggle = signal<boolean | null>(null);
  protected readonly standaloneToggle = signal(true);
  protected readonly standaloneToggleEvent = signal<boolean | null>(null);

  protected readonly modes: Mode[] = [{ name: 'Grid' }, { name: 'List' }];
  protected readonly mode = new FormControl<Mode | null>({ name: 'Grid' });
  protected readonly modeEdits = signal(0);
  protected readonly lastMode = signal('');
  protected readonly filters = ['Recent', 'Archived'];
  protected readonly enabledFilters = new FormControl<string[] | null>(
    ['Recent'],
    { updateOn: 'blur' },
  );
  protected readonly filterEdits = signal(0);
  protected readonly preferences = new FormGroup({
    mode: this.mode,
    enabledFilters: this.enabledFilters,
  });
  protected readonly standaloneChoice = signal<string | null>('Recent');
  protected readonly standaloneChoiceEvent = signal<string | null>(null);

  protected modeText(mode: Mode | null): string {
    return mode?.name ?? '(null)';
  }
}
