import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthLoginResponse, AuthTokens, LoginRequest } from '../models/auth.model';
import { RegisterRequest } from '../models/auth.model';
import { User } from '../models/user.model';
import { UserRole } from '../models/user-role.model';
import { TokenStorageService } from './token-storage.service';
import { AuthStateService } from './auth-state.service';

/** Variantes posibles del JSON de autenticación. */
type AuthResponseRaw = {
  token?: string;
  accessToken?: string;
  access_token?: string;
  refreshToken?: string;
  refresh_token?: string;
  user?: {
    id?: number | string;
    fullName?: string;
    email?: string;
    phone?: string;
    role?: UserRole | string;
  };
};

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);
  /** Sin interceptores: evita bloqueo circular en login/refresh. */
  private readonly authHttp = new HttpClient(inject(HttpBackend));
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly authState = inject(AuthStateService);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  login(credentials: LoginRequest): Observable<AuthTokens> {
    return this.authHttp.post<AuthResponseRaw>(`${this.baseUrl}/login`, credentials).pipe(
      map((response) => this.parseAuthResponse(response)),
      tap(({ tokens, user }) => this.persistSession(tokens, user)),
      map(({ tokens }) => tokens)
    );
  }

  register(payload: RegisterRequest): Observable<User> {
    return this.http.post<User>(`${environment.apiUrl}/users`, payload);
  }

  refreshToken(): Observable<AuthTokens> {
    const refreshToken = this.tokenStorage.getRefreshToken();
    return this.authHttp.post<AuthResponseRaw>(`${this.baseUrl}/refresh`, { refreshToken }).pipe(
      map((response) => this.parseAuthResponse(response)),
      tap(({ tokens, user }) => this.persistSession(tokens, user)),
      map(({ tokens }) => tokens)
    );
  }

  logout(): void {
    this.tokenStorage.clear();
    this.authState.clearCurrentUser();
  }

  forgotPassword(email: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/forgot-password`, { email });
  }

  resetPassword(payload: any): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/reset-password`, payload);
  }

  persistSession(tokens: AuthTokens, user: User): void {
    this.tokenStorage.saveAccessToken(tokens.accessToken);
    this.tokenStorage.saveRefreshToken(tokens.refreshToken);
    this.tokenStorage.saveUser(user);
    this.authState.setCurrentUser(user);
  }

  private parseAuthResponse(response: AuthResponseRaw): { tokens: AuthTokens; user: User } {
    const accessToken = response.token ?? response.accessToken ?? response.access_token;
    const refreshToken = response.refreshToken ?? response.refresh_token;

    if (!accessToken || !refreshToken) {
      throw new Error('INVALID_TOKEN_RESPONSE');
    }

    const user = this.mapUser(response.user);
    if (!user) {
      throw new Error('INVALID_TOKEN_RESPONSE');
    }

    return {
      tokens: { accessToken, refreshToken },
      user
    };
  }

  private mapUser(raw: AuthResponseRaw['user']): User | null {
    if (!raw?.id || !raw.email || !raw.role) {
      return null;
    }
    return {
      id: Number(raw.id),
      fullName: raw.fullName ?? '',
      email: raw.email,
      phone: raw.phone ?? '',
      role: raw.role as UserRole
    };
  }
}
