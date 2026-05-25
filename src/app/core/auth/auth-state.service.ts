import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { User } from '../models/user.model';
import { TokenStorageService } from './token-storage.service';
import { UsersApiService } from '../services/users-api.service';
import { decodeJwtPayload } from '../../shared/utils/jwt.util';
import { UserRole } from '../models/user-role.model';

@Injectable({ providedIn: 'root' })
export class AuthStateService {
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly usersApi = inject(UsersApiService);
  private readonly currentUserSubject = new BehaviorSubject<User | null>(null);
  private readonly sessionReadySubject = new BehaviorSubject<boolean>(false);

  readonly currentUser$ = this.currentUserSubject.asObservable();
  readonly sessionReady$ = this.sessionReadySubject.asObservable();

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isSessionReady(): boolean {
    return this.sessionReadySubject.value;
  }

  setCurrentUser(user: User | null): void {
    this.currentUserSubject.next(user);
    if (user) {
      this.tokenStorage.saveUser(user);
    }
  }

  clearCurrentUser(): void {
    this.currentUserSubject.next(null);
    this.sessionReadySubject.next(true);
  }

  /** Called at app startup; resolves when session is restored or absent. */
  restoreSession(): Observable<void> {
    const token = this.tokenStorage.getAccessToken();
    if (!token) {
      this.sessionReadySubject.next(true);
      return of(undefined);
    }

    const storedUser = this.tokenStorage.getUser();
    if (storedUser?.id) {
      this.setCurrentUser(storedUser);
      return this.usersApi.getUser(storedUser.id).pipe(
        tap((fresh) => this.setCurrentUser(fresh)),
        catchError(() => of(undefined)),
        tap(() => this.sessionReadySubject.next(true)),
        map(() => undefined)
      );
    }

    const fallback = this.userFromTokenEmail(token);
    if (!fallback) {
      this.tokenStorage.clear();
      this.sessionReadySubject.next(true);
      return of(undefined);
    }

    this.setCurrentUser(fallback);
    this.sessionReadySubject.next(true);
    return of(undefined);
  }

  hydrateFromAccessToken(token: string): void {
    const stored = this.tokenStorage.getUser();
    if (stored) {
      this.setCurrentUser(stored);
      if (stored.id > 0) {
        this.usersApi.getUser(stored.id).subscribe({
          next: (fresh) => this.setCurrentUser(fresh),
          error: () => undefined
        });
      }
      return;
    }

    const fallback = this.userFromTokenEmail(token);
    if (fallback) {
      this.setCurrentUser(fallback);
    }
  }

  /** JWT del backend solo incluye email en `sub`; rol/id vienen del login o localStorage. */
  private userFromTokenEmail(token: string): User | null {
    const claims = decodeJwtPayload(token);
    const email = claims?.sub ?? claims?.email;
    if (!email) {
      return null;
    }
    return {
      id: 0,
      fullName: email,
      email,
      phone: '',
      role: (claims?.role as UserRole) ?? 'TENANT'
    };
  }
}
