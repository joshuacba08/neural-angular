import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  NButton,
  NDatePicker,
  NDialogComponent,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'app-date-limits-fields',
  imports: [NButton, NDatePicker, NDialogComponent, ReactiveFormsModule],
  template: `
    <section aria-label="Date limits">
      <n-datepicker
        label="Visit"
        [min]="min"
        [max]="max"
        [disabledDates]="holidays"
        [(value)]="visit"
      />
      <output aria-label="Visit value">{{ text(visit()) }}</output>
    </section>

    <section aria-label="Initial month">
      <n-datepicker [value]="launch()" />
      <n-button (click)="launch.set(laterLaunch)">Move launch</n-button>
    </section>

    <section aria-label="Date fields">
      <n-datepicker
        label="Delivery day"
        display="popup"
        placeholder="Pick a day"
        hint="Weekdays only"
        [disabledDates]="isWeekend"
        [formControl]="delivery"
      />
      <output aria-label="Delivery day value">{{
        text(delivery.value)
      }}</output>
      <output aria-label="Delivery day touched">{{ delivery.touched }}</output>
      <n-button (click)="delivery.disable()">Disable delivery day</n-button>

      <n-datepicker
        label="Stay"
        display="popup"
        selectionMode="range"
        [min]="stayStart"
        [required]="true"
        [(value)]="stay"
      />

      <n-button (click)="dialogOpen.set(true)">Open date dialog</n-button>
      <n-dialog title="Date dialog" [(visible)]="dialogOpen">
        <n-datepicker label="Dialog day" display="popup" />
      </n-dialog>
    </section>
  `,
})
export class DateLimitsFields {
  protected readonly min = new Date(2026, 0, 10, 14, 30);
  protected readonly max = new Date(2026, 1, 20);
  protected readonly holidays = [new Date(2026, 1, 3, 9)];
  protected readonly visit = signal<Date | null>(null);
  protected readonly launch = signal(new Date(2027, 4, 7));
  protected readonly laterLaunch = new Date(2028, 8, 2);
  protected readonly delivery = new FormControl<Date | null>(null);
  protected readonly stayStart = new Date(2026, 2, 5);
  protected readonly stay = signal<[Date | null, Date | null] | null>(null);
  protected readonly dialogOpen = signal(false);

  protected readonly isWeekend = (date: Date) =>
    date.getDay() === 0 || date.getDay() === 6;

  protected text(date: Date | null): string {
    return date ? date.toLocaleDateString('en-CA') : '(null)';
  }
}
