import { Routes } from '@angular/router';

const currentSubscription = () =>
  import('./views/current-subscription/current-subscription').then((m) => m.CurrentSubscription);

const planList = () => import('./views/plan-list/plan-list').then((m) => m.PlanList);

/**
 * Route tree for the subscription views of the administrator.
 */
export const subscriptionsRoutes: Routes = [
  { path: '', loadComponent: currentSubscription, title: 'titles.subscription' },
  { path: 'plans', loadComponent: planList, title: 'titles.plans' },
];
