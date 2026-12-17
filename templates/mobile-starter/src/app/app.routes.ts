import type { Routes } from '@angular/router';

/**
 * The top bar shows the `title` of the route. A route with `parent` shows a
 * back button, and that URL is where it goes if there is no history.
 */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Home',
    loadComponent: () => import('./pages/home-page').then((m) => m.HomePage),
  },
  {
    path: 'tasks',
    title: 'Tasks',
    loadComponent: () => import('./tasks/tasks-page').then((m) => m.TasksPage),
  },
  {
    path: 'tasks/:id',
    title: 'Task',
    data: { parent: '/tasks' },
    loadComponent: () => import('./tasks/task-page').then((m) => m.TaskPage),
  },
  {
    path: 'settings',
    title: 'Settings',
    loadComponent: () =>
      import('./pages/settings-page').then((m) => m.SettingsPage),
  },
  { path: '**', redirectTo: '' },
];
