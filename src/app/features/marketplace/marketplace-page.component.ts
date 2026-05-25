import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Property, PropertyType } from '../../core/models/property.model';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { PropertyHistoryService } from '../../core/services/property-history.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { propertyTypeLabel } from '../../shared/utils/status-labels';

type SortField = 'none' | 'price_asc' | 'price_desc' | 'area_asc' | 'area_desc';

@Component({
  selector: 'app-marketplace-page',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink],
  templateUrl: './marketplace-page.component.html',
  styleUrl: './marketplace-page.component.scss'
})
export class MarketplacePageComponent implements OnInit {
  private readonly propertiesApi = inject(PropertiesApiService);
  readonly favoritesService = inject(FavoritesService);
  readonly historyService = inject(PropertyHistoryService);

  properties: Property[] = [];
  filtered: Property[] = [];
  searchTerm = '';
  selectedType: PropertyType | '' = '';
  loading = false;
  errorMessage = '';
  showCompareModal = false;

  // Sort
  sortField: SortField = 'none';

  // Price range filter
  priceMin = 0;
  priceMax = 10_000_000;
  priceRangeMax = 10_000_000;
  priceRangeMin = 0;

  // Favorites filter
  showOnlyFavorites = false;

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
        // Set price range to actual data range
        if (data.length > 0) {
          const amounts = data.map((p) => p.referenceRentAmount);
          this.priceRangeMin = Math.floor(Math.min(...amounts));
          this.priceRangeMax = Math.ceil(Math.max(...amounts));
          this.priceMin = this.priceRangeMin;
          this.priceMax = this.priceRangeMax;
        }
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
    let result = this.properties.filter((p) => {
      const matchesSearch =
        !term ||
        p.address.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term) ||
        p.ownerName.toLowerCase().includes(term);
      const matchesType = !this.selectedType || p.type === this.selectedType;
      const matchesPrice =
        p.referenceRentAmount >= this.priceMin &&
        p.referenceRentAmount <= this.priceMax;
      const matchesFavorites =
        !this.showOnlyFavorites || this.favoritesService.isFavorite(p.id);
      return matchesSearch && matchesType && matchesPrice && matchesFavorites;
    });

    // Sort
    switch (this.sortField) {
      case 'price_asc':
        result = result.sort((a, b) => a.referenceRentAmount - b.referenceRentAmount);
        break;
      case 'price_desc':
        result = result.sort((a, b) => b.referenceRentAmount - a.referenceRentAmount);
        break;
      case 'area_asc':
        result = result.sort((a, b) => a.areaM2 - b.areaM2);
        break;
      case 'area_desc':
        result = result.sort((a, b) => b.areaM2 - a.areaM2);
        break;
    }

    this.filtered = result;
  }

  typeLabel(type: PropertyType): string {
    return propertyTypeLabel(type);
  }

  getPropertyImage(property: Property): string | null {
    const img = property.attachments?.find((a) => a.type === 'PROPERTY_IMAGE');
    return img ? img.url : null;
  }

  toggleFavorite(propertyId: number, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.favoritesService.toggle(propertyId);
    if (this.showOnlyFavorites) {
      this.applyFilters();
    }
  }

  isFavorite(propertyId: number): boolean {
    // trigger re-evaluation on signal change
    this.favoritesService.favoriteIds();
    return this.favoritesService.isFavorite(propertyId);
  }

  get favoritesCount(): number {
    this.favoritesService.favoriteIds();
    return this.favoritesService.count();
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedType = '';
    this.sortField = 'none';
    this.priceMin = this.priceRangeMin;
    this.priceMax = this.priceRangeMax;
    this.showOnlyFavorites = false;
    this.applyFilters();
  }

  toggleCompare(property: Property, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.historyService.toggleCompare(property);
  }

  isInComparator(propertyId: number): boolean {
    return this.historyService.isInComparator(propertyId);
  }

  get recentProperties(): Property[] {
    const ids = this.historyService.recentIds();
    return ids
      .map((id) => this.properties.find((p) => p.id === id))
      .filter((p): p is Property => !!p);
  }
}

