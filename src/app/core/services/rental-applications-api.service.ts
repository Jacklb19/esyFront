import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApproveRentalApplicationRequest,
  CreateRentalApplicationRequest,
  RejectRentalApplicationRequest,
  RentalApplication
} from '../models/rental-application.model';
import { mapList, mapRentalApplication } from '../../shared/utils/api-mappers';

@Injectable({ providedIn: 'root' })
export class RentalApplicationsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/rental-applications`;

  create(payload: CreateRentalApplicationRequest): Observable<RentalApplication> {
    return this.http
      .post<Record<string, unknown>>(this.baseUrl, payload)
      .pipe(map((raw) => mapRentalApplication(raw)));
  }

  getByTenant(tenantId: number): Observable<RentalApplication[]> {
    const params = new HttpParams().set('tenantId', tenantId);
    return this.http
      .get<unknown[]>(this.baseUrl, { params })
      .pipe(map((items) => mapList(items, mapRentalApplication)));
  }

  getByOwner(ownerId: number): Observable<RentalApplication[]> {
    const params = new HttpParams().set('ownerId', ownerId);
    return this.http
      .get<unknown[]>(this.baseUrl, { params })
      .pipe(map((items) => mapList(items, mapRentalApplication)));
  }

  getById(id: number): Observable<RentalApplication> {
    return this.http
      .get<Record<string, unknown>>(`${this.baseUrl}/${id}`)
      .pipe(map((raw) => mapRentalApplication(raw)));
  }

  approve(id: number, payload: ApproveRentalApplicationRequest): Observable<RentalApplication> {
    return this.http
      .put<Record<string, unknown>>(`${this.baseUrl}/${id}/approve`, payload)
      .pipe(map((raw) => mapRentalApplication(raw)));
  }

  reject(id: number, payload: RejectRentalApplicationRequest): Observable<RentalApplication> {
    return this.http
      .put<Record<string, unknown>>(`${this.baseUrl}/${id}/reject`, payload)
      .pipe(map((raw) => mapRentalApplication(raw)));
  }

  cancel(id: number): Observable<RentalApplication> {
    return this.http
      .put<Record<string, unknown>>(`${this.baseUrl}/${id}/cancel`, {})
      .pipe(map((raw) => mapRentalApplication(raw)));
  }
}
