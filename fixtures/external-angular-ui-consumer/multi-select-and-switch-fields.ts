import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NButton, NMultiSelect, NSwitch } from '@neuralangular/angular-ui';

type Tag = { name: string };

@Component({
  selector: 'app-multi-select-and-switch-fields',
  imports: [NButton, NMultiSelect, NSwitch, ReactiveFormsModule],
  template: `
    <section aria-label="Tag settings">
      <n-multi-select
        label="Tags"
        placeholder="Choose tags"
        field="name"
        [options]="tagOptions"
        [formControl]="tags"
        (valueChange)="tagEdits.set(tagEdits() + 1)"
        (select)="selectedTags.set(tagText($event))"
      />
      <output aria-label="Tag value">{{ tagText(tags.value) }}</output>
      <output aria-label="Tag touched">{{ tags.touched }}</output>
      <output aria-label="Tag edits">{{ tagEdits() }}</output>
      <output aria-label="Tag select event">{{ selectedTags() }}</output>
      <n-button (click)="tags.setValue([{ name: 'Gamma' }])"
        >Choose Gamma</n-button
      >
      <n-button (click)="tags.reset()">Reset tags</n-button>
      <n-button (click)="tags.disable()">Disable tags</n-button>
      <n-button (click)="tags.enable()">Enable tags</n-button>
    </section>

    <section aria-label="Standalone tags">
      <n-multi-select
        [options]="colorOptions"
        [(value)]="colors"
        (select)="selectedColors.set($event.join(', '))"
      />
      <output aria-label="Color value">{{ colors().join(', ') }}</output>
      <output aria-label="Color select event">{{ selectedColors() }}</output>
    </section>

    <form [formGroup]="preferences" aria-label="Notification settings">
      <n-switch
        formControlName="notifications"
        (checkedChange)="switchEdits.set(switchEdits() + 1)"
      />
      <output aria-label="Notification value">{{
        notifications.value ?? '(null)'
      }}</output>
      <output aria-label="Notification touched">{{
        notifications.touched
      }}</output>
      <output aria-label="Notification edits">{{ switchEdits() }}</output>
      <n-button (click)="notifications.setValue(true)"
        >Set notifications</n-button
      >
      <n-button (click)="notifications.reset()">Reset notifications</n-button>
      <n-button (click)="notifications.disable()"
        >Disable notifications</n-button
      >
      <n-button (click)="notifications.enable()">Enable notifications</n-button>
    </form>

    <section aria-label="Standalone notifications">
      <n-switch
        [checked]="standaloneSwitch()"
        (checkedChange)="standaloneSwitch.set($event)"
      />
      <output aria-label="Standalone notification value">{{
        standaloneSwitch()
      }}</output>
    </section>
  `,
})
export class MultiSelectAndSwitchFields {
  protected readonly tagOptions: Tag[] = [
    { name: 'Alpha' },
    { name: 'Beta' },
    { name: 'Gamma' },
    { name: 'Delta' },
    { name: 'Epsilon' },
    { name: 'Zeta' },
    { name: 'Eta' },
    { name: 'Theta' },
    { name: 'Iota' },
    { name: 'Omega' },
  ];
  protected readonly tags = new FormControl<Tag[] | null>([{ name: 'Alpha' }], {
    updateOn: 'blur',
  });
  protected readonly tagEdits = signal(0);
  protected readonly selectedTags = signal('');
  protected readonly colorOptions = ['red', 'green'];
  protected readonly colors = signal(['red']);
  protected readonly selectedColors = signal('');
  protected readonly notifications = new FormControl({
    value: true,
    disabled: true,
  });
  protected readonly preferences = new FormGroup({
    notifications: this.notifications,
  });
  protected readonly switchEdits = signal(0);
  protected readonly standaloneSwitch = signal(true);

  protected tagText(tags: Tag[] | null): string {
    return tags?.map((tag) => tag.name).join(', ') ?? '(null)';
  }
}
