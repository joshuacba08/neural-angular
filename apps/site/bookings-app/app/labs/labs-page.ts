import { httpResource } from '@angular/common/http';
import { Component, debounced, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Stay } from '../core/models';
import { NightlyRate } from './nightly-rate';

@Component({
  selector: 'app-labs-page',
  imports: [NightlyRate, RouterLink],
  template: `
    <h1>Labs</h1>
    <p>Developer preview and experimental APIs. They can still change.</p>

    <section>
      <h2>Router resources and route errors</h2>
      <ul>
        <li><a routerLink="stays/born-duplex">A stay loaded by its route</a></li>
        <li><a routerLink="stays/nowhere">A stay that does not exist</a></li>
        <li><a routerLink="crash">A page that crashes</a></li>
      </ul>
    </section>

    <section>
      <h2>&#64;boundary</h2>
      <!-- #region boundary -->
      @boundary {
        <app-nightly-rate [broken]="broken()" />
      } @error (let error) {
        <div class="notice" role="alert">
          <p>{{ error.message }}</p>
          <button type="button" (click)="broken.set(false); $reset()">
            Repair and retry
          </button>
        </div>
      }
      <!-- #endregion -->
      <button type="button" (click)="broken.set(true)">Break the widget</button>
    </section>

    <section>
      <h2>debounced()</h2>
      <label>
        City
        <input #box type="search" (input)="text.set(box.value)" />
      </label>
      <p role="status">
        @if (term.isLoading()) {
          Waiting for you to stop typing…
        } @else if (matches.hasValue()) {
          {{ matches.value().length }} stays
        } @else {
          Type a city
        }
      </p>
    </section>
  `,
})
export class LabsPage {
  protected readonly broken = signal(false);

  // #region debounced
  protected readonly text = signal('');
  protected readonly term = debounced(this.text, 400);

  protected readonly matches = httpResource<Stay[]>(({ chain }) => {
    const city = chain(this.term);
    return city ? { url: '/api/stays', params: { city } } : undefined;
  });
  // #endregion
}
