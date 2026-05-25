import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Payment, PaymentStatus } from '../../core/models/payment.model';
import { PaymentsApiService } from '../../core/services/payments-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { canRegisterPayment } from '../../shared/utils/permission.utils';
import { paymentStatusClass, paymentStatusLabel } from '../../shared/utils/status-labels';

@Component({
  selector: 'app-payments-list-page',
  standalone: true,
  imports: [FormsModule, RouterLink, DecimalPipe],
  templateUrl: './payments-list-page.component.html',
  styleUrl: './payments-list-page.component.scss'
})
export class PaymentsListPageComponent implements OnInit {
  private readonly paymentsApi = inject(PaymentsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authState = inject(AuthStateService);

  payments: Payment[] = [];
  filteredPayments: Payment[] = [];
  contractIdFilter: number | null = null;
  searchTerm = '';
  selectedStatus: PaymentStatus | '' = '';
  loading = false;
  errorMessage = '';

  currentPage = 1;
  readonly itemsPerPage = 10;

  readonly statusOptions: { value: PaymentStatus | ''; label: string }[] = [
    { value: '', label: 'Todos' },
    { value: 'ON_TIME', label: 'A tiempo' },
    { value: 'LATE', label: 'Atrasado' }
  ];

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const contractIdParam = params.get('contractId');
      this.contractIdFilter = contractIdParam ? +contractIdParam : null;
      this.loadPayments();
    });
  }

  get showNewPaymentButton(): boolean {
    return canRegisterPayment(this.authState.getCurrentUser()?.role);
  }

  get isOwnerView(): boolean {
    const role = this.authState.getCurrentUser()?.role;
    return role === 'OWNER';
  }

  get newPaymentLink(): string[] {
    return ['/payments/new'];
  }

  get newPaymentQueryParams(): { contractId?: number } {
    return this.contractIdFilter ? { contractId: this.contractIdFilter } : {};
  }

  get paginatedPayments(): Payment[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredPayments.slice(start, start + this.itemsPerPage);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredPayments.length / this.itemsPerPage));
  }

  loadPayments(): void {
    this.loading = true;
    this.errorMessage = '';
    this.paymentsApi.getPaymentsForSession(this.contractIdFilter ?? undefined).subscribe({
      next: (data) => {
        this.payments = data;
        this.applyFilters();
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  applyFilters(): void {
    const term = this.searchTerm.trim().toLowerCase();
    this.filteredPayments = this.payments.filter((payment) => {
      const matchesSearch =
        !term ||
        payment.paymentMonth.toLowerCase().includes(term) ||
        String(payment.contractId).includes(term) ||
        String(payment.id).includes(term);
      const matchesStatus = !this.selectedStatus || payment.status === this.selectedStatus;
      return matchesSearch && matchesStatus;
    });
    this.currentPage = 1;
  }

  onSearch(): void {
    this.applyFilters();
  }

  onResetFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.applyFilters();
  }

  clearContractFilter(): void {
    this.router.navigate(['/payments']);
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  getStatusClass(status: PaymentStatus): string {
    return paymentStatusClass(status);
  }

  statusLabel(status: PaymentStatus): string {
    return paymentStatusLabel(status);
  }

  openPayment(payment: Payment): void {
    this.router.navigate(['/payments', payment.id], {
      queryParams: { contractId: payment.contractId },
      state: { payment }
    });
  }
}
