import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MonthlyIncomeReportRow, ReportFilters } from '../../core/models/report.model';
import { Property } from '../../core/models/property.model';
import { ReportsApiService } from '../../core/services/reports-api.service';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { CurrencyCoPipe } from '../../shared/pipes/currency-co.pipe';

@Component({
  selector: 'app-monthly-income-report-page',
  standalone: true,
  imports: [FormsModule, RouterLink, CurrencyCoPipe],
  templateUrl: './monthly-income-report-page.component.html',
  styleUrl: './monthly-income-report-page.component.scss'
})
export class MonthlyIncomeReportPageComponent implements OnInit {
  private readonly reportsApi = inject(ReportsApiService);
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly authState = inject(AuthStateService);

  rows: MonthlyIncomeReportRow[] = [];
  properties: Property[] = [];

  startDate = '';
  endDate = '';
  propertyId: number | '' = '';

  loading = false;
  errorMessage = '';

  get totalIncome(): number {
    return this.rows.reduce((sum, row) => sum + row.totalIncome, 0);
  }

  get totalLateFees(): number {
    return this.rows.reduce((sum, row) => sum + row.totalLateFees, 0);
  }

  get displayCurrency(): string {
    return this.rows[0]?.currency ?? 'COP';
  }

  ngOnInit(): void {
    this.loadProperties();
    this.runReport();
  }

  loadProperties(): void {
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
    return filters;
  }

  runReport(): void {
    this.loading = true;
    this.errorMessage = '';
    this.reportsApi.getMonthlyIncomeReport(this.buildFilters()).subscribe({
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
    this.runReport();
  }
}
