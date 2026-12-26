import { httpResource } from '@angular/common/http';
import { Component, debounced, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  NButton,
  NCard,
  NMessage,
  NTag,
} from '@neuralangular/angular-ui';
import type { Stay } from '../core/models';
import { NightlyRate } from './nightly-rate';

@Component({
  selector: 'app-labs-page',
  imports: [NButton, NCard, NMessage, NTag, NightlyRate, RouterLink],
  template: `
    <div class="page-head">
      <div>
        <span class="page-kicker">ANGULAR 22.3 PREVIEW LABS</span>
        <h1>Experimental &amp; preview APIs</h1>
        <p class="muted">
          Isolated experiments for features in developer preview — try breaking them safely.
        </p>
      </div>
    </div>

    <div class="labs-grid">
      <n-card variant="elevated">
        <div class="lab-card-inner">
          <n-tag severity="info" rounded value="PREVIEW 22.2 · 22.3" />
          <h2>Router resources &amp; error screens</h2>
          <p class="muted">Load data before leaving the previous route, or isolate fatal screen crashes.</p>
          <ul class="lab-links">
            <li><a routerLink="stays/born-duplex">Born vaulted duplex (route resource) →</a></li>
            <li><a routerLink="stays/nowhere">Missing stay (navigation error redirect) →</a></li>
            <li><a routerLink="crash">Crash route (route errorComponent) →</a></li>
          </ul>
        </div>
      </n-card>

      <n-card variant="elevated">
        <div class="lab-card-inner">
          <n-tag severity="success" rounded value="PREVIEW 22.2" />
          <h2>&#64;boundary containment</h2>
          <p class="muted">Contain a component failure inside one template block and recover with $reset().</p>
          <!-- #region boundary -->
          @boundary {
            <app-nightly-rate [broken]="broken()" />
          } @error (let error) {
            <n-message severity="error" [text]="error.message">
              <n-button variant="outline" size="sm" (click)="broken.set(false); $reset()">
                Repair and retry
              </n-button>
            </n-message>
          }
          <!-- #endregion -->
          <n-button variant="danger" size="sm" (click)="broken.set(true)">
            Break the widget
          </n-button>
        </div>
      </n-card>

      <n-card variant="elevated">
        <div class="lab-card-inner">
          <n-tag severity="warn" rounded value="EXPERIMENTAL 22.0" />
          <h2>debounced() + chain()</h2>
          <p class="muted">Delay a reactive signal and chain an httpResource search behind it.</p>
          <label class="ws-field">
            City
            <input
              #box
              class="ws-input"
              type="text"
              placeholder="Try Lisbon or Cusco…"
              (input)="text.set(box.value)"
            />
          </label>
          <p class="muted" role="status">
            @if (term.isLoading()) {
              Waiting for you to stop typing…
            } @else if (matches.hasValue()) {
              <strong>{{ matches.value().length }}</strong>
              {{ matches.value().length === 1 ? 'matching stay' : 'matching stays' }}
            } @else {
              Type a city to run a chained search
            }
          </p>
        </div>
      </n-card>
    </div>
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
