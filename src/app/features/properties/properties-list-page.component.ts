import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Property, PropertyStatus, PropertyType } from '../../core/models/property.model';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { canManageProperties } from '../../shared/utils/permission.utils';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { IconComponent } from '../../shared/components/icon.component';
import { containsDangerousPattern, sanitizeText } from '../../shared/validation/input-sanitizer';
import { MAX_LENGTH } from '../../shared/validation/validation.constants';
import {
  propertyStatusClass,
  propertyStatusLabel,
  propertyTypeLabel
} from '../../shared/utils/status-labels';

@Component({
  selector: 'app-properties-list-page',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink, IconComponent],
  templateUrl: './properties-list-page.component.html',
  styleUrl: './properties-list-page.component.scss'
})
export class PropertiesListPageComponent implements OnInit {
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly authState = inject(AuthStateService);
  private readonly router = inject(Router);

  properties: Property[] = [];
  filteredProperties: Property[] = [];
  searchTerm = '';
  selectedType: PropertyType | '' = '';
  selectedStatus: PropertyStatus | '' = '';
  loading = false;
  errorMessage = '';
  successMessage = '';

  currentPage = 1;
  readonly itemsPerPage = 10;

  readonly propertyTypes: PropertyType[] = ['HOUSE', 'APARTMENT', 'COMMERCIAL', 'WAREHOUSE'];

  readonly propertyStatuses: { value: PropertyStatus; label: string }[] = [
    { value: 'AVAILABLE', label: 'Disponible' },
    { value: 'RENTED', label: 'Arrendada' }
  ];

  ngOnInit(): void {
    this.loadProperties();
  }

  get canManage(): boolean {
    return canManageProperties(this.authState.getCurrentUser()?.role);
  }

  get showNewPropertyButton(): boolean {
    return this.canManage;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredProperties.length / this.itemsPerPage));
  }

  get paginatedProperties(): Property[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredProperties.slice(start, start + this.itemsPerPage);
  }

  get pageStart(): number {
    if (this.filteredProperties.length === 0) {
      return 0;
    }
    return (this.currentPage - 1) * this.itemsPerPage + 1;
  }

  get pageEnd(): number {
    return Math.min(this.currentPage * this.itemsPerPage, this.filteredProperties.length);
  }

  loadProperties(): void {
    this.loading = true;
    this.errorMessage = '';
    const user = this.authState.getCurrentUser();
    const ownerId = user?.role === 'OWNER' ? user.id : undefined;
    this.propertiesApi.getProperties(ownerId).subscribe({
      next: (data) => {
        this.properties = data;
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
    this.searchTerm = sanitizeText(this.searchTerm, MAX_LENGTH.search);
    if (containsDangerousPattern(this.searchTerm)) {
      this.searchTerm = '';
      this.errorMessage = 'Término de búsqueda no válido.';
    }
    const term = this.searchTerm.trim().toLowerCase();
    this.filteredProperties = this.properties.filter((property) => {
      const matchesSearch =
        !term ||
        property.address.toLowerCase().includes(term) ||
        property.ownerName.toLowerCase().includes(term) ||
        property.description.toLowerCase().includes(term) ||
        property.type.toLowerCase().includes(term);
      const matchesType = !this.selectedType || property.type === this.selectedType;
      const matchesStatus = !this.selectedStatus || property.status === this.selectedStatus;
      return matchesSearch && matchesType && matchesStatus;
    });
    this.currentPage = 1;
  }

  onSearch(): void {
    this.applyFilters();
  }

  onResetFilters(): void {
    this.searchTerm = '';
    this.selectedType = '';
    this.selectedStatus = '';
    this.applyFilters();
  }

  setStatusFilter(status: PropertyStatus | ''): void {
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

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  viewProperty(id: number): void {
    this.router.navigate(['/properties', id]);
  }

  editProperty(id: number): void {
    this.router.navigate(['/properties', id, 'edit']);
  }

  getStatusClass(status: PropertyStatus): string {
    return propertyStatusClass(status);
  }

  typeLabel(type: PropertyType): string {
    return propertyTypeLabel(type);
  }

  statusLabel(status: PropertyStatus): string {
    return propertyStatusLabel(status);
  }

  getPropertyImage(property: Property): string | null {
    const img = property.attachments?.find((a) => a.type === 'PROPERTY_IMAGE');
    return img ? img.url : null;
  }
}
