import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

// #region route-error
@Component({
  selector: 'app-route-error',
  imports: [RouterLink],
  template: `
    <h1>This screen could not be shown</h1>
    <p role="alert">{{ error()?.message }}</p>
    <a routerLink="/labs">Back to labs</a>
  `,
})
export class RouteError {
  readonly error = input<Error>();
}
// #endregion
