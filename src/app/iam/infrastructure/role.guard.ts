import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { IamStore } from '../application/iam.store';
import { Role } from '../domain/model/role.enum';

/**
 * Lets only the given roles into a route and sends everyone else to their start page.
 */

export const roleGuard =
  (...roles: Role[]): CanActivateFn =>
  () => {
    const store = inject(IamStore);
    if (store.hasRole(...roles)) return true;
    return inject(Router).createUrlTree([store.hasRole(Role.DRIVER) ? '/inspections' : '/home']);
  };
