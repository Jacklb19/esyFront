import { UserRole } from '../../core/models/user-role.model';

export function canManageProperties(role: UserRole | null | undefined): boolean {
  return role === 'ADMIN' || role === 'OWNER';
}

export function canManageContracts(role: UserRole | null | undefined): boolean {
  return role === 'ADMIN' || role === 'OWNER';
}

/** Backend: registrar pago lo hace el inquilino (o admin). */
export function canRegisterPayment(role: UserRole | null | undefined): boolean {
  return role === 'TENANT' || role === 'ADMIN';
}

export function canManageUsers(role: UserRole | null | undefined): boolean {
  return role === 'ADMIN';
}

export function canViewReports(role: UserRole | null | undefined): boolean {
  return role === 'ADMIN' || role === 'OWNER';
}

export function dashboardPathForRole(role: UserRole): string {
  return role === 'TENANT' ? '/dashboard/tenant' : '/dashboard';
}

export function canApplyToRent(role: UserRole | null | undefined): boolean {
  return role === 'TENANT';
}

export function canReviewApplications(role: UserRole | null | undefined): boolean {
  return role === 'ADMIN' || role === 'OWNER';
}

export function canManagePropertyList(role: UserRole | null | undefined): boolean {
  return canManageProperties(role);
}
