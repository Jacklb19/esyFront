import { Injectable, Injector, inject } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TokenStorageService } from './token-storage.service';
import { AuthApiService } from './auth-api.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private readonly injector = inject(Injector);
  private readonly tokenStorage = inject(TokenStorageService);
  private refreshing = false;

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (!this.isApiRequest(req.url)) {
      return next.handle(req);
    }

    const isAuthEndpoint =
      req.url.includes('/auth/login') || req.url.includes('/auth/refresh');

    let authReq = req;
    const token = this.tokenStorage.getAccessToken();
    if (token && !isAuthEndpoint) {
      authReq = req.clone({
        setHeaders: { Authorization: `Bearer ${token}` }
      });
    }

    return next.handle(authReq).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401 || isAuthEndpoint || this.refreshing) {
          return throwError(() => error);
        }

        const refreshToken = this.tokenStorage.getRefreshToken();
        if (!refreshToken) {
          this.injector.get(AuthApiService).logout();
          return throwError(() => error);
        }

        this.refreshing = true;
        const authApi = this.injector.get(AuthApiService);
        return authApi.refreshToken().pipe(
          switchMap(() => {
            this.refreshing = false;
            const newToken = this.tokenStorage.getAccessToken();
            const retryReq = req.clone({
              setHeaders: { Authorization: `Bearer ${newToken ?? ''}` }
            });
            return next.handle(retryReq);
          }),
          catchError((refreshError) => {
            this.refreshing = false;
            authApi.logout();
            return throwError(() => refreshError);
          })
        );
      })
    );
  }

  private isApiRequest(url: string): boolean {
    return url.startsWith(environment.apiUrl);
  }
}
