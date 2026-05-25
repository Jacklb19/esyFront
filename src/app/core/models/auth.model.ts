import { UserRole } from './user-role.model';
import { User } from './user.model';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/** Respuesta de POST /auth/login y POST /auth/refresh (backend EsyRent). */
export interface AuthLoginResponse {
  token: string;
  refreshToken: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
}
