import { httpResource } from '@angular/common/http';
import { Component, input, type Resource } from '@angular/core';
import { nonBlocking, type Route } from '@angular/router';
import type { Stay } from '../app/core/models';

// #region solution
@Component({
  selector: 'app-quick-stay-page',
  template: `
    @let state = stay();
    @if (state.hasValue()) {
      <h1>{{ state.value().title }}</h1>
    } @else {
      <p role="status">Loading stay…</p>
    }
  `,
})
export class QuickStayPage {
  readonly stay = input.required<Resource<Stay | undefined>>();
}

export const quickStay: Route = {
  path: 'quick/:id',
  component: QuickStayPage,
  resources: ({ params }) => ({
    stay: nonBlocking(
      httpResource<Stay>(() => `/api/stays/${params()['id']}`),
    ),
  }),
};
// #endregion
