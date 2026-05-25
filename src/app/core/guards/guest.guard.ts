import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TokenStorageService } from '../auth/token-storage.service';
import { dashboardPathForRole } from '../../shared/utils/permission.utils';
import { AuthStateService } from '../auth/auth-state.service';

export const guestGuard: CanActivateFn = () => {
  const tokenStorage = inject(TokenStorageService);
  const authState = inject(AuthStateService);
  const router = inject(Router);

  const token = tokenStorage.getAccessToken();
  if (!token) {
    return true;
  }

  const user = authState.getCurrentUser();
  if (user) {
    return router.createUrlTree([dashboardPathForRole(user.role)]);
  }

  // Token inválido o sesión no restaurada: permitir login y limpiar token corrupto
  tokenStorage.clear();
  authState.clearCurrentUser();
  return true;
};
