import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NBadge, NIcon } from '@neuralangular/angular-ui';
import { BookingStore } from './bookings/booking-store';

// #region app
@Component({
  selector: 'app-root',
  imports: [NBadge, NIcon, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <header class="bar">
      <a class="brand" routerLink="/">
        <span class="brand-mark" aria-hidden="true">
          <n-icon name="sparkles" size="sm" />
        </span>
        <span>Wanderstay</span>
        <n-badge variant="neutral" size="sm">Neural UI</n-badge>
      </a>
      <nav aria-label="Main">
        <a
          routerLink="/"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          [routerLinkActiveOptions]="{ exact: true }"
          >Stays</a
        >
        <a
          routerLink="/trips"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
        >
          Trips
          @if (store.active().length) {
            <n-badge variant="primary" size="sm">{{ store.active().length }}</n-badge>
          }
        </a>
        <a
          routerLink="/labs"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          >Labs</a
        >
      </nav>
    </header>
    <main><router-outlet /></main>
  `,
})
export class App {
  protected readonly store = inject(BookingStore);
}
// #endregion
