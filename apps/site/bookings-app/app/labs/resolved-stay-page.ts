import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Stay } from '../core/models';

// #region page
@Component({
  selector: 'app-resolved-stay-page',
  imports: [RouterLink],
  template: `
    <a routerLink="/labs">← Labs</a>
    <h1>{{ stay().title }}</h1>
    <p>{{ stay().summary }}</p>
  `,
})
export class ResolvedStayPage {
  // The navigation waited for the resource, so its value arrives ready.
  readonly stay = input.required<Stay>();
}
// #endregion
