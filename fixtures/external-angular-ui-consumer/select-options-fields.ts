import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  NMultiSelect,
  NSelect,
  type NSelectOption,
} from '@neuralangular/angular-ui';

interface City {
  id: number;
  name: string;
  country?: string;
}

@Component({
  selector: 'app-select-options-fields',
  imports: [NMultiSelect, NSelect, ReactiveFormsModule],
  template: `
    <section aria-label="City select">
      <n-select
        label="Destination"
        placeholder="Choose a city"
        filter
        clearable
        [options]="destinations"
        [formControl]="destination"
        (valueChange)="edits.set(edits() + 1)"
      />
      <output aria-label="Destination value">{{
        destination.value || '(empty)'
      }}</output>
      <output aria-label="Destination touched">{{
        destination.touched
      }}</output>
      <output aria-label="Destination edits">{{ edits() }}</output>

      <n-select
        label="Origin"
        clearable
        [options]="destinations"
        [value]="origin()"
        (valueChange)="origin.set($event)"
      />
    </section>

    <section aria-label="City multi-select">
      <n-multi-select
        label="Stops"
        placeholder="Choose stops"
        field="name"
        groupField="country"
        filter
        clearable
        [options]="cities"
        [(value)]="stops"
      />
      <output aria-label="Stops value">{{ stopNames() }}</output>
    </section>
  `,
})
export class SelectOptionsFields {
  protected readonly cities: readonly City[] = [
    { id: 1, name: 'Bogotá', country: 'Colombia' },
    { id: 2, name: 'Madrid', country: 'Spain' },
    { id: 3, name: 'Medellín', country: 'Colombia' },
    { id: 4, name: 'Anywhere' },
    { id: 5, name: 'Málaga', country: 'Spain' },
  ];
  protected readonly destinations: NSelectOption[] = this.cities.map(
    ({ name, country }) => ({
      label: name,
      value: name.toLowerCase(),
      group: country,
      disabled: name === 'Medellín',
    }),
  );
  protected readonly destination = new FormControl('');
  protected readonly edits = signal(0);
  protected readonly origin = signal('madrid');
  protected readonly stops = signal<City[]>([]);

  protected stopNames(): string {
    return (
      this.stops()
        .map((city) => city.name)
        .join(', ') || '(empty)'
    );
  }
}
