import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ContractCreateRequest } from '../../core/models/contract.model';
import { Property } from '../../core/models/property.model';
import { User } from '../../core/models/user.model';
import { ContractsApiService } from '../../core/services/contracts-api.service';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { UsersApiService } from '../../core/services/users-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { PATTERNS } from '../../shared/validation/validation.constants';

@Component({
  selector: 'app-contract-form-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './contract-form-page.component.html',
  styleUrl: './contract-form-page.component.scss'
})
export class ContractFormPageComponent implements OnInit {
  private readonly contractsApi = inject(ContractsApiService);
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly usersApi = inject(UsersApiService);
  private readonly router = inject(Router);

  properties: Property[] = [];
  tenants: User[] = [];
  loadingRefs = false;
  loading = false;
  errorMessage = '';

  propertyId = 0;
  tenantId = 0;
  startDate = '';
  endDate = '';
  monthlyRentAmount = 0;
  monthlyRentCurrency = 'COP';
  cutoffDay = 1;
  depositAmount = 0;
  depositCurrency = 'COP';

  ngOnInit(): void {
    this.loadReferenceData();
  }

  loadReferenceData(): void {
    this.loadingRefs = true;
    this.propertiesApi.getProperties().subscribe({
      next: (data) => {
        this.properties = data;
        this.loadingRefs = false;
      },
      error: (error) => {
        this.loadingRefs = false;
        this.errorMessage = mapApiError(error);
      }
    });
    this.usersApi.getTenants().subscribe({
      next: (data) => {
        this.tenants = data;
      },
      error: (error) => {
        if (!this.errorMessage) {
          this.errorMessage = mapApiError(error);
        }
      }
    });
  }

  onPropertyChange(): void {
    const property = this.properties.find((p) => p.id === this.propertyId);
    if (property) {
      this.monthlyRentAmount = property.referenceRentAmount;
      this.monthlyRentCurrency = property.referenceRentCurrency;
    }
  }

  get durationMonths(): number {
    if (!this.startDate || !this.endDate) {
      return 0;
    }
    const start = new Date(this.startDate);
    const end = new Date(this.endDate);
    if (end <= start) {
      return 0;
    }
    let months =
      (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    if (end.getDate() >= start.getDate()) {
      months += 1;
    }
    return Math.max(1, months);
  }

  get dateRangeInvalid(): boolean {
    return !!this.startDate && !!this.endDate && new Date(this.endDate) <= new Date(this.startDate);
  }

  onSubmit(form: NgForm): void {
    if (form.invalid || this.dateRangeInvalid || this.durationMonths < 1) {
      form.control.markAllAsTouched();
      return;
    }

    if (
      !Number.isInteger(this.propertyId) ||
      this.propertyId <= 0 ||
      !Number.isInteger(this.tenantId) ||
      this.tenantId <= 0
    ) {
      this.errorMessage = 'Selecciona una propiedad y un inquilino válidos.';
      return;
    }

    if (
      !PATTERNS.isoDate.test(this.startDate) ||
      !PATTERNS.isoDate.test(this.endDate) ||
      this.cutoffDay < 1 ||
      this.cutoffDay > 28
    ) {
      this.errorMessage = 'Revisa las fechas y el día de corte (1–28).';
      return;
    }

    const payload: ContractCreateRequest = {
      propertyId: this.propertyId,
      tenantId: this.tenantId,
      startDate: this.startDate,
      durationMonths: this.durationMonths,
      monthlyRentAmount: this.monthlyRentAmount,
      monthlyRentCurrency: this.monthlyRentCurrency,
      cutoffDay: this.cutoffDay,
      depositAmount: this.depositAmount,
      depositCurrency: this.depositCurrency
    };

    this.loading = true;
    this.errorMessage = '';
    this.contractsApi.createContract(payload).subscribe({
      next: (contract) => {
        this.loading = false;
        this.router.navigate(['/contracts', contract.id]);
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/contracts']);
  }
}
