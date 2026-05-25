import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Payment, PaymentStatus } from '../../core/models/payment.model';
import { PaymentsApiService } from '../../core/services/payments-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import {
  canRegisterPayment,
  contractAllowsPaymentRegistration
} from '../../shared/utils/permission.utils';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { parsePositiveInt } from '../../shared/validation/input-sanitizer';
import { paymentStatusClass, paymentStatusLabel } from '../../shared/utils/status-labels';

@Component({
  selector: 'app-payment-detail-page',
  standalone: true,
  imports: [RouterLink, DecimalPipe],
  templateUrl: './payment-detail-page.component.html',
  styleUrl: './payment-detail-page.component.scss'
})
export class PaymentDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly paymentsApi = inject(PaymentsApiService);
  private readonly contractsApi = inject(ContractsApiService);
  private readonly authState = inject(AuthStateService);

  payment: Payment | null = null;
  contractAllowsNewPayment = false;
  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    const id = parsePositiveInt(this.route.snapshot.paramMap.get('id'));
    const contractId = parsePositiveInt(this.route.snapshot.queryParamMap.get('contractId'));
    const statePayment = history.state?.['payment'] as Payment | undefined;

    if (!id) {
      this.errorMessage = 'ID de pago no válido.';
      this.loading = false;
      return;
    }

    if (statePayment && statePayment.id === id) {
      this.payment = statePayment;
      this.loading = false;
      this.loadContractPaymentEligibility(statePayment.contractId);
      return;
    }

    if (contractId) {
      this.loadPayment(id, contractId);
      return;
    }

    this.loadPaymentFromSession(id);
  }

  loadPayment(id: number, contractId: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.paymentsApi.findPaymentInSession(id, contractId).subscribe({
      next: (data) => {
        this.payment = data;
        this.loading = false;
        if (!data) {
          this.errorMessage = 'Pago no encontrado.';
        } else {
          this.loadContractPaymentEligibility(data.contractId);
        }
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  /** Fallback cuando se abre /payments/:id sin queryParams (p. ej. enlace directo). */
  private loadPaymentFromSession(paymentId: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.paymentsApi.getPaymentsForSession().subscribe({
      next: (payments) => {
        this.payment = payments.find((p) => p.id === paymentId) ?? null;
        this.loading = false;
        if (!this.payment) {
          this.errorMessage = 'Pago no encontrado.';
        } else {
          this.loadContractPaymentEligibility(this.payment.contractId);
        }
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  getStatusClass(status: PaymentStatus | undefined): string {
    return status ? paymentStatusClass(status) : '';
  }

  statusLabel(status: PaymentStatus | undefined): string {
    return status ? paymentStatusLabel(status) : '';
  }

  get showRegisterAnotherPayment(): boolean {
    return canRegisterPayment(this.authState.getCurrentUser()?.role) && this.contractAllowsNewPayment;
  }

  get newPaymentQueryParams(): { contractId: number } | null {
    if (!this.payment) {
      return null;
    }
    return { contractId: this.payment.contractId };
  }

  private loadContractPaymentEligibility(contractId: number): void {
    this.contractsApi.getContract(contractId).subscribe({
      next: (contract) => {
        this.contractAllowsNewPayment = contractAllowsPaymentRegistration(contract.status);
      },
      error: () => {
        this.contractAllowsNewPayment = false;
      }
    });
  }
}
