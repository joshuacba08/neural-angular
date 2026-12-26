import { HttpClient } from '@angular/common/http';
import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import type { Stay } from '../app/core/models';

// #region solution
@Component({
  selector: 'app-compare-stays',
  template: `
    @if (stays.hasValue()) {
      @for (stay of stays.value(); track stay.id) {
        <p>{{ stay.title }}: {{ stay.pricePerNight }} USD</p>
      }
    } @else if (stays.error()) {
      <p role="alert">We could not load the comparison.</p>
    }
  `,
})
export class CompareStays {
  private readonly http = inject(HttpClient);

  readonly ids = input.required<string[]>();

  protected readonly stays = rxResource({
    // undefined means "nothing to load yet".
    params: () => (this.ids().length ? this.ids() : undefined),
    stream: ({ params }) =>
      forkJoin(params.map((id) => this.http.get<Stay>(`/api/stays/${id}`))),
  });
}
// #endregion
