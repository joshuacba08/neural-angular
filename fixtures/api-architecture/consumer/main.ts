import { Component, signal } from '@angular/core';
import {
  httpResource,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { decode, url } from '@probe/product/contracts';

@Component({
  selector: 'probe-root',
  template: `
    <button (click)="id.set('42')">Product</button>
    <button (click)="id.set('bad')">Invalid</button>
    <button (click)="id.set('404')">Missing</button>
    <output>
      @if (item.error()) {
        error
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
  readonly item = httpResource(() => url({ id: this.id() }), { parse: decode });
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
