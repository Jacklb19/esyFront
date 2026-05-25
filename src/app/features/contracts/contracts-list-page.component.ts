import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Contract, ContractStatus } from '../../core/models/contract.model';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { IconComponent } from '../../shared/components/icon.component';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { canManageContracts } from '../../shared/utils/permission.utils';
import { contractStatusClass, contractStatusLabel } from '../../shared/utils/status-labels';

@Component({
  selector: 'app-contracts-list-page',
  standalone: true,
  imports: [FormsModule, RouterLink, DecimalPipe, IconComponent],
  templateUrl: './contracts-list-page.component.html',
  styleUrl: './contracts-list-page.component.scss'
})
export class ContractsListPageComponent implements OnInit {
  private readonly contractsApi = inject(ContractsApiService);
  private readonly authState = inject(AuthStateService);
  private readonly router = inject(Router);

  contracts: Contract[] = [];
  filteredContracts: Contract[] = [];
  searchTerm = '';
  selectedStatus: ContractStatus | '' = '';
  loading = false;
  errorMessage = '';

  currentPage = 1;
  readonly itemsPerPage = 10;

  readonly statusOptions: { value: ContractStatus | ''; label: string }[] = [
    { value: '', label: 'Todos' },
    { value: 'ACTIVE', label: 'Activo' },
    { value: 'EXPIRING_SOON', label: 'Por vencer' },
    { value: 'EXPIRED', label: 'Vencido' },
    { value: 'CANCELLED', label: 'Cancelado' }
  ];

  ngOnInit(): void {
    this.loadContracts();
  }

  get showNewContractButton(): boolean {
    return canManageContracts(this.authState.getCurrentUser()?.role);
  }

  get paginatedContracts(): Contract[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredContracts.slice(start, start + this.itemsPerPage);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredContracts.length / this.itemsPerPage));
  }

  get pageStart(): number {
    if (!this.filteredContracts.length) {
      return 0;
    }
    return (this.currentPage - 1) * this.itemsPerPage + 1;
  }

  get pageEnd(): number {
    return Math.min(this.currentPage * this.itemsPerPage, this.filteredContracts.length);
  }

  loadContracts(): void {
    this.loading = true;
    this.errorMessage = '';
    this.contractsApi.getContractsForSession().subscribe({
      next: (data) => {
        this.contracts = data;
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
    this.filteredContracts = this.contracts.filter((contract) => {
      const matchesSearch =
        !term ||
        contract.tenantName?.toLowerCase().includes(term) ||
        contract.propertyAddress?.toLowerCase().includes(term) ||
        String(contract.id).includes(term);
      const matchesStatus = !this.selectedStatus || contract.status === this.selectedStatus;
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

  setStatus(status: ContractStatus | ''): void {
    this.selectedStatus = status;
    this.applyFilters();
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

  viewContract(id: number): void {
    this.router.navigate(['/contracts', id]);
  }

  canCancel(contract: Contract): boolean {
    return contract.status === 'ACTIVE' || contract.status === 'EXPIRING_SOON';
  }

  getStatusClass(status: ContractStatus): string {
    return contractStatusClass(status);
  }

  statusLabel(status: ContractStatus): string {
    return contractStatusLabel(status);
  }
}
