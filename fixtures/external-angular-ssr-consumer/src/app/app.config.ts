import { ApplicationConfig, Component } from '@angular/core';
import { provideRouter, Routes } from '@angular/router';
import { provideNeuralHydration } from '@neuralangular/angular-ssr';

@Component({
  standalone: true,
  template: '<h1>External SSR fixture</h1>',
})
export class HomePage {}

@Component({
  standalone: true,
  template: '<h1>Product route</h1>',
})
export class ProductPage {}

@Component({
  standalone: true,
  template: '<h1>Dashboard route</h1>',
})
export class DashboardPage {}

export const routes: Routes = [
  { path: '', component: HomePage },
  { path: 'product/:slug', component: ProductPage },
  { path: 'dashboard', component: DashboardPage },
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideNeuralHydration({
      eventReplay: true,
      transferCache: {
        includeHeaders: ['cache-control', 'etag'],
      },
    }),
    provideRouter(routes),
  ],
};
