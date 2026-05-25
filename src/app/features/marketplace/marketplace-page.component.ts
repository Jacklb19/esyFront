import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Property, PropertyType } from '../../core/models/property.model';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { propertyTypeLabel } from '../../shared/utils/status-labels';

@Component({
  selector: 'app-marketplace-page',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink],
  templateUrl: './marketplace-page.component.html',
  styleUrl: './marketplace-page.component.scss'
})
export class MarketplacePageComponent implements OnInit {
  private readonly propertiesApi = inject(PropertiesApiService);

  properties: Property[] = [];
  filtered: Property[] = [];
  searchTerm = '';
  selectedType: PropertyType | '' = '';
  loading = false;
  errorMessage = '';

  readonly propertyTypes: PropertyType[] = ['HOUSE', 'APARTMENT', 'COMMERCIAL', 'WAREHOUSE'];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';
    this.propertiesApi.getAvailableProperties().subscribe({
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
    const term = this.searchTerm.trim().toLowerCase();
    this.filtered = this.properties.filter((p) => {
      const matchesSearch =
        !term ||
        p.address.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term) ||
        p.ownerName.toLowerCase().includes(term);
      const matchesType = !this.selectedType || p.type === this.selectedType;
      return matchesSearch && matchesType;
    });
  }

  typeLabel(type: PropertyType): string {
    return propertyTypeLabel(type);
  }
}
