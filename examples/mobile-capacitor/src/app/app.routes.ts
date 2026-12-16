import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/home-page').then((m) => m.HomePage),
  },
  {
    path: 'chat',
    loadComponent: () => import('./pages/chat-page').then((m) => m.ChatPage),
  },
  {
    path: 'form',
    loadComponent: () => import('./pages/form-page').then((m) => m.FormPage),
  },
  { path: '**', redirectTo: '' },
];
