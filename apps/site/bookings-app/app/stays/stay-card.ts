import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NBadge, NIcon, NTag } from '@neuralangular/angular-ui';
import { nightsBetween } from '../core/dates';
import type { Stay } from '../core/models';
import { SavedStaysStore } from './saved-stays-store';

// #region card
@Component({
  selector: 'app-stay-card',
  imports: [CurrencyPipe, NBadge, NIcon, NTag, RouterLink],
  host: { '[style.view-transition-name]': 'transitionName()' },
  template: `
    <div class="card-media-wrap">
      <a
        class="card-media"
        [routerLink]="['/stays', stay().id]"
        [queryParams]="detailParams()"
        tabindex="-1"
        aria-hidden="true"
      >
        <img [src]="stay().image" [alt]="stay().title" loading="lazy" />
        <span class="card-pill">
          @if (stay().instantBook) {
            <n-icon name="zap" size="xs" />
            Instant book
          } @else {
            Host approval
          }
        </span>
      </a>

      <button
        type="button"
        class="card-heart"
        [class.is-saved]="saved()"
        [attr.aria-pressed]="saved()"
        [attr.aria-label]="saved() ? 'Remove from saved stays' : 'Save stay'"
        (click)="toggleSave($event)"
      >
        <n-icon name="heart" size="xs" />
      </button>

      <span class="card-rating">
        <n-icon name="star" size="xs" />
        {{ stay().rating.toFixed(1) }}
      </span>
    </div>

    <div class="card-body">
      <div class="card-eyebrow">
        <span>{{ stay().city }}, {{ stay().country }}</span>
        <n-badge variant="neutral" size="sm" shape="square">{{ stay().category }}</n-badge>
      </div>

      <h3>
        <a
          class="card-title-link"
          [routerLink]="['/stays', stay().id]"
          [queryParams]="detailParams()"
        >
          {{ stay().title }}
        </a>
      </h3>

      <p class="card-summary">{{ stay().summary }}</p>

      @if (nights() > 0 && stay().availableForDates !== undefined) {
        <div class="card-avail-row">
          @if (stay().availableForDates) {
            <n-tag
              severity="success"
              rounded
              icon="check"
              [value]="'Available · ' + (stayTotal() | currency: 'USD' : 'symbol' : '1.0-0') + ' total'"
            />
          } @else {
            <n-tag severity="danger" rounded value="Dates taken (days 7–10)" />
          }
        </div>
      }

      <div class="card-foot">
        <span class="card-price">
          <strong>{{ stay().pricePerNight | currency: 'USD' : 'symbol' : '1.0-0' }}</strong>
          <span>/ night</span>
        </span>
        <span class="card-guests">
          <n-icon name="users" size="xs" />
          Up to {{ stay().maxGuests }}
        </span>
      </div>
    </div>
  `,
})
export class StayCard {
  private readonly savedStore = inject(SavedStaysStore);

  readonly stay = input.required<Stay>();
  readonly checkIn = input('');
  readonly checkOut = input('');
  readonly guests = input(1);

  protected readonly transitionName = computed(() => `stay-${this.stay().id}`);
  protected readonly saved = computed(() => this.savedStore.has(this.stay().id));
  protected readonly nights = computed(() =>
    nightsBetween({ checkIn: this.checkIn(), checkOut: this.checkOut() }),
  );
  protected readonly stayTotal = computed(
    () => this.nights() * this.stay().pricePerNight + this.stay().cleaningFee,
  );
  protected readonly detailParams = computed(() => ({
    checkIn: this.checkIn() || null,
    checkOut: this.checkOut() || null,
    guests: this.guests() > 1 ? this.guests() : null,
  }));

  protected toggleSave(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.savedStore.toggle(this.stay().id);
  }
}
// #endregion
