import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  MonthlyIncomeReportRow,
  PaymentsReportRow,
  ReportFilters
} from '../models/report.model';
import { mapList, mapMonthlyIncomeRow, mapPaymentsReportRow } from '../../shared/utils/api-mappers';

@Injectable({ providedIn: 'root' })
export class ReportsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/reports`;

  getPaymentsReport(filters: ReportFilters = {}): Observable<PaymentsReportRow[]> {
    return this.http
      .get<unknown[]>(`${this.baseUrl}/payments`, { params: this.toParams(filters) })
      .pipe(map((items) => mapList(items, mapPaymentsReportRow)));
  }

  getMonthlyIncomeReport(
    filters: ReportFilters = {}
  ): Observable<MonthlyIncomeReportRow[]> {
    return this.http
      .get<unknown[]>(`${this.baseUrl}/monthly-income`, { params: this.toParams(filters) })
      .pipe(map((items) => mapList(items, mapMonthlyIncomeRow)));
  }

  private toParams(filters: ReportFilters): HttpParams {
    let params = new HttpParams();
    if (filters.startDate) {
      params = params.set('startDate', filters.startDate);
    }
    if (filters.endDate) {
      params = params.set('endDate', filters.endDate);
    }
    if (filters.ownerId) {
      params = params.set('ownerId', filters.ownerId);
    }
    if (filters.propertyId) {
      params = params.set('propertyId', filters.propertyId);
    }
    if (filters.tenantId) {
      params = params.set('tenantId', filters.tenantId);
    }
    if (filters.month) {
      params = params.set('month', filters.month);
    }
    return params;
  }
}
