import { Route } from '@angular/router';
import {
  AccountPage,
  DocsPage,
  HomePage,
  NotFoundPage,
  ProductPage,
  StudioPage,
} from './route-pages';
import {
  ConcurrencyPage,
  DataPrivatePage,
  DataPublicPage,
  HydrationBasicPage,
  HydrationClientOnlyPage,
  HydrationEventReplayPage,
  HydrationIdlePage,
  HydrationInteractionPage,
  HydrationViewportPage,
  SecurityCanaryPage,
} from './validation-pages';

export const appRoutes: Route[] = [
  { path: '', component: HomePage, title: 'Neural Angular SSR' },
  { path: 'docs', component: DocsPage, title: 'SSR documentation' },
  { path: 'product/:slug', component: ProductPage, title: 'SSR product route' },
  {
    path: 'products/new',
    loadComponent: () =>
      import('./new-product.page').then((m) => m.NewProductPage),
    title: 'New product',
  },
  {
    path: 'products/:id',
    loadComponent: () =>
      import('./contract-product.page').then((m) => m.ContractProductPage),
    data: { base: '/products', mode: 'CSR / HttpClient' },
    title: 'Product from a shared contract',
  },
  {
    path: 'ssr/products/:id',
    loadComponent: () =>
      import('./contract-product.page').then((m) => m.ContractProductPage),
    data: { base: '/ssr/products', mode: 'SSR / local API' },
    title: 'Product rendered on the server',
  },
  {
    path: 'ssr/account',
    loadComponent: () =>
      import('./ssr-account.page').then((m) => m.SsrAccountPage),
    title: 'Private read rendered on the server',
  },
  {
    path: 'express/products/:id',
    loadComponent: () =>
      import('../comparison/express-product.page').then(
        (m) => m.ExpressProductPage,
      ),
    title: 'Product from a handwritten Express route',
  },
  { path: 'account', component: AccountPage, title: 'Private account route' },
  { path: 'studio', component: StudioPage, title: 'CSR studio route' },
  { path: 'hydration/basic', component: HydrationBasicPage, title: 'Basic hydration' },
  { path: 'hydration/event-replay', component: HydrationEventReplayPage, title: 'Event replay' },
  { path: 'hydration/interaction', component: HydrationInteractionPage, title: 'Hydrate on interaction' },
  { path: 'hydration/viewport', component: HydrationViewportPage, title: 'Hydrate on viewport' },
  { path: 'hydration/idle', component: HydrationIdlePage, title: 'Hydrate on idle' },
  { path: 'hydration/client-only', component: HydrationClientOnlyPage, title: 'Client-only hydration' },
  { path: 'data/public', component: DataPublicPage, title: 'Public data transfer cache' },
  { path: 'data/private', component: DataPrivatePage, title: 'Private data transfer cache' },
  { path: 'security/canary', component: SecurityCanaryPage, title: 'Server secrets' },
  { path: 'concurrency', component: ConcurrencyPage, title: 'Concurrent SSR isolation' },
  { path: 'not-found', component: NotFoundPage, title: 'Not found' },
  { path: '**', component: NotFoundPage, title: 'Not found' },
];
