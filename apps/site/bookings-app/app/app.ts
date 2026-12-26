import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

// #region app
@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <header class="bar">
      <a class="brand" routerLink="/">Bookings</a>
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
          >Trips</a
        >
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
export class App {}
// #endregion
