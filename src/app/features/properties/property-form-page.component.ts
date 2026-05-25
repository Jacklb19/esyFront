import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import {
  Property,
  PropertyCreateRequest,
  PropertyType,
  PropertyUpdateRequest
} from '../../core/models/property.model';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { FilesApiService } from '../../core/services/files-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { PropertyImagesUploaderComponent } from './property-images-uploader.component';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import {
  assertNoDangerousPatterns,
  parsePositiveInt,
  sanitizePayload,
  sanitizeText
} from '../../shared/validation/input-sanitizer';
import { MAX_LENGTH } from '../../shared/validation/validation.constants';
import { EsyValidators } from '../../shared/validation/esy-validators';
import { propertyTypeLabel } from '../../shared/utils/status-labels';

@Component({
  selector: 'app-property-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PropertyImagesUploaderComponent, FieldErrorComponent],
  templateUrl: './property-form-page.component.html',
  styleUrl: './property-form-page.component.scss'
})
export class PropertyFormPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly filesApi = inject(FilesApiService);
  private readonly authState = inject(AuthStateService);
  private readonly fb = inject(FormBuilder);


  propertyId: number | null = null;
  isEditMode = false;
  loading = false;
  saving = false;
  errorMessage = '';
  uploadedImageUrls: string[] = [];
  selectedFiles: File[] = [];
  readonlyTypeLabel = '';

  readonly propertyTypes: { value: PropertyType; label: string }[] = [
    { value: 'APARTMENT', label: 'Apartamento' },
    { value: 'HOUSE', label: 'Casa' },
    { value: 'COMMERCIAL', label: 'Comercial' },
    { value: 'WAREHOUSE', label: 'Bodega' }
  ];

  readonly currencies = ['COP', 'USD', 'EUR'];

  readonly form = this.fb.nonNullable.group({
    address: [
      '',
      [Validators.required, EsyValidators.safeText(MAX_LENGTH.address)]
    ],
    type: ['APARTMENT' as PropertyType, Validators.required],
    areaM2: [0, [Validators.required, EsyValidators.positive()]],
    referenceRentAmount: [0, [Validators.required, EsyValidators.positive()]],
    referenceRentCurrency: ['COP', Validators.required],
    description: ['', EsyValidators.safeText(MAX_LENGTH.description)]
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = parsePositiveInt(params.get('id'));
      if (id) {
        this.propertyId = id;
        this.isEditMode = true;
        this.loadProperty(id);
      } else {
        this.propertyId = null;
        this.isEditMode = false;
      }
    });
  }

  loadProperty(id: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.propertiesApi.getProperty(id).subscribe({
      next: (property) => {
        this.patchForm(property);
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  patchForm(property: Property): void {
    this.readonlyTypeLabel = propertyTypeLabel(property.type);
    this.form.patchValue({
      address: property.address,
      type: property.type,
      areaM2: property.areaM2,
      referenceRentAmount: property.referenceRentAmount,
      referenceRentCurrency: property.referenceRentCurrency,
      description: property.description
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const user = this.authState.getCurrentUser();
    if (!user) {
      this.errorMessage = 'No hay sesión activa.';
      return;
    }

    const raw = this.form.getRawValue();
    const danger = assertNoDangerousPatterns({
      Dirección: raw.address,
      Descripción: raw.description
    });
    if (danger) {
      this.errorMessage = danger;
      return;
    }

    this.saving = true;
    this.errorMessage = '';

    if (this.isEditMode && this.propertyId) {
      const updatePayload: PropertyUpdateRequest = {
        address: sanitizeText(raw.address, MAX_LENGTH.address),
        areaM2: raw.areaM2,
        referenceRentAmount: raw.referenceRentAmount,
        referenceRentCurrency: raw.referenceRentCurrency,
        description: sanitizeText(raw.description, MAX_LENGTH.description)
      };
      this.propertiesApi.updateProperty(this.propertyId, updatePayload).subscribe({
        next: (property) => {
          this.saving = false;
          this.router.navigate(['/properties', property.id]);
        },
        error: (error) => {
          this.saving = false;
          this.errorMessage = mapApiError(error);
        }
      });
      return;
    }

    const createPayload: PropertyCreateRequest = {
      ownerId: user.id,
      address: sanitizeText(raw.address, MAX_LENGTH.address),
      type: raw.type,
      areaM2: raw.areaM2,
      referenceRentAmount: raw.referenceRentAmount,
      referenceRentCurrency: raw.referenceRentCurrency,
      description: sanitizeText(raw.description, MAX_LENGTH.description)
    };

    this.propertiesApi.createProperty(createPayload).subscribe({
      next: (property) => {
        if (this.selectedFiles.length > 0) {
          const uploads = this.selectedFiles.map((file) =>
            this.filesApi.upload({
              file,
              type: 'PROPERTY_IMAGE',
              propertyId: property.id
            })
          );
          forkJoin(uploads).subscribe({
            next: () => {
              this.saving = false;
              this.router.navigate(['/properties', property.id]);
            },
            error: (err) => {
              this.saving = false;
              this.errorMessage = 'Propiedad creada, pero hubo un error al subir algunas imágenes.';
              setTimeout(() => {
                this.router.navigate(['/properties', property.id]);
              }, 2000);
            }
          });
        } else {
          this.saving = false;
          this.router.navigate(['/properties', property.id]);
        }
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  onCancel(): void {
    if (this.propertyId) {
      this.router.navigate(['/properties', this.propertyId]);
    } else {
      this.router.navigate(['/properties']);
    }
  }

  onImagesUpdated(urls: string[]): void {
    this.uploadedImageUrls = urls;
  }

  onFilesSelected(files: File[]): void {
    this.selectedFiles = files;
  }
}
