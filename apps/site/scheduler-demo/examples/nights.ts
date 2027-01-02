import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NScheduler,
  NSchedulerCellTemplate,
  NSchedulerCreateTemplate,
  NSchedulerEmptyTemplate,
  type NSchedulerEvent,
  NSchedulerMoreTemplate,
} from '@neuralangular/angular-scheduler';
import { NButton, NInput } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-night-prices',
  imports: [
    NButton,
    NInput,
    NScheduler,
    NSchedulerCellTemplate,
    NSchedulerCreateTemplate,
    NSchedulerEmptyTemplate,
    NSchedulerMoreTemplate,
  ],
  template: `
    <n-scheduler
      editable
      quickCreate
      agendaEmptyDays
      date="2027-01-13"
      timeZone="UTC"
      [firstDayOfWeek]="1"
      [maxEventsPerDay]="2"
      [views]="['month', 'agenda']"
      [events]="stays()"
      (eventCreate)="add($event)"
      (eventChange)="save($event.event)"
    >
      <ng-template nSchedulerCell let-date let-closed="disabled">
        @if (!closed) {
          <span class="price">{{ priceOf(date) }} €</span>
        }
      </ng-template>
      <ng-template nSchedulerMore let-count>
        +{{ count }} {{ count === 1 ? 'room' : 'rooms' }}
      </ng-template>
      <ng-template nSchedulerEmpty let-date let-label="label">
        {{ date ? 'Every room is free, from ' + priceOf(date) + ' €' : label }}
      </ng-template>
      <ng-template nSchedulerCreate let-range let-save="save" let-close="close">
        <form
          class="stay"
          (submit)="$event.preventDefault(); save(guest.value())"
        >
          <n-input #guest label="Guest" placeholder="Who stays?" />
          <p>From {{ priceOf(range.start) }} € a night, with breakfast.</p>
          <div class="stay__end">
            <n-button size="sm" variant="ghost" (click)="close()">
              Cancel
            </n-button>
            <n-button size="sm" type="submit">Book</n-button>
          </div>
        </form>
      </ng-template>
    </n-scheduler>
  `,
  styles: `
    .price {
      font-variant-numeric: tabular-nums;
    }

    .stay {
      display: grid;
      gap: 0.75rem;
    }

    .stay p {
      margin: 0;
      font-size: 0.8125rem;
    }

    .stay__end {
      display: flex;
      gap: 0.5rem;
      justify-content: flex-end;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NightPrices {
  protected readonly stays = signal<readonly NSchedulerEvent[]>([
    stay('Ana Ruiz', '01-05', '01-08', 'primary'),
    stay('Leo Park', '01-08', '01-10', 'success'),
    stay('Team Norte', '01-13', '01-17', 'tertiary'),
    stay('Mia Costa', '01-14', '01-16', 'warning'),
    stay('Omar Díaz', '01-14', '01-15', 'success'),
    stay('Eva Lund', '01-25', '01-29', 'primary'),
  ]);

  /** Friday and Saturday cost more. */
  protected priceOf(date: string | Date): number {
    const day = new Date(date).getUTCDay();
    return day === 5 || day === 6 ? 145 : 95;
  }

  protected add(event: NSchedulerEvent): void {
    this.stays.update((stays) => [...stays, event]);
  }

  protected save(event: NSchedulerEvent): void {
    this.stays.update((stays) =>
      stays.map((stay) => (stay.id === event.id ? event : stay)),
    );
  }
}

function stay(
  title: string,
  from: string,
  to: string,
  color: string,
): NSchedulerEvent {
  return {
    id: title,
    title,
    color,
    allDay: true,
    start: `2027-${from}`,
    end: `2027-${to}`,
  };
}
