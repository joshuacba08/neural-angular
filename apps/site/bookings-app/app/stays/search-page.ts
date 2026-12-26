import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { debounce, form, FormField, max, min } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import {
  NAvatar,
  NBadge,
  NButton,
  NCard,
  NChip,
  NDatePicker,
  NEmptyState,
  NIcon,
  NMessage,
  NRating,
} from '@neuralangular/angular-ui';
import { isoDay, nightsBetween, parseIsoDay, toIsoDay } from '../core/dates';
import type { Stay } from '../core/models';
import { GuestStepper } from '../shared/guest-stepper';
import { SavedStaysStore } from './saved-stays-store';
import { StayCard } from './stay-card';

const MAX_GUESTS = 8;
const CITIES = ['', 'Lisbon', 'Barcelona', 'Buenos Aires', 'Cusco'] as const;
type SortMode = 'recommended' | 'price-asc' | 'price-desc' | 'rating';

const DESTINATION_CARDS = [
  { city: 'Lisbon', country: 'Portugal', count: '2 stays', from: '$96/night', image: 'assets/stays/alfama-loft.jpg' },
  { city: 'Barcelona', country: 'Spain', count: '2 stays', from: '$89/night', image: 'assets/stays/born-duplex.jpg' },
  { city: 'Buenos Aires', country: 'Argentina', count: '1 stay', from: '$132/night', image: 'assets/stays/palermo-house.jpg' },
  { city: 'Cusco', country: 'Peru', count: '1 stay', from: '$54/night', image: 'assets/stays/cusco-patio.jpg' },
] as const;

const FEATURED_REVIEWS = [
  {
    author: 'Clara Navarro',
    role: 'Stayed at Alfama rooftop loft',
    rating: 5,
    quote: 'Morning espresso under the pergola watching the Tagus light change is unforgettable.',
  },
  {
    author: 'David Park',
    role: 'Stayed at Born vaulted duplex',
    rating: 5,
    quote: 'Booked in 30 seconds with live date validation — easily the most inspiring loft we have rented.',
  },
  {
    author: 'Lucas Meyer',
    role: 'Stayed at San Blas stone suite',
    rating: 5,
    quote: 'Warm Andean textiles, glowing courtyard lanterns at dusk, and instant calendar export.',
  },
] as const;

// #region params
interface StayFilters {
  city: string;
  guests: number;
  checkIn: string;
  checkOut: string;
}

/** A URL is user input: anything can arrive here. */
export function toGuests(raw: string | undefined): number {
  const guests = Number(raw);
  return Number.isInteger(guests) && guests >= 1 && guests <= MAX_GUESTS
    ? guests
    : 1;
}
// #endregion

@Component({
  selector: 'app-search-page',
  imports: [
    FormField,
    GuestStepper,
    NAvatar,
    NBadge,
    NButton,
    NCard,
    NChip,
    NDatePicker,
    NEmptyState,
    NIcon,
    NMessage,
    NRating,
    StayCard,
  ],
  // #region template
  template: `
    <section class="hero-banner">
      <img
        class="hero-bg"
        src="assets/stays/hero-horizon.jpg"
        alt="Coastal terrace at golden hour"
      />
      <div class="hero-scrim" aria-hidden="true"></div>

      <div class="hero-content">
        <span class="hero-kicker">CURATED BOUTIQUE STAYS · 4 CITIES · LIVE AVAILABILITY</span>
        <h1>Let the journey begin.</h1>
        <p class="hero-sub">
          Architectural lofts, sunlit terraces, and quiet courtyards — pick your dates to check live availability.
        </p>

        <form class="search-pill" role="search" (submit)="$event.preventDefault()">
          <div class="search-input-slot">
            <span class="search-icon-wrap" aria-hidden="true">
              <n-icon name="search" size="sm" />
            </span>
            <label class="search-field">
              <span>Destination</span>
              <input
                type="text"
                class="search-bare-input"
                placeholder="Lisbon, Barcelona, Cusco…"
                autocomplete="off"
                [formField]="filterForm.city"
              />
            </label>
            @if (filters().city) {
              <n-button
                variant="ghost"
                size="sm"
                iconOnly
                ariaLabel="Clear destination"
                (click)="pickCity('')"
              >
                <n-icon name="x" size="xs" />
              </n-button>
            }
          </div>

          <div class="search-divider" aria-hidden="true"></div>

          <div class="search-dates-slot">
            <span class="search-icon-wrap" aria-hidden="true">
              <n-icon name="calendar" size="sm" />
            </span>
            <div class="search-dates-body">
              <span class="search-field-label">
                Check-in – Check-out
                @if (selectedNights() > 0) {
                  · {{ selectedNights() }} {{ selectedNights() === 1 ? 'night' : 'nights' }}
                }
              </span>
              <n-datepicker
                class="hero-datepicker"
                display="popup"
                selectionMode="range"
                [min]="today"
                placeholder="Add travel dates"
                [value]="selectedDateRange()"
                (valueChange)="onDateRangeChange($event)"
              />
            </div>
          </div>

          <div class="search-divider" aria-hidden="true"></div>

          <div class="search-guests">
            <span class="search-field-label">Guests</span>
            <app-guest-stepper [formField]="filterForm.guests" />
          </div>

          <n-badge variant="gradient" size="md" class="search-count-badge">
            @if (results.isLoading()) {
              Updating…
            } @else {
              {{ visibleStays().length === 1 ? '1 stay' : visibleStays().length + ' stays' }}
            }
          </n-badge>
        </form>
      </div>
    </section>

    <div class="toolbar-strip">
      <div class="city-strip" role="group" aria-label="Popular destinations">
        @for (dest of cities; track dest) {
          <n-chip
            mode="filter"
            variant="primary"
            size="md"
            [selected]="filters().city.toLowerCase() === dest.toLowerCase()"
            (selectedChange)="pickCity(dest)"
          >
            {{ dest || 'All destinations' }}
          </n-chip>
        }

        <n-chip
          mode="filter"
          variant="secondary"
          size="md"
          [selected]="instantOnly()"
          (selectedChange)="instantOnly.set($event)"
        >
          Instant book
        </n-chip>

        <n-chip
          mode="filter"
          variant="secondary"
          size="md"
          [selected]="savedOnly()"
          (selectedChange)="savedOnly.set($event)"
        >
          Saved ({{ savedStore.count() }})
        </n-chip>
      </div>

      <label class="sort-wrap">
        <span>Sort</span>
        <select
          class="sort-select"
          [value]="sortBy()"
          (change)="onSortChange($event)"
        >
          <option value="recommended">Recommended</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="rating">Top rated</option>
        </select>
      </label>
    </div>

    @if (selectedNights() > 0) {
      <n-message severity="info" size="small">
        Showing live availability &amp; total price for
        <strong>{{ filters().checkIn }} → {{ filters().checkOut }}</strong>
        ({{ selectedNights() }} {{ selectedNights() === 1 ? 'night' : 'nights' }}).
        <n-button variant="ghost" size="sm" (click)="clearDates()">Clear dates</n-button>
      </n-message>
    }

    @if (results.error()) {
      <n-message severity="error" text="We could not load the stays.">
        <n-button variant="outline" size="sm" (click)="results.reload()">
          Try again
        </n-button>
      </n-message>
    } @else {
      <div class="grid" [attr.aria-busy]="results.isLoading()">
        @for (stay of visibleStays(); track stay.id) {
          <app-stay-card
            [stay]="stay"
            [checkIn]="filters().checkIn"
            [checkOut]="filters().checkOut"
            [guests]="filters().guests"
          />
        } @empty {
          <n-empty-state
            class="empty-span"
            [icon]="results.isLoading() ? 'sparkles' : 'search-x'"
            [title]="results.isLoading() ? 'Finding curated stays…' : 'No stays match your filters'"
            [description]="
              results.isLoading()
                ? 'Checking live availability across Lisbon, Barcelona, Buenos Aires, and Cusco.'
                : 'Try another destination, turn off a filter, or clear your saved toggle.'
            "
          >
            @if (!results.isLoading()) {
              <n-button variant="tonal" size="sm" (click)="resetFilters()">
                Reset all filters
              </n-button>
            }
          </n-empty-state>
        }
      </div>
    }

    <!-- Top Destinations Editorial Strip -->
    <section class="editorial-section" aria-label="Explore by city">
      <div class="editorial-head">
        <div>
          <span class="page-kicker">TOP DESTINATIONS</span>
          <h2>Explore by city</h2>
        </div>
        <span class="muted">Click a city to update URL filters live</span>
      </div>
      <div class="dest-grid">
        @for (d of destinations; track d.city) {
          <button
            type="button"
            class="dest-card"
            [class.is-active]="filters().city.toLowerCase() === d.city.toLowerCase()"
            (click)="pickCityAndScroll(d.city)"
          >
            <img [src]="d.image" [alt]="d.city" loading="lazy" />
            <div class="dest-scrim" aria-hidden="true"></div>
            <div class="dest-meta">
              <strong>{{ d.city }}</strong>
              <span>{{ d.country }} · {{ d.count }} · From {{ d.from }}</span>
            </div>
          </button>
        }
      </div>
    </section>

    <!-- Trust Pillars + Traveler Reviews -->
    <section class="editorial-section" aria-label="Guest reviews">
      <div class="editorial-head">
        <div>
          <span class="page-kicker">GUEST EXPERIENCES</span>
          <h2>Loved by remote teams &amp; travelers</h2>
        </div>
        <div class="trust-pills">
          <n-badge variant="success" size="sm" dot>Live availability</n-badge>
          <n-badge variant="neutral" size="sm">Free 24h cancel</n-badge>
          <n-badge variant="neutral" size="sm">Instant .ics export</n-badge>
        </div>
      </div>

      <div class="reviews-grid">
        @for (rev of featuredReviews; track rev.author) {
          <n-card variant="elevated">
            <div class="review-card-inner">
              <n-rating [value]="rev.rating" readonly />
              <p class="review-quote">“{{ rev.quote }}”</p>
              <div class="review-author">
                <n-avatar [name]="rev.author" size="sm" variant="blue-violet" />
                <div>
                  <strong>{{ rev.author }}</strong>
                  <span>{{ rev.role }}</span>
                </div>
              </div>
            </div>
          </n-card>
        }
      </div>
    </section>
  `,
  // #endregion
})
export class SearchPage {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly savedStore = inject(SavedStaysStore);

  protected readonly cities = CITIES;
  protected readonly destinations = DESTINATION_CARDS;
  protected readonly featuredReviews = FEATURED_REVIEWS;
  protected readonly today = parseIsoDay(isoDay(0)) ?? new Date();

  protected readonly instantOnly = signal(false);
  protected readonly savedOnly = signal(false);
  protected readonly sortBy = signal<SortMode>('recommended');

  // #region url-state
  // The router writes ?city=, ?guests=, ?checkIn= and ?checkOut= into these inputs.
  readonly city = input('', { transform: (raw?: string) => raw ?? '' });
  readonly guests = input(1, { transform: toGuests });
  readonly checkIn = input('', { transform: (raw?: string) => raw ?? '' });
  readonly checkOut = input('', { transform: (raw?: string) => raw ?? '' });

  // Reads come from the URL. Writes go back to the URL.
  protected readonly filters = linkedSignal<StayFilters>(
    () => ({
      city: this.city(),
      guests: this.guests(),
      checkIn: this.checkIn(),
      checkOut: this.checkOut(),
    }),
    {
      equal: (a, b) =>
        a.city === b.city &&
        a.guests === b.guests &&
        a.checkIn === b.checkIn &&
        a.checkOut === b.checkOut,
      set: (next, rawSet) => {
        rawSet(next);
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {
            city: next.city || null,
            guests: next.guests > 1 ? next.guests : null,
            checkIn: next.checkIn || null,
            checkOut: next.checkOut || null,
          },
          replaceUrl: true,
        });
      },
    },
  );
  // #endregion

  // #region filter-form
  protected readonly filterForm = form(this.filters, (path) => {
    debounce(path.city, 300);
    min(path.guests, 1);
    max(path.guests, MAX_GUESTS);
  });
  // #endregion

  // #region results
  protected readonly results = httpResource<Stay[]>(() => ({
    url: '/api/stays',
    params: { ...this.filters() },
  }));
  // #endregion

  // #region keep-previous
  // While the next search loads, keep showing the previous one.
  protected readonly stays = linkedSignal<Stay[] | undefined, Stay[]>({
    source: () =>
      this.results.hasValue() ? this.results.value() : undefined,
    computation: (fresh, previous) => fresh ?? previous?.value ?? [],
  });
  // #endregion

  protected readonly selectedDateRange = computed<[Date | null, Date | null] | null>(() => {
    const start = parseIsoDay(this.filters().checkIn);
    const end = parseIsoDay(this.filters().checkOut);
    return start || end ? [start, end] : null;
  });

  protected readonly selectedNights = computed(() =>
    nightsBetween({
      checkIn: this.filters().checkIn,
      checkOut: this.filters().checkOut,
    }),
  );

  protected readonly visibleStays = computed(() => {
    let list = this.stays();
    if (this.instantOnly()) {
      list = list.filter((s) => s.instantBook);
    }
    if (this.savedOnly()) {
      list = list.filter((s) => this.savedStore.has(s.id));
    }
    const mode = this.sortBy();
    if (mode === 'price-asc') {
      return [...list].sort((a, b) => a.pricePerNight - b.pricePerNight);
    }
    if (mode === 'price-desc') {
      return [...list].sort((a, b) => b.pricePerNight - a.pricePerNight);
    }
    if (mode === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  });

  protected onDateRangeChange(value: [Date | null, Date | null] | null): void {
    const start = Array.isArray(value) ? toIsoDay(value[0]) : '';
    const end = Array.isArray(value) ? toIsoDay(value[1]) : '';
    if (!start && !end) {
      this.clearDates();
      return;
    }
    if (start && end && end > start) {
      this.filters.update((cur) => ({ ...cur, checkIn: start, checkOut: end }));
    }
  }

  protected clearDates(): void {
    this.filters.update((cur) => ({ ...cur, checkIn: '', checkOut: '' }));
  }

  protected pickCity(city: string): void {
    this.filters.update((current) => ({ ...current, city }));
  }

  protected pickCityAndScroll(city: string): void {
    this.pickCity(city);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as SortMode;
    this.sortBy.set(value);
  }

  protected resetFilters(): void {
    this.instantOnly.set(false);
    this.savedOnly.set(false);
    this.sortBy.set('recommended');
    this.filters.set({ city: '', guests: 1, checkIn: '', checkOut: '' });
  }
}
