import { Component, input, type Resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Stay } from '../core/models';

// #region page
@Component({
  selector: 'app-resolved-stay-page',
  imports: [RouterLink],
  template: `
    <a routerLink="/labs">← Labs</a>
    <h1>{{ stay().value().title }}</h1>
    <p>{{ stay().value().summary }}</p>
  `,
})
export class ResolvedStayPage {
  // The route waited for this resource, so there is no loading branch.
  readonly stay = input.required<Resource<Stay>>();
}
// #endregion
