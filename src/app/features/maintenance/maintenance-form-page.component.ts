import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  MaintenanceCategory,
  MaintenanceCreateRequest,
  MaintenanceUrgency
} from '../../core/models/maintenance.model';
import { Contract } from '../../core/models/contract.model';
import { MaintenanceApiService } from '../../core/services/maintenance-api.service';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { maintenanceCategoryLabel, urgencyLabel } from '../../shared/utils/status-labels';
import {
  assertNoDangerousPatterns,
  containsDangerousPattern,
  sanitizePayload,
  sanitizeText
} from '../../shared/validation/input-sanitizer';
import { MAX_LENGTH } from '../../shared/validation/validation.constants';

@Component({
  selector: 'app-maintenance-form-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './maintenance-form-page.component.html',
  styleUrl: './maintenance-form-page.component.scss'
})
export class MaintenanceFormPageComponent implements OnInit {
  private readonly maintenanceApi = inject(MaintenanceApiService);
  private readonly contractsApi = inject(ContractsApiService);
  private readonly router = inject(Router);

  contracts: Contract[] = [];
  loadingContracts = false;
  saving = false;
  errorMessage = '';

  contractId: number | null = null;
  description = '';
  category: MaintenanceCategory = 'OTHER';
  urgency: MaintenanceUrgency = 'MEDIUM';

  readonly categories: MaintenanceCategory[] = [
    'ELECTRICAL',
    'PLUMBING',
    'CLEANING',
    'STRUCTURAL',
    'PAINTING',
    'OTHER'
  ];
  readonly urgencies: MaintenanceUrgency[] = ['LOW', 'MEDIUM', 'HIGH'];

  ngOnInit(): void {
    this.loadContracts();
  }

  loadContracts(): void {
    this.loadingContracts = true;
    this.contractsApi.getContractsForSession().subscribe({
      next: (contracts) => {
        this.contracts = contracts.filter(
          (c) => c.status === 'ACTIVE' || c.status === 'EXPIRING_SOON'
        );
        if (this.contracts.length === 1) {
          this.contractId = this.contracts[0].id;
        }
        this.loadingContracts = false;
      },
      error: (error) => {
        this.loadingContracts = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  contractLabel(contract: Contract): string {
    return `#${contract.id} — ${contract.propertyAddress ?? 'Propiedad'} / ${contract.tenantName}`;
  }

  onSubmit(): void {
    this.errorMessage = '';
    if (!this.contractId) {
      this.errorMessage = 'Selecciona un contrato.';
      return;
    }
    if (!this.description.trim()) {
      this.errorMessage = 'La descripción es obligatoria.';
      return;
    }

    const danger = assertNoDangerousPatterns({ Descripción: this.description });
    if (danger || containsDangerousPattern(this.description)) {
      this.errorMessage = danger ?? 'La descripción contiene contenido no permitido.';
      return;
    }

    const payload = sanitizePayload({
      contractId: this.contractId,
      description: sanitizeText(this.description, MAX_LENGTH.description),
      category: this.category,
      urgency: this.urgency
    }) as MaintenanceCreateRequest;

    this.saving = true;
    this.maintenanceApi.createMaintenance(payload).subscribe({
      next: (created) => {
        this.saving = false;
        this.router.navigate(['/maintenance', created.id]);
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  getCategoryLabel(cat: MaintenanceCategory): string {
    return maintenanceCategoryLabel(cat);
  }

  getUrgencyLabel(urg: MaintenanceUrgency): string {
    return urgencyLabel(urg);
  }
}
