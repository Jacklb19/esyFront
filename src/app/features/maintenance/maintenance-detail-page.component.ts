import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthStateService } from '../../core/auth/auth-state.service';
import {
  Maintenance,
  MaintenanceCategory,
  MaintenanceStatus,
  MaintenanceUrgency
} from '../../core/models/maintenance.model';
import { FileRecord } from '../../core/models/file.model';
import { Contract } from '../../core/models/contract.model';
import { MaintenanceApiService } from '../../core/services/maintenance-api.service';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { FilesApiService } from '../../core/services/files-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { parsePositiveInt } from '../../shared/validation/input-sanitizer';
import { DateCoPipe } from '../../shared/pipes/date-co.pipe';
import { MaintenanceAdvanceDialogComponent } from './maintenance-advance-dialog.component';
import {
  maintenanceCategoryLabel,
  maintenanceStatusClass,
  maintenanceStatusLabel,
  urgencyLabel
} from '../../shared/utils/status-labels';

@Component({
  selector: 'app-maintenance-detail-page',
  standalone: true,
  imports: [RouterLink, DateCoPipe, MaintenanceAdvanceDialogComponent],
  templateUrl: './maintenance-detail-page.component.html',
  styleUrl: './maintenance-detail-page.component.scss'
})
export class MaintenanceDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly maintenanceApi = inject(MaintenanceApiService);
  private readonly contractsApi = inject(ContractsApiService);
  private readonly filesApi = inject(FilesApiService);
  private readonly authState = inject(AuthStateService);

  maintenance: Maintenance | null = null;
  contract: Contract | null = null;
  files: FileRecord[] = [];

  loading = false;
  uploading = false;
  advancing = false;
  showAdvanceDialog = false;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = parsePositiveInt(params.get('id'));
      if (!id) {
        this.router.navigate(['/maintenance']);
        return;
      }
      this.loadDetail(id);
    });
  }

  get canAdvance(): boolean {
    const role = this.authState.getCurrentUser()?.role;
    return (role === 'ADMIN' || role === 'OWNER') && this.maintenance?.status !== 'CLOSED';
  }

  loadDetail(id: number): void {
    const contractId = parsePositiveInt(this.route.snapshot.queryParamMap.get('contractId'));
    const stateItem = history.state?.['maintenance'] as Maintenance | undefined;

    if (stateItem && stateItem.id === id) {
      this.maintenance = stateItem;
      this.loadContract(stateItem.contractId);
      this.loadFiles(id);
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.maintenanceApi.findInSession(id, contractId ?? undefined).subscribe({
      next: (found) => {
        if (!found) {
          this.loading = false;
          this.errorMessage = 'La solicitud no existe.';
          return;
        }
        this.maintenance = found;
        this.loadContract(found.contractId);
        this.loadFiles(id);
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  loadContract(contractId: number): void {
    this.contractsApi.getContract(contractId).subscribe({
      next: (contract) => {
        this.contract = contract;
      },
      error: () => {
        this.contract = null;
      }
    });
  }

  loadFiles(maintenanceId: number): void {
    this.filesApi.getByMaintenance(maintenanceId).subscribe({
      next: (files) => {
        this.files = files;
      },
      error: () => {
        this.files = [];
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.maintenance) {
      return;
    }
    this.uploading = true;
    this.errorMessage = '';
    this.filesApi
      .upload({
        file,
        type: 'MAINTENANCE_EVIDENCE',
        maintenanceRequestId: this.maintenance.id
      })
      .subscribe({
      next: () => {
        this.uploading = false;
        this.successMessage = 'Archivo subido correctamente.';
        this.loadFiles(this.maintenance!.id);
        input.value = '';
      },
      error: (error) => {
        this.uploading = false;
        this.errorMessage = mapApiError(error);
        input.value = '';
      }
    });
  }

  openAdvanceDialog(): void {
    this.showAdvanceDialog = true;
  }

  closeAdvanceDialog(): void {
    this.showAdvanceDialog = false;
  }

  confirmAdvance(): void {
    if (!this.maintenance) {
      return;
    }
    this.advancing = true;
    this.maintenanceApi.advanceMaintenance(this.maintenance.id).subscribe({
      next: (updated) => {
        this.advancing = false;
        this.showAdvanceDialog = false;
        this.maintenance = updated;
        this.successMessage = 'Estado actualizado correctamente.';
      },
      error: (error) => {
        this.advancing = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  statusClass(status: MaintenanceStatus): string {
    return maintenanceStatusClass(status);
  }

  statusLabel(status: MaintenanceStatus): string {
    return maintenanceStatusLabel(status);
  }

  urgencyClass(urgency: MaintenanceUrgency): string {
    switch (urgency) {
      case 'LOW':
        return 'status-available';
      case 'MEDIUM':
        return 'status-pending';
      case 'HIGH':
        return 'status-late';
      default:
        return '';
    }
  }

  urgencyLabelText(urgency: MaintenanceUrgency): string {
    return urgencyLabel(urgency);
  }

  categoryLabel(category: MaintenanceCategory): string {
    return maintenanceCategoryLabel(category);
  }
}
