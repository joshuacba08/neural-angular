import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NButton, NDatePicker, NInputNumber } from '@neuralangular/angular-ui';

type Range = [Date | null, Date | null];

@Component({
  selector: 'app-number-and-date-fields',
  imports: [NButton, NDatePicker, NInputNumber, ReactiveFormsModule],
  template: `
    <section aria-label="Quantity settings">
      <n-input-number
        label="Quantity"
        [formControl]="quantity"
        [min]="0"
        [max]="10"
        (valueChange)="numberEdits.set(numberEdits() + 1)"
      />
      <output aria-label="Quantity value">{{
        quantity.value ?? '(null)'
      }}</output>
      <output aria-label="Quantity touched">{{ quantity.touched }}</output>
      <output aria-label="Quantity edits">{{ numberEdits() }}</output>
      <n-button (click)="quantity.setValue(8)">Set quantity</n-button>
      <n-button (click)="quantity.reset()">Reset quantity</n-button>
      <n-button (click)="quantity.disable()">Disable quantity</n-button>
      <n-button (click)="quantity.enable()">Enable quantity</n-button>
    </section>
    <n-input-number
      label="Standalone quantity"
      [value]="standaloneQuantity()"
      (valueChange)="standaloneQuantity.set($event)"
    />
    <output aria-label="Standalone quantity value">{{
      standaloneQuantity()
    }}</output>

    <section aria-label="Date control">
      <n-datepicker
        [formControl]="day"
        (valueChange)="dayEdits.set(dayEdits() + 1)"
        (select)="selectedDay.set(dateText($event))"
      />
      <output aria-label="Date value">{{ dateText(day.value) }}</output>
      <output aria-label="Date edits">{{ dayEdits() }}</output>
      <output aria-label="Date selected">{{ selectedDay() }}</output>
      <n-button (click)="day.setValue(newDay)">Set date</n-button>
      <n-button (click)="day.reset()">Reset date</n-button>
      <n-button (click)="day.disable()">Disable date</n-button>
      <n-button (click)="day.enable()">Enable date</n-button>
    </section>

    <section aria-label="Range control">
      <n-datepicker
        label="Report dates"
        selectionMode="range"
        [formControl]="range"
        (apply)="appliedRange.set(dateText($event))"
      />
      <output aria-label="Range value">{{ dateText(range.value) }}</output>
      <output aria-label="Range touched">{{ range.touched }}</output>
      <output aria-label="Applied range">{{ appliedRange() }}</output>
      <n-button (click)="range.reset()">Reset range</n-button>
    </section>

    <section aria-label="Standalone date">
      <n-datepicker
        [(value)]="standaloneDay"
        (select)="standaloneSelected.set(dateText($event))"
        (apply)="standaloneApplied.set(dateText($event))"
      />
      <output aria-label="Standalone date value">{{
        dateText(standaloneDay())
      }}</output>
      <output aria-label="Standalone date selected">{{
        standaloneSelected()
      }}</output>
      <output aria-label="Standalone date applied">{{
        standaloneApplied()
      }}</output>
    </section>
  `,
})
export class NumberAndDateFields {
  protected readonly quantity = new FormControl(2, { updateOn: 'blur' });
  protected readonly numberEdits = signal(0);
  protected readonly standaloneQuantity = signal(3);
  protected readonly day = new FormControl(new Date(2026, 2, 10));
  protected readonly newDay = new Date(2026, 3, 15);
  protected readonly dayEdits = signal(0);
  protected readonly selectedDay = signal('');
  protected readonly range = new FormControl<Range | null>(
    [new Date(2026, 0, 30), null],
    {
      updateOn: 'blur',
    },
  );
  protected readonly appliedRange = signal('');
  protected readonly standaloneDay = signal<Date | null>(null);
  protected readonly standaloneSelected = signal('');
  protected readonly standaloneApplied = signal('');

  protected dateText(value: Date | Range | null): string {
    if (Array.isArray(value)) {
      return value.map((date) => this.dateText(date)).join(' — ');
    }
    return value?.toISOString().slice(0, 10) ?? '(null)';
  }
}
