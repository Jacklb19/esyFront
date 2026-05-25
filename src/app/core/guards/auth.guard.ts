import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { filter, map, take } from 'rxjs/operators';
import { AuthStateService } from '../auth/auth-state.service';
import { TokenStorageService } from '../auth/token-storage.service';

export const authGuard: CanActivateFn = () => {
  const authState = inject(AuthStateService);
  const tokenStorage = inject(TokenStorageService);
  const router = inject(Router);

  const decide = (): boolean | UrlTree => {
    if (authState.getCurrentUser()) {
      return true;
    }

    const token = tokenStorage.getAccessToken();
    if (token) {
      authState.hydrateFromAccessToken(token);
      if (authState.getCurrentUser()) {
        return true;
      }
      tokenStorage.clear();
    }

    return router.createUrlTree(['/login']);
  };

  if (authState.isSessionReady()) {
    return decide();
  }

  return authState.sessionReady$.pipe(
    filter((ready) => ready),
    take(1),
    map(() => decide())
  );
};
