import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Contract } from '../../core/models/contract.model';
import { Payment } from '../../core/models/payment.model';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { PaymentsApiService } from '../../core/services/payments-api.service';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { FIGMA_ASSETS } from '../../shared/constants/figma-assets';
import { mapApiError } from '../../shared/utils/api-error.mapper';

export interface DashboardActivity {
  property: string;
  details: string;
  activity: string;
  dateLabel: string;
  status: string;
  statusClass: string;
  sortKey: number;
}

@Component({
  selector: 'app-admin-dashboard-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './admin-dashboard-page.component.html',
  styleUrl: './admin-dashboard-page.component.scss'
})
export class AdminDashboardPageComponent implements OnInit {
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly contractsApi = inject(ContractsApiService);
  private readonly paymentsApi = inject(PaymentsApiService);

  loading = true;
  errorMessage = '';

  propertiesCount = 0;
  activeContractsCount = 0;
  pendingPaymentsTotal = 0;
  pendingPaymentsCurrency = 'COP';
  expiringContracts = 0;
  pendingPercent = 12;
  recentActivities: DashboardActivity[] = [];
  readonly assets = FIGMA_ASSETS;

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      properties: this.propertiesApi.getProperties(),
      contracts: this.contractsApi.getContractsForSession(),
      payments: this.paymentsApi.getPaymentsForSession()
    }).subscribe({
      next: ({ properties, contracts, payments }) => {
        this.propertiesCount = properties.length;
        this.activeContractsCount = contracts.filter((c) => c.status === 'ACTIVE').length;
        this.expiringContracts = this.countExpiringContracts(contracts);
        this.computePendingPayments(payments);
        this.recentActivities = this.buildRecentActivities(contracts, payments);
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  formatMoney(amount: number, currency = this.pendingPaymentsCurrency): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0
    }).format(amount);
  }

  private countExpiringContracts(contracts: Contract[]): number {
    const now = Date.now();
    const in30Days = now + 30 * 24 * 60 * 60 * 1000;
    return contracts.filter((c) => {
      if (c.status !== 'ACTIVE') {
        return false;
      }
      const end = new Date(c.endDate).getTime();
      return !Number.isNaN(end) && end >= now && end <= in30Days;
    }).length;
  }

  private computePendingPayments(payments: Payment[]): void {
    const pending = payments.filter((p) => p.status === 'LATE');
    this.pendingPaymentsTotal = pending.reduce(
      (sum, p) => sum + p.amount + (p.lateFeeAmount ?? 0),
      0
    );
    this.pendingPaymentsCurrency = pending[0]?.currency ?? payments[0]?.currency ?? 'COP';
  }

  private buildRecentActivities(contracts: Contract[], payments: Payment[]): DashboardActivity[] {
    const contractById = new Map(contracts.map((c) => [c.id, c]));
    const items: DashboardActivity[] = [];

    for (const payment of payments) {
      const contract = contractById.get(payment.contractId);
      items.push({
        property: contract?.propertyAddress ?? `Contrato #${payment.contractId}`,
        details: contract?.tenantName ?? 'Inquilino',
        activity: payment.status === 'ON_TIME' ? 'Pago Recibido' : 'Pago de Alquiler',
        dateLabel: this.formatDate(payment.paymentDate),
        status: this.paymentStatusLabel(payment.status),
        statusClass: this.paymentStatusClass(payment.status),
        sortKey: this.toSortKey(payment.paymentDate)
      });
    }

    for (const contract of contracts) {
      items.push({
        property: contract.propertyAddress ?? `Propiedad #${contract.propertyId}`,
        details: contract.tenantName,
        activity:
          contract.status === 'ACTIVE' ? 'Renovación de Contrato' : 'Actualización de Contrato',
        dateLabel: this.formatDate(contract.startDate),
        status: this.contractStatusLabel(contract.status),
        statusClass: this.contractStatusClass(contract.status),
        sortKey: this.toSortKey(contract.startDate)
      });
    }

    return items
      .sort((a, b) => b.sortKey - a.sortKey)
      .slice(0, 8);
  }

  private formatPaymentMonth(month: string): string {
    const [year, monthNum] = month.split('-').map(Number);
    if (!year || !monthNum) {
      return month;
    }
    return new Date(year, monthNum - 1, 1).toLocaleDateString('es-CO', {
      month: 'long',
      year: 'numeric'
    });
  }

  private formatDate(value: string): string {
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

  private toSortKey(value: string): number {
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? 0 : time;
  }

  private paymentStatusLabel(status: Payment['status']): string {
    return status === 'LATE' ? 'Atrasado' : 'A tiempo';
  }

  private paymentStatusClass(status: Payment['status']): string {
    return status === 'LATE' ? 'status-late' : 'status-paid';
  }

  private contractStatusLabel(status: Contract['status']): string {
    switch (status) {
      case 'ACTIVE':
        return 'Activo';
      case 'EXPIRED':
        return 'Vencido';
      case 'CANCELLED':
        return 'Cancelado';
      default:
        return 'Pendiente';
    }
  }

  private contractStatusClass(status: Contract['status']): string {
    switch (status) {
      case 'ACTIVE':
        return 'status-active';
      case 'EXPIRED':
        return 'status-expired';
      case 'CANCELLED':
        return 'status-cancelled';
      default:
        return 'status-pending';
    }
  }
}
