import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RentalApplication } from '../../core/models/rental-application.model';
import { RentalApplicationsApiService } from '../../core/services/rental-applications-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import {
  rentalApplicationStatusClass,
  rentalApplicationStatusLabel
} from '../../shared/utils/status-labels';
import { DateCoPipe } from '../../shared/pipes/date-co.pipe';

@Component({
  selector: 'app-tenant-applications-page',
  standalone: true,
  imports: [RouterLink, DateCoPipe],
  templateUrl: './tenant-applications-page.component.html',
  styleUrl: './tenant-applications-page.component.scss'
})
export class TenantApplicationsPageComponent implements OnInit {
  private readonly applicationsApi = inject(RentalApplicationsApiService);
  private readonly authState = inject(AuthStateService);

  applications: RentalApplication[] = [];
  loading = false;
  cancellingId: number | null = null;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const user = this.authState.getCurrentUser();
    if (!user) {
      this.errorMessage = 'No hay sesión activa.';
      return;
    }
    this.loading = true;
    this.applicationsApi.getByTenant(user.id).subscribe({
      next: (data) => {
        this.applications = data;
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  cancel(application: RentalApplication): void {
    if (application.status !== 'PENDING') {
      return;
    }
    if (!confirm('¿Cancelar esta solicitud?')) {
      return;
    }
    this.cancellingId = application.id;
    this.errorMessage = '';
    this.applicationsApi.cancel(application.id).subscribe({
      next: () => {
        this.cancellingId = null;
        this.successMessage = 'Solicitud cancelada.';
        this.load();
      },
      error: (error) => {
        this.cancellingId = null;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  statusLabel(status: RentalApplication['status']): string {
    return rentalApplicationStatusLabel(status);
  }

  statusClass(status: RentalApplication['status']): string {
    return rentalApplicationStatusClass(status);
  }
}
