import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ReportFilters, PaymentsReportRow } from '../../core/models/report.model';
import { Property } from '../../core/models/property.model';
import { User } from '../../core/models/user.model';
import { ReportsApiService } from '../../core/services/reports-api.service';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { UsersApiService } from '../../core/services/users-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { CurrencyCoPipe } from '../../shared/pipes/currency-co.pipe';

@Component({
  selector: 'app-payments-report-page',
  standalone: true,
  imports: [FormsModule, RouterLink, CurrencyCoPipe],
  templateUrl: './payments-report-page.component.html',
  styleUrl: './payments-report-page.component.scss'
})
export class PaymentsReportPageComponent implements OnInit {
  private readonly reportsApi = inject(ReportsApiService);
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly usersApi = inject(UsersApiService);
  private readonly authState = inject(AuthStateService);

  rows: PaymentsReportRow[] = [];
  properties: Property[] = [];
  tenants: User[] = [];

  startDate = '';
  endDate = '';
  propertyId: number | '' = '';
  tenantId: number | '' = '';

  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadFilterOptions();
    this.runReport();
  }

  loadFilterOptions(): void {
    const user = this.authState.getCurrentUser();
    const ownerId = user?.role === 'OWNER' ? user.id : undefined;
    this.propertiesApi.getProperties(ownerId).subscribe({
      next: (properties) => {
        this.properties = properties;
      },
      error: () => {
        this.properties = [];
      }
    });

    this.usersApi.getTenants().subscribe({
      next: (tenants) => {
        this.tenants = tenants;
      },
      error: () => {
        this.tenants = [];
      }
    });
  }

  buildFilters(): ReportFilters {
    const filters: ReportFilters = {};
    const user = this.authState.getCurrentUser();
    if (user?.role === 'OWNER') {
      filters.ownerId = user.id;
    }
    if (this.startDate) {
      filters.startDate = this.startDate;
    }
    if (this.endDate) {
      filters.endDate = this.endDate;
    }
    if (this.propertyId !== '') {
      filters.propertyId = Number(this.propertyId);
    }
    if (this.tenantId !== '') {
      filters.tenantId = Number(this.tenantId);
    }
    return filters;
  }

  runReport(): void {
    this.loading = true;
    this.errorMessage = '';
    this.reportsApi.getPaymentsReport(this.buildFilters()).subscribe({
      next: (rows) => {
        this.rows = rows;
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  resetFilters(): void {
    this.startDate = '';
    this.endDate = '';
    this.propertyId = '';
    this.tenantId = '';
    this.runReport();
  }
}
