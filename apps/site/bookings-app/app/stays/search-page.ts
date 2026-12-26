import { httpResource } from '@angular/common/http';
import { Component, inject, input, linkedSignal } from '@angular/core';
import { debounce, form, FormField, max, min } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import type { Stay } from '../core/models';
import { GuestStepper } from '../shared/guest-stepper';
import { StayCard } from './stay-card';

const MAX_GUESTS = 8;

// #region params
interface StayFilters {
  city: string;
  guests: number;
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
  imports: [FormField, GuestStepper, StayCard],
  // #region template
  template: `
    <h1>Find a stay</h1>

    <form class="filters" role="search" (submit)="$event.preventDefault()">
      <label>
        City
        <input
          type="search"
          placeholder="Lisbon, Barcelona…"
          [formField]="filterForm.city"
        />
      </label>
      <app-guest-stepper [formField]="filterForm.guests" />
    </form>

    @if (results.error()) {
      <div class="notice" role="alert">
        <p>We could not load the stays.</p>
        <button type="button" (click)="results.reload()">Try again</button>
      </div>
    } @else {
      <div class="grid" [attr.aria-busy]="results.isLoading()">
        @for (stay of stays(); track stay.id) {
          <app-stay-card [stay]="stay" />
        } @empty {
          <p>
            {{
              results.isLoading()
                ? 'Loading stays…'
                : 'No stays match. Try another city or fewer guests.'
            }}
          </p>
        }
      </div>
    }
  `,
  // #endregion
})
export class SearchPage {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // #region url-state
  // The router writes ?city= and ?guests= into these inputs.
  readonly city = input('', { transform: (raw?: string) => raw ?? '' });
  readonly guests = input(1, { transform: toGuests });

  // Reads come from the URL. Writes go back to the URL.
  protected readonly filters = linkedSignal<StayFilters>(
    () => ({ city: this.city(), guests: this.guests() }),
    {
      equal: (a, b) => a.city === b.city && a.guests === b.guests,
      set: (next, rawSet) => {
        rawSet(next);
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {
            city: next.city || null,
            guests: next.guests > 1 ? next.guests : null,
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
}
