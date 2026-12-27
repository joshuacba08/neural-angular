// Replaces main.ts with --api. Same page, read through the packed client.
import { Component, computed, signal } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { apiResource, toApiError } from '@neuralangular/angular-api/angular';
import { product } from '@probe/product/contracts';

@Component({
  selector: 'probe-root',
  template: `
    <button (click)="id.set('42')">Product</button>
    <button (click)="id.set('bad')">Invalid</button>
    <button (click)="id.set('404')">Missing</button>
    <button (click)="id.set('html')">Fallback</button>
    <button (click)="id.set('down')">Offline</button>
    <button (click)="item.reload()">Reload</button>
    <output>
      @if (failure(); as error) {
        @switch (error.kind) {
          @case ('http') {
            {{ error.status }} {{ error.code }}
          }
          @case ('contract') {
            contract {{ error.code }}
          }
          @default {
            {{ error.kind }}
          }
        }
      } @else if (item.hasValue()) {
        {{ item.value().name }} {{ item.value().price }}
      } @else {
        loading
      }
    </output>
  `,
})
class Probe {
  readonly id = signal('slow');
  readonly item = apiResource(product, () => ({ params: { id: this.id() } }));
  readonly failure = computed(() => toApiError(this.item.error()));
}

bootstrapApplication(Probe, {
  providers: [
    provideHttpClient(
      withInterceptors([
        (req, next) =>
          next(req.clone({ setHeaders: { 'X-Probe': 'angular' } })),
      ]),
    ),
  ],
});
