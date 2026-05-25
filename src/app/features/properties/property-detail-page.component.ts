import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Property, PropertyStatus, PropertyType } from '../../core/models/property.model';
import { FileRecord } from '../../core/models/file.model';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { FilesApiService } from '../../core/services/files-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { canApplyToRent, canManageProperties } from '../../shared/utils/permission.utils';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { parsePositiveInt } from '../../shared/validation/input-sanitizer';
import {
  propertyStatusClass,
  propertyStatusLabel,
  propertyTypeLabel
} from '../../shared/utils/status-labels';

@Component({
  selector: 'app-property-detail-page',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  templateUrl: './property-detail-page.component.html',
  styleUrl: './property-detail-page.component.scss'
})
export class PropertyDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly filesApi = inject(FilesApiService);
  private readonly authState = inject(AuthStateService);

  property: Property | null = null;
  files: FileRecord[] = [];
  loading = false;
  filesLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = parsePositiveInt(params.get('id'));
      if (id) {
        this.loadProperty(id);
        this.loadPropertyFiles(id);
      } else {
        this.errorMessage = 'ID de propiedad no válido.';
      }
    });
  }

  get canManage(): boolean {
    return canManageProperties(this.authState.getCurrentUser()?.role);
  }

  get canApply(): boolean {
    return (
      canApplyToRent(this.authState.getCurrentUser()?.role) &&
      this.property?.status === 'AVAILABLE'
    );
  }

  get marketplaceDetailLink(): string[] {
    return this.property ? ['/marketplace', String(this.property.id)] : ['/marketplace'];
  }

  get imageFiles(): FileRecord[] {
    return this.files.filter((f) => this.isImageFile(f));
  }

  typeLabel(type: PropertyType | undefined): string {
    return type ? propertyTypeLabel(type) : '—';
  }

  statusLabel(status: PropertyStatus | undefined): string {
    return status ? propertyStatusLabel(status) : '—';
  }

  loadProperty(id: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.propertiesApi.getProperty(id).subscribe({
      next: (property) => {
        this.property = property;
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  loadPropertyFiles(id: number): void {
    this.filesLoading = true;
    this.filesApi.getByProperty(id).subscribe({
      next: (files) => {
        this.files = files;
        this.filesLoading = false;
      },
      error: () => {
        this.files = [];
        this.filesLoading = false;
      }
    });
  }

  getStatusClass(status: PropertyStatus | undefined): string {
    return status ? propertyStatusClass(status) : '';
  }

  goBack(): void {
    this.router.navigate(['/properties']);
  }

  private isImageFile(file: FileRecord): boolean {
    const name = file.filename || file.url;
    return /\.(jpe?g|png|gif|webp|bmp|svg)(\?|$)/i.test(name);
  }
}
