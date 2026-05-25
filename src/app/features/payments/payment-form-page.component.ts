import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Contract } from '../../core/models/contract.model';
import { Payment, PaymentCreateRequest } from '../../core/models/payment.model';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { PaymentsApiService } from '../../core/services/payments-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { parsePositiveInt } from '../../shared/validation/input-sanitizer';
import { PATTERNS } from '../../shared/validation/validation.constants';

@Component({
  selector: 'app-payment-form-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './payment-form-page.component.html',
  styleUrl: './payment-form-page.component.scss'
})
export class PaymentFormPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly paymentsApi = inject(PaymentsApiService);
  private readonly contractsApi = inject(ContractsApiService);

  contracts: Contract[] = [];
  existingPayments: Payment[] = [];
  contract: Contract | null = null;

  contractId = 0;
  paymentMonth = '';
  amount = 0;
  currency = 'COP';
  paymentDate = '';

  loading = false;
  loadingRefs = false;
  errorMessage = '';
  duplicateMonthError = '';

  ngOnInit(): void {
    this.paymentDate = new Date().toISOString().slice(0, 10);
    this.route.queryParamMap.subscribe((params) => {
      const contractId = parsePositiveInt(params.get('contractId'));
      if (contractId) {
        this.contractId = contractId;
        this.loadContract(contractId);
        this.loadExistingPayments(contractId);
      }
      this.loadContracts();
    });
  }

  get contractBlocked(): boolean {
    return !!this.contract && (this.contract.status === 'CANCELLED' || this.contract.status === 'EXPIRED');
  }

  get blockMessage(): string {
    if (!this.contract) {
      return '';
    }
    if (this.contract.status === 'CANCELLED') {
      return 'No se pueden registrar pagos en un contrato cancelado.';
    }
    if (this.contract.status === 'EXPIRED') {
      return 'No se pueden registrar pagos en un contrato vencido.';
    }
    return '';
  }

  loadContracts(): void {
    this.loadingRefs = true;
    this.contractsApi.getContractsForSession().subscribe({
      next: (data) => {
        this.contracts = data.filter(
          (c) => c.status === 'ACTIVE' || c.status === 'EXPIRING_SOON'
        );
        this.loadingRefs = false;
      },
      error: (error) => {
        this.loadingRefs = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  loadContract(id: number): void {
    this.contractsApi.getContract(id).subscribe({
      next: (data) => {
        this.contract = data;
        this.amount = data.monthlyRentAmount;
        this.currency = data.monthlyRentCurrency;
      },
      error: (error) => {
        this.errorMessage = mapApiError(error);
      }
    });
  }

  loadExistingPayments(contractId: number): void {
        this.paymentsApi.getPaymentsByContract(contractId).subscribe({
      next: (data) => {
        this.existingPayments = data;
        this.validateDuplicateMonth();
      },
      error: () => {
        this.existingPayments = [];
      }
    });
  }

  onContractChange(): void {
    this.duplicateMonthError = '';
    if (!this.contractId) {
      this.contract = null;
      this.existingPayments = [];
      return;
    }
    this.loadContract(this.contractId);
    this.loadExistingPayments(this.contractId);
  }

  onPaymentMonthChange(): void {
    this.validateDuplicateMonth();
  }

  validateDuplicateMonth(): void {
    if (!this.paymentMonth || !this.contractId) {
      this.duplicateMonthError = '';
      return;
    }
    const exists = this.existingPayments.some(
      (p) => p.contractId === this.contractId && p.paymentMonth === this.paymentMonth
    );
    this.duplicateMonthError = exists
      ? `Ya existe un pago registrado para el mes ${this.paymentMonth} en este contrato.`
      : '';
  }

  onSubmit(form: NgForm): void {
    this.validateDuplicateMonth();
    if (form.invalid || this.contractBlocked || this.duplicateMonthError) {
      form.control.markAllAsTouched();
      return;
    }

    if (!Number.isInteger(this.contractId) || this.contractId <= 0) {
      this.errorMessage = 'Selecciona un contrato válido.';
      return;
    }
    if (!PATTERNS.paymentMonth.test(this.paymentMonth)) {
      this.errorMessage = 'El mes de pago debe tener formato AAAA-MM.';
      return;
    }
    if (!PATTERNS.isoDate.test(this.paymentDate) || this.amount <= 0) {
      this.errorMessage = 'Revisa la fecha y el monto del pago.';
      return;
    }

    const payload: PaymentCreateRequest = {
      contractId: this.contractId,
      paymentMonth: this.paymentMonth,
      amount: this.amount,
      currency: this.currency,
      paymentDate: this.paymentDate
    };

    this.loading = true;
    this.errorMessage = '';
    this.paymentsApi.createPayment(payload).subscribe({
      next: (payment) => {
        this.loading = false;
        this.router.navigate(['/payments', payment.id], {
          queryParams: { contractId: payment.contractId },
          state: { payment }
        });
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  onCancel(): void {
    if (this.contractId) {
      this.router.navigate(['/payments'], { queryParams: { contractId: this.contractId } });
    } else {
      this.router.navigate(['/payments']);
    }
  }
}
