import { Routes } from '@angular/router';

const currentSubscription = () =>
  import('./views/current-subscription/current-subscription').then((m) => m.CurrentSubscription);

/**
 * Route tree for the subscription views of the administrator.
 */
export const subscriptionsRoutes: Routes = [
  { path: '', loadComponent: currentSubscription, title: 'titles.subscription' },
];
