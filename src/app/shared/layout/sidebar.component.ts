import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthApiService } from '../../core/auth/auth-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { ThemeService } from '../../core/services/theme.service';
import { UserRole } from '../../core/models/user-role.model';
import { IconComponent } from '../components/icon.component';
import { FIGMA_ASSETS } from '../constants/figma-assets';
import {
  canManageProperties,
  canManageUsers,
  canReviewApplications,
  canViewReports
} from '../utils/permission.utils';
import { IconName } from '../components/icon.component';

interface SidebarLink {
  path: string;
  label: string;
  icon: IconName;
  exact?: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  private readonly authApi = inject(AuthApiService);
  readonly authState = inject(AuthStateService);
  private readonly router = inject(Router);
  readonly themeService = inject(ThemeService);

  readonly assets = FIGMA_ASSETS;

  get isDark(): boolean {
    return this.themeService.isDark();
  }

  get user() {
    return this.authState.getCurrentUser();
  }

  get role(): UserRole | undefined {
    return this.user?.role;
  }

  get showUsers(): boolean {
    return canManageUsers(this.role);
  }

  get showReports(): boolean {
    return canViewReports(this.role);
  }

  get showPropertyActions(): boolean {
    return canManageProperties(this.role);
  }

  get showApplicationsInbox(): boolean {
    return canReviewApplications(this.role);
  }

  get navLinks(): SidebarLink[] {
    const role = this.role;
    if (!role) {
      return [];
    }

    if (role === 'TENANT') {
      return [
        { path: '/dashboard/tenant', label: 'Inicio', icon: 'dashboard' },
        { path: '/marketplace', label: 'Explorar', icon: 'properties' },
        { path: '/my-applications', label: 'Mis solicitudes', icon: 'contracts' },
        { path: '/contracts', label: 'Mis contratos', icon: 'contracts' },
        { path: '/payments', label: 'Pagos', icon: 'payments' },
        { path: '/maintenance', label: 'Mantenimiento', icon: 'maintenance' },
        { path: '/profile', label: 'Perfil', icon: 'profile' }
      ];
    }

    const links: SidebarLink[] = [
      { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { path: '/properties', label: 'Propiedades', icon: 'properties' },
      { path: '/contracts', label: 'Contratos', icon: 'contracts' },
      { path: '/payments', label: 'Pagos', icon: 'payments' },
      { path: '/maintenance', label: 'Mantenimiento', icon: 'maintenance' }
    ];

    if (this.showApplicationsInbox) {
      links.splice(2, 0, {
        path: '/applications',
        label: 'Solicitudes',
        icon: 'contracts'
      });
    }

    if (this.showUsers) {
      links.push({ path: '/users', label: 'Usuarios', icon: 'users' });
    }

    if (this.showReports) {
      links.push({ path: '/reports/payments', label: 'Reportes', icon: 'reports' });
    }

    links.push({ path: '/profile', label: 'Perfil', icon: 'profile' });
    return links;
  }

  logout(): void {
    this.authApi.logout();
    this.router.navigate(['/login']);
  }
}
