import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';
import { AppShellComponent } from './shared/layout/app-shell.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
    canActivate: [guestGuard]
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register-page.component').then((m) => m.RegisterPageComponent),
    canActivate: [guestGuard]
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password-page.component').then((m) => m.ForgotPasswordPageComponent),
    canActivate: [guestGuard]
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password-page.component').then((m) => m.ResetPasswordPageComponent),
    canActivate: [guestGuard]
  },
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/admin-dashboard-page.component').then(
            (m) => m.AdminDashboardPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'OWNER'] }
      },
      {
        path: 'dashboard/tenant',
        loadComponent: () =>
          import('./features/dashboard/tenant-dashboard-page.component').then(
            (m) => m.TenantDashboardPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['TENANT'] }
      },
      {
        path: 'marketplace',
        loadComponent: () =>
          import('./features/marketplace/marketplace-page.component').then(
            (m) => m.MarketplacePageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['TENANT'] }
      },
      {
        path: 'marketplace/:id',
        loadComponent: () =>
          import('./features/marketplace/marketplace-detail-page.component').then(
            (m) => m.MarketplaceDetailPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['TENANT'] }
      },
      {
        path: 'my-applications',
        loadComponent: () =>
          import('./features/rental-applications/tenant-applications-page.component').then(
            (m) => m.TenantApplicationsPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['TENANT'] }
      },
      {
        path: 'applications',
        loadComponent: () =>
          import('./features/rental-applications/owner-applications-page.component').then(
            (m) => m.OwnerApplicationsPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'OWNER'] }
      },
      {
        path: 'properties',
        loadComponent: () =>
          import('./features/properties/properties-list-page.component').then(
            (m) => m.PropertiesListPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'OWNER'] }
      },
      {
        path: 'properties/new',
        loadComponent: () =>
          import('./features/properties/property-form-page.component').then(
            (m) => m.PropertyFormPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'OWNER'] }
      },
      {
        path: 'properties/:id/edit',
        loadComponent: () =>
          import('./features/properties/property-form-page.component').then(
            (m) => m.PropertyFormPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'OWNER'] }
      },
      {
        path: 'properties/:id',
        loadComponent: () =>
          import('./features/properties/property-detail-page.component').then(
            (m) => m.PropertyDetailPageComponent
          )
      },
      {
        path: 'contracts',
        loadComponent: () =>
          import('./features/contracts/contracts-list-page.component').then(
            (m) => m.ContractsListPageComponent
          )
      },
      {
        path: 'contracts/new',
        loadComponent: () =>
          import('./features/contracts/contract-form-page.component').then(
            (m) => m.ContractFormPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'OWNER'] }
      },
      {
        path: 'contracts/:id/cancel',
        loadComponent: () =>
          import('./features/contracts/contract-cancel-page.component').then(
            (m) => m.ContractCancelPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'OWNER'] }
      },
      {
        path: 'contracts/:id',
        loadComponent: () =>
          import('./features/contracts/contract-detail-page.component').then(
            (m) => m.ContractDetailPageComponent
          )
      },
      {
        path: 'payments',
        loadComponent: () =>
          import('./features/payments/payments-list-page.component').then(
            (m) => m.PaymentsListPageComponent
          )
      },
      {
        path: 'payments/new',
        loadComponent: () =>
          import('./features/payments/payment-form-page.component').then(
            (m) => m.PaymentFormPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['TENANT', 'ADMIN'] }
      },
      {
        path: 'payments/:id',
        loadComponent: () =>
          import('./features/payments/payment-detail-page.component').then(
            (m) => m.PaymentDetailPageComponent
          )
      },
      {
        path: 'maintenance',
        loadComponent: () =>
          import('./features/maintenance/maintenance-list-page.component').then(
            (m) => m.MaintenanceListPageComponent
          )
      },
      {
        path: 'maintenance/new',
        loadComponent: () =>
          import('./features/maintenance/maintenance-form-page.component').then(
            (m) => m.MaintenanceFormPageComponent
          )
      },
      {
        path: 'maintenance/:id',
        loadComponent: () =>
          import('./features/maintenance/maintenance-detail-page.component').then(
            (m) => m.MaintenanceDetailPageComponent
          )
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/users/users-list-page.component').then(
            (m) => m.UsersListPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] }
      },
      {
        path: 'users/tenants',
        loadComponent: () =>
          import('./features/users/tenant-list-page.component').then(
            (m) => m.TenantListPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'OWNER'] }
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/users/profile-page.component').then((m) => m.ProfilePageComponent)
      },
      {
        path: 'reports/payments',
        loadComponent: () =>
          import('./features/reports/payments-report-page.component').then(
            (m) => m.PaymentsReportPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'OWNER'] }
      },
      {
        path: 'reports/monthly-income',
        loadComponent: () =>
          import('./features/reports/monthly-income-report-page.component').then(
            (m) => m.MonthlyIncomeReportPageComponent
          ),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'OWNER'] }
      }
    ]
  },
  { path: '**', redirectTo: 'login' }
];
