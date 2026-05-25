export interface JwtClaims {
  sub?: string;
  userId?: number;
  id?: number;
  email?: string;
  role?: string;
  fullName?: string;
  name?: string;
}

export function decodeJwtPayload(token: string): JwtClaims | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) {
      return null;
    }
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(normalized);
    return JSON.parse(json) as JwtClaims;
  } catch {
    return null;
  }
}
