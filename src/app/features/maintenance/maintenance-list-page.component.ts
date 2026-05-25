import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthStateService } from '../../core/auth/auth-state.service';
import {
  Maintenance,
  MaintenanceStatus,
  MaintenanceUrgency
} from '../../core/models/maintenance.model';
import { Contract } from '../../core/models/contract.model';
import { MaintenanceApiService } from '../../core/services/maintenance-api.service';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { IconComponent } from '../../shared/components/icon.component';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { DateCoPipe } from '../../shared/pipes/date-co.pipe';
import { MaintenanceAdvanceDialogComponent } from './maintenance-advance-dialog.component';
import {
  maintenanceStatusClass,
  maintenanceStatusLabel,
  urgencyLabel
} from '../../shared/utils/status-labels';

@Component({
  selector: 'app-maintenance-list-page',
  standalone: true,
  imports: [FormsModule, RouterLink, DateCoPipe, MaintenanceAdvanceDialogComponent, IconComponent],
  templateUrl: './maintenance-list-page.component.html',
  styleUrl: './maintenance-list-page.component.scss'
})
export class MaintenanceListPageComponent implements OnInit {
  private readonly maintenanceApi = inject(MaintenanceApiService);
  private readonly contractsApi = inject(ContractsApiService);
  private readonly authState = inject(AuthStateService);
  private readonly router = inject(Router);

  items: Maintenance[] = [];
  filtered: Maintenance[] = [];
  contracts: Contract[] = [];
  contractLabels = new Map<number, string>();

  loading = false;
  advancing = false;
  errorMessage = '';
  successMessage = '';

  searchTerm = '';
  selectedStatus: MaintenanceStatus | '' = '';
  selectedUrgency: MaintenanceUrgency | '' = '';
  selectedContractId: number | '' = '';

  advanceTarget: Maintenance | null = null;

  readonly statusOptions: MaintenanceStatus[] = ['OPEN', 'IN_PROGRESS', 'CLOSED'];
  readonly urgencyOptions: MaintenanceUrgency[] = ['LOW', 'MEDIUM', 'HIGH'];

  get user() {
    return this.authState.getCurrentUser();
  }

  get canAdvance(): boolean {
    const role = this.user?.role;
    return role === 'ADMIN' || role === 'OWNER';
  }

  get showNewButton(): boolean {
    return !!this.user;
  }

  ngOnInit(): void {
    this.loadContracts();
    this.loadItems();
  }

  loadContracts(): void {
    this.contractsApi.getContractsForSession().subscribe({
      next: (contracts) => {
        this.contracts = contracts;
        this.contractLabels = new Map(
          contracts.map((c) => [
            c.id,
            `#${c.id} — ${c.propertyAddress ?? 'Propiedad'} / ${c.tenantName}`
          ])
        );
      },
      error: () => {
        this.contractLabels = new Map();
      }
    });
  }

  loadItems(): void {
    this.loading = true;
    this.errorMessage = '';
    const contractId =
      this.selectedContractId === '' ? undefined : Number(this.selectedContractId);

    this.maintenanceApi.getForSession(contractId).subscribe({
      next: (data) => {
        this.items = data;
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
    this.filtered = this.items.filter((item) => {
      const contractLabel = this.contractLabel(item.contractId).toLowerCase();
      const matchesSearch =
        !term ||
        item.description.toLowerCase().includes(term) ||
        item.id.toString().includes(term) ||
        contractLabel.includes(term) ||
        item.category.toLowerCase().includes(term);
      const matchesStatus = !this.selectedStatus || item.status === this.selectedStatus;
      const matchesUrgency = !this.selectedUrgency || item.urgency === this.selectedUrgency;
      return matchesSearch && matchesStatus && matchesUrgency;
    });
  }

  onFilterChange(): void {
    this.applyFilters();
  }

  onContractFilterChange(): void {
    this.loadItems();
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.selectedUrgency = '';
    this.selectedContractId = '';
    this.loadItems();
  }

  contractLabel(contractId: number): string {
    return this.contractLabels.get(contractId) ?? `Contrato #${contractId}`;
  }

  openAdvanceDialog(item: Maintenance): void {
    if (item.status === 'CLOSED') {
      return;
    }
    this.advanceTarget = item;
  }

  closeAdvanceDialog(): void {
    this.advanceTarget = null;
  }

  confirmAdvance(): void {
    if (!this.advanceTarget) {
      return;
    }
    this.advancing = true;
    this.errorMessage = '';
    this.maintenanceApi.advanceMaintenance(this.advanceTarget.id).subscribe({
      next: () => {
        this.advancing = false;
        this.successMessage = 'Estado actualizado correctamente.';
        this.advanceTarget = null;
        this.loadItems();
      },
      error: (error) => {
        this.advancing = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  viewDetail(item: Maintenance): void {
    this.router.navigate(['/maintenance', item.id], {
      queryParams: { contractId: item.contractId },
      state: { maintenance: item }
    });
  }

  statusClass(status: MaintenanceStatus): string {
    return maintenanceStatusClass(status);
  }

  statusLabel(status: MaintenanceStatus): string {
    return maintenanceStatusLabel(status);
  }

  urgencyLabelText(urgency: MaintenanceUrgency): string {
    return urgencyLabel(urgency);
  }

  urgencyBadgeClass(urgency: MaintenanceUrgency): string {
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
}
