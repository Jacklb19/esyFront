import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Contract, ContractStatus } from '../../core/models/contract.model';
import { FileRecord } from '../../core/models/file.model';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { FilesApiService } from '../../core/services/files-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { parsePositiveInt } from '../../shared/validation/input-sanitizer';
import {
  canManageContracts,
  canRegisterPayment,
  contractAllowsPaymentRegistration
} from '../../shared/utils/permission.utils';
import { contractStatusClass, contractStatusLabel } from '../../shared/utils/status-labels';

@Component({
  selector: 'app-contract-detail-page',
  standalone: true,
  imports: [RouterLink, DecimalPipe],
  templateUrl: './contract-detail-page.component.html',
  styleUrl: './contract-detail-page.component.scss'
})
export class ContractDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly contractsApi = inject(ContractsApiService);
  private readonly filesApi = inject(FilesApiService);
  private readonly authState = inject(AuthStateService);

  contract: Contract | null = null;
  files: FileRecord[] = [];
  loading = true;
  filesLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    const id = parsePositiveInt(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.errorMessage = 'ID de contrato no válido.';
      this.loading = false;
      return;
    }
    this.loadContract(id);
  }

  get canManage(): boolean {
    return canManageContracts(this.authState.getCurrentUser()?.role);
  }

  get canRegisterPaymentOnContract(): boolean {
    return (
      canRegisterPayment(this.authState.getCurrentUser()?.role) &&
      !!this.contract &&
      contractAllowsPaymentRegistration(this.contract.status)
    );
  }

  get canCancel(): boolean {
    return (
      this.canManage &&
      !!this.contract &&
      (this.contract.status === 'ACTIVE' || this.contract.status === 'EXPIRING_SOON')
    );
  }

  loadContract(id: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.contractsApi.getContract(id).subscribe({
      next: (data) => {
        this.contract = data;
        this.loading = false;
        this.loadFiles(id);
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  loadFiles(contractId: number): void {
    this.filesLoading = true;
    this.filesApi.getByContract(contractId).subscribe({
      next: (data) => {
        this.files = data;
        this.filesLoading = false;
      },
      error: () => {
        this.files = [];
        this.filesLoading = false;
      }
    });
  }

  getStatusClass(status: ContractStatus | undefined): string {
    return status ? contractStatusClass(status) : '';
  }

  statusLabel(status: ContractStatus | undefined): string {
    return status ? contractStatusLabel(status) : '';
  }
}
