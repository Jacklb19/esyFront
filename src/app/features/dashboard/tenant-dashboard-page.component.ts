import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { Contract } from '../../core/models/contract.model';
import { Maintenance } from '../../core/models/maintenance.model';
import { Payment } from '../../core/models/payment.model';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { MaintenanceApiService } from '../../core/services/maintenance-api.service';
import { PaymentsApiService } from '../../core/services/payments-api.service';
import { RentalApplicationsApiService } from '../../core/services/rental-applications-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';

@Component({
  selector: 'app-tenant-dashboard-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './tenant-dashboard-page.component.html',
  styleUrl: './tenant-dashboard-page.component.scss'
})
export class TenantDashboardPageComponent implements OnInit {
  private readonly authState = inject(AuthStateService);
  private readonly contractsApi = inject(ContractsApiService);
  private readonly paymentsApi = inject(PaymentsApiService);
  private readonly maintenanceApi = inject(MaintenanceApiService);
  private readonly applicationsApi = inject(RentalApplicationsApiService);

  loading = true;
  errorMessage = '';

  tenantName = '';
  activeContract: Contract | null = null;
  upcomingPayments: Payment[] = [];
  maintenanceRequestsCount = 0;
  pendingApplicationsCount = 0;

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    const user = this.authState.getCurrentUser();
    if (!user) {
      this.loading = false;
      this.errorMessage = 'No se encontró la sesión del inquilino.';
      return;
    }

    this.tenantName = user.fullName;
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      contracts: this.contractsApi.getContractsByTenant(user.id),
      applications: this.applicationsApi.getByTenant(user.id)
    })
      .pipe(
        switchMap(({ contracts, applications }) => {
          this.pendingApplicationsCount = applications.filter(
            (a) => a.status === 'PENDING'
          ).length;

          const active =
            contracts.find(
              (c) => c.status === 'ACTIVE' || c.status === 'EXPIRING_SOON'
            ) ?? null;
          this.activeContract = active;

          if (!active) {
            return of({ payments: [] as Payment[], maintenance: [] as Maintenance[] });
          }

          return forkJoin({
            payments: this.paymentsApi.getPaymentsByContract(active.id),
            maintenance: this.maintenanceApi.getByContract(active.id)
          });
        })
      )
      .subscribe({
        next: ({ payments, maintenance }) => {
          this.upcomingPayments = payments.filter((p) => p.status === 'LATE')
            .sort((a, b) => a.paymentMonth.localeCompare(b.paymentMonth))
            .slice(0, 5);
          this.maintenanceRequestsCount = maintenance.filter(
            (m) => m.status === 'OPEN' || m.status === 'IN_PROGRESS'
          ).length;
          this.loading = false;
        },
        error: (error) => {
          this.loading = false;
          this.errorMessage = mapApiError(error);
        }
      });
  }

  formatMoney(amount: number, currency?: string): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: currency ?? this.activeContract?.monthlyRentCurrency ?? 'COP',
      maximumFractionDigits: 0
    }).format(amount);
  }

  formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString('es-CO', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  formatPaymentMonth(month: string): string {
    const [year, monthNum] = month.split('-').map(Number);
    if (!year || !monthNum) {
      return month;
    }
    return new Date(year, monthNum - 1, 1).toLocaleDateString('es-CO', {
      month: 'long',
      year: 'numeric'
    });
  }

  paymentStatusLabel(status: Payment['status']): string {
    return status === 'LATE' ? 'Atrasado' : 'A tiempo';
  }

  paymentStatusClass(status: Payment['status']): string {
    return status === 'LATE' ? 'status-late' : 'status-paid';
  }
}
