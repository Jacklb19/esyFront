import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStateService } from '../auth/auth-state.service';
import { UserRole } from '../models/user-role.model';
import { dashboardPathForRole } from '../../shared/utils/permission.utils';

export const roleGuard: CanActivateFn = (route) => {
  const authState = inject(AuthStateService);
  const router = inject(Router);
  const expectedRoles = (route.data['roles'] as UserRole[]) ?? [];
  const user = authState.getCurrentUser();

  if (!user) {
    return router.createUrlTree(['/login']);
  }

  if (!expectedRoles.length || expectedRoles.includes(user.role)) {
    return true;
  }

  return router.createUrlTree([dashboardPathForRole(user.role)]);
};
