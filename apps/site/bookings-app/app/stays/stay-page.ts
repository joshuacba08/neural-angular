import { CurrencyPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  NAvatar,
  NButton,
  NCard,
  NIcon,
  NMessage,
  NRating,
  NTag,
} from '@neuralangular/angular-ui';
import { BookingForm } from '../bookings/booking-form';
import type { Stay } from '../core/models';
import { NearbyStays } from './nearby-stays';
import { SavedStaysStore } from './saved-stays-store';
import { toGuests } from './search-page';

@Component({
  selector: 'app-stay-page',
  imports: [
    BookingForm,
    CurrencyPipe,
    NAvatar,
    NButton,
    NCard,
    NIcon,
    NMessage,
    NRating,
    NTag,
    NearbyStays,
    RouterLink,
  ],
  // #region template
  template: `
    @if (stay.hasValue()) {
      @let current = stay.value();

      <article class="stay-hero" [style.view-transition-name]="'stay-' + id()">
        <img class="stay-hero-img" [src]="current.image" [alt]="current.title" />
        <div class="stay-hero-scrim" aria-hidden="true"></div>

        <div class="stay-hero-top">
          <a class="back-pill" routerLink="/">
            <n-icon name="chevron-left" size="xs" />
            All stays
          </a>
          <button
            type="button"
            class="hero-save-pill"
            [class.is-saved]="isSaved()"
            [attr.aria-pressed]="isSaved()"
            (click)="savedStore.toggle(current.id)"
          >
            <n-icon name="heart" size="xs" />
            {{ isSaved() ? 'Saved' : 'Save' }}
          </button>
        </div>

        <div class="stay-hero-overlay">
          <div class="stay-hero-badges">
            <span class="hero-badge">{{ current.category }}</span>
            <span class="hero-badge">
              <n-icon name="star" size="xs" />
              {{ current.rating.toFixed(1) }} ({{ current.reviewCount }} reviews)
            </span>
            <span class="hero-badge">
              {{ current.instantBook ? 'Instant book' : 'Host approval' }}
            </span>
          </div>
          <h1>{{ current.title }}</h1>
          <p class="stay-hero-meta">
            {{ current.city }}, {{ current.country }} · Up to {{ current.maxGuests }} guests ·
            <strong>{{ current.pricePerNight | currency: 'USD' : 'symbol' : '1.0-0' }}/night</strong>
          </p>
        </div>
      </article>

      <div class="stay-layout">
        <div class="stay-story">
          <n-card variant="elevated">
            <div class="story-card-inner">
              <div class="host-row">
                <n-avatar [name]="current.host.name" size="md" variant="gemini" />
                <div class="host-meta">
                  <strong>Hosted by {{ current.host.name }}</strong>
                  <span>{{ current.host.responseTime }} · Verified identity</span>
                </div>
                <n-tag severity="primary" rounded [value]="current.host.badge" />
              </div>

              <h2>About this stay</h2>
              <p>{{ current.summary }}</p>

              <h3>What’s included</h3>
              <div class="highlights-grid">
                @for (item of current.highlights; track item) {
                  <n-tag severity="secondary" icon="check" [value]="item" />
                }
              </div>
            </div>
          </n-card>

          @if (current.reviews.length) {
            <n-card variant="elevated">
              <div class="story-card-inner">
                <div class="row">
                  <h2>Guest reviews</h2>
                  <span class="booking-rating">
                    <n-icon name="star" size="xs" />
                    {{ current.rating.toFixed(1) }} · {{ current.reviewCount }} stays
                  </span>
                </div>
                <div class="stay-reviews-list">
                  @for (rev of current.reviews; track rev.author) {
                    <div class="stay-review-item">
                      <div class="review-author">
                        <n-avatar [name]="rev.author" size="sm" variant="blue-violet" />
                        <div>
                          <strong>{{ rev.author }}</strong>
                          <span>{{ rev.role }}</span>
                        </div>
                        <n-rating class="review-stars-right" [value]="rev.rating" readonly />
                      </div>
                      <p class="review-quote">“{{ rev.quote }}”</p>
                    </div>
                  }
                </div>
              </div>
            </n-card>
          }

          @defer (on viewport) {
            <app-nearby-stays [stays]="nearby()" />
          } @placeholder {
            <p class="muted">More stays in {{ current.city }}…</p>
          }
        </div>

        <aside class="stay-aside">
          <app-booking-form
            [stay]="current"
            [initialCheckIn]="checkIn()"
            [initialCheckOut]="checkOut()"
            [initialGuests]="guests()"
          />
        </aside>
      </div>
    } @else if (stay.error()) {
      <a class="ghost-btn" routerLink="/">← All stays</a>
      <n-message severity="error" text="We could not load this stay.">
        <n-button variant="outline" size="sm" (click)="stay.reload()">
          Try again
        </n-button>
      </n-message>
    } @else {
      <p class="muted" role="status">Loading stay…</p>
    }
  `,
  // #endregion
})
export class StayPage {
  protected readonly savedStore = inject(SavedStaysStore);

  // #region data
  // Filled by the router from /stays/:id and optional query params.
  readonly id = input.required<string>();
  readonly checkIn = input('', { transform: (raw?: string) => raw ?? '' });
  readonly checkOut = input('', { transform: (raw?: string) => raw ?? '' });
  readonly guests = input(1, { transform: toGuests });

  protected readonly stay = httpResource<Stay>(() => `/api/stays/${this.id()}`);

  // Waits for the stay, then loads others in the same city.
  private readonly sameCity = httpResource<Stay[]>(({ chain }) => {
    const stay = chain(this.stay);
    return stay && { url: '/api/stays', params: { city: stay.city } };
  });

  protected readonly nearby = computed(() =>
    this.sameCity.hasValue()
      ? this.sameCity.value().filter((other) => other.id !== this.id())
      : [],
  );
  // #endregion

  protected readonly isSaved = computed(() => this.savedStore.has(this.id()));
}
