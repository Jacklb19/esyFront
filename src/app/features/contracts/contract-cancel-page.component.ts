import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Contract } from '../../core/models/contract.model';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import {
  assertNoDangerousPatterns,
  parsePositiveInt,
  sanitizeText
} from '../../shared/validation/input-sanitizer';
import { MAX_LENGTH } from '../../shared/validation/validation.constants';

@Component({
  selector: 'app-contract-cancel-page',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './contract-cancel-page.component.html',
  styleUrl: './contract-cancel-page.component.scss'
})
export class ContractCancelPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly contractsApi = inject(ContractsApiService);

  contractId: number | null = null;
  contract: Contract | null = null;
  cancellationReason = '';
  loading = false;
  loadingContract = false;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    const id = parsePositiveInt(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.errorMessage = 'ID de contrato no válido.';
      return;
    }
    this.contractId = id;
    this.loadContract(id);
  }

  loadContract(id: number): void {
    this.loadingContract = true;
    this.contractsApi.getContract(id).subscribe({
      next: (data) => {
        this.contract = data;
        this.loadingContract = false;
        if (data.status === 'CANCELLED' || data.status === 'EXPIRED') {
          this.errorMessage = 'Este contrato ya no puede cancelarse.';
        }
      },
      error: (error) => {
        this.loadingContract = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  onSubmit(form: NgForm): void {
    if (!this.contractId || form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const danger = assertNoDangerousPatterns({ Motivo: this.cancellationReason });
    if (danger) {
      this.errorMessage = danger;
      return;
    }

    const reason = sanitizeText(this.cancellationReason, MAX_LENGTH.cancellationReason);
    if (!reason) {
      this.errorMessage = 'El motivo de cancelación es obligatorio.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const today = new Date().toISOString().slice(0, 10);

    this.contractsApi
      .cancelContract(this.contractId, { reason, date: today })
      .subscribe({
        next: () => {
          this.loading = false;
          this.successMessage = 'Contrato cancelado correctamente.';
          setTimeout(() => this.router.navigate(['/contracts']), 1200);
        },
        error: (error) => {
          this.loading = false;
          this.errorMessage = mapApiError(error);
        }
      });
  }

  goBack(): void {
    if (this.contractId) {
      this.router.navigate(['/contracts', this.contractId]);
    } else {
      this.router.navigate(['/contracts']);
    }
  }
}
