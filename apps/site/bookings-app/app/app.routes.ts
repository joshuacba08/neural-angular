import { httpResource } from '@angular/common/http';
import type { Routes } from '@angular/router';
import type { Stay } from './core/models';
import { RouteError } from './shared/route-error';

// #region labs
const labs: Routes = [
  {
    path: 'stays/:id',
    title: 'Lab · Router resources',
    resources: ({ params }) => ({
      stay: httpResource<Stay>(() => `/api/stays/${params()['id']}`),
    }),
    loadComponent: () =>
      import('./labs/resolved-stay-page').then((m) => m.ResolvedStayPage),
  },
  {
    path: 'crash',
    title: 'Lab · Route error boundary',
    errorComponent: RouteError,
    loadComponent: () => import('./labs/crash-page').then((m) => m.CrashPage),
  },
  {
    path: '',
    title: 'Labs',
    loadComponent: () => import('./labs/labs-page').then((m) => m.LabsPage),
  },
];
// #endregion

// #region routes
export const routes: Routes = [
  {
    path: '',
    title: 'Find a stay',
    loadComponent: () =>
      import('./stays/search-page').then((m) => m.SearchPage),
  },
  {
    path: 'stays/:id',
    title: 'Stay',
    loadComponent: () => import('./stays/stay-page').then((m) => m.StayPage),
  },
  {
    path: 'trips',
    title: 'Your trips',
    loadComponent: () =>
      import('./bookings/trips-page').then((m) => m.TripsPage),
  },
  { path: 'labs', children: labs },
  {
    path: '**',
    title: 'Not found',
    loadComponent: () =>
      import('./shared/not-found-page').then((m) => m.NotFoundPage),
  },
];
// #endregion
