import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <h1>We could not find that page</h1>
    <a routerLink="/">See all stays</a>
  `,
})
export class NotFoundPage {}
