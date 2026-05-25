import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Payment, PaymentStatus } from '../../core/models/payment.model';
import { PaymentsApiService } from '../../core/services/payments-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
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

  payment: Payment | null = null;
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
      return;
    }

    if (!contractId) {
      this.errorMessage = 'Falta el contrato asociado al pago.';
      this.loading = false;
      return;
    }

    this.loadPayment(id, contractId);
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
}
