import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Property } from '../../core/models/property.model';
import { FileRecord } from '../../core/models/file.model';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { RentalApplicationsApiService } from '../../core/services/rental-applications-api.service';
import { FilesApiService } from '../../core/services/files-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { canApplyToRent } from '../../shared/utils/permission.utils';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { parsePositiveInt } from '../../shared/validation/input-sanitizer';
import { propertyTypeLabel } from '../../shared/utils/status-labels';

@Component({
  selector: 'app-marketplace-detail-page',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink],
  templateUrl: './marketplace-detail-page.component.html',
  styleUrl: './marketplace-detail-page.component.scss'
})
export class MarketplaceDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly applicationsApi = inject(RentalApplicationsApiService);
  private readonly filesApi = inject(FilesApiService);
  private readonly authState = inject(AuthStateService);

  property: Property | null = null;
  files: FileRecord[] = [];
  loading = false;
  filesLoading = false;
  submitting = false;
  errorMessage = '';
  successMessage = '';
  showApplyModal = false;
  applicationMessage = '';

  ngOnInit(): void {
    const id = parsePositiveInt(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.errorMessage = 'Propiedad no válida.';
      return;
    }
    this.loadProperty(id);
    this.loadFiles(id);
  }

  get canApply(): boolean {
    return (
      canApplyToRent(this.authState.getCurrentUser()?.role) &&
      this.property?.status === 'AVAILABLE'
    );
  }

  get imageFiles(): FileRecord[] {
    return this.files.filter((f) => /\.(jpe?g|png|gif|webp)/i.test(f.filename || f.url));
  }

  loadProperty(id: number): void {
    this.loading = true;
    this.propertiesApi.getProperty(id).subscribe({
      next: (property) => {
        this.property = property;
        this.loading = false;
        if (property.status !== 'AVAILABLE') {
          this.errorMessage = 'Esta propiedad ya no está disponible.';
        }
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  loadFiles(id: number): void {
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

  openApplyModal(): void {
    this.showApplyModal = true;
    this.applicationMessage = '';
    this.errorMessage = '';
  }

  closeApplyModal(): void {
    this.showApplyModal = false;
  }

  submitApplication(): void {
    if (!this.property) {
      return;
    }
    this.submitting = true;
    this.errorMessage = '';
    this.applicationsApi
      .create({
        propertyId: this.property.id,
        message: this.applicationMessage.trim() || undefined
      })
      .subscribe({
        next: () => {
          this.submitting = false;
          this.showApplyModal = false;
          this.successMessage = 'Solicitud enviada. El propietario la revisará pronto.';
          this.router.navigate(['/my-applications']);
        },
        error: (error) => {
          this.submitting = false;
          this.errorMessage = mapApiError(error);
        }
      });
  }

  typeLabel(type: Property['type'] | undefined): string {
    return type ? propertyTypeLabel(type) : '';
  }
}
