import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Property,
  PropertyCreateRequest,
  PropertyUpdateRequest
} from '../models/property.model';
import { mapList, mapProperty } from '../../shared/utils/api-mappers';

@Injectable({ providedIn: 'root' })
export class PropertiesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/properties`;

  getProperties(ownerId?: number, status?: Property['status']): Observable<Property[]> {
    let params = new HttpParams();
    if (ownerId) {
      params = params.set('ownerId', ownerId);
    }
    if (status) {
      params = params.set('status', status);
    }
    return this.http
      .get<unknown[]>(this.baseUrl, { params })
      .pipe(map((items) => mapList(items, mapProperty)));
  }

  getAvailableProperties(): Observable<Property[]> {
    return this.getProperties(undefined, 'AVAILABLE');
  }

  getProperty(id: number): Observable<Property> {
    return this.http
      .get<Record<string, unknown>>(`${this.baseUrl}/${id}`)
      .pipe(map((raw) => mapProperty(raw)));
  }

  createProperty(payload: PropertyCreateRequest): Observable<Property> {
    return this.http
      .post<Record<string, unknown>>(this.baseUrl, payload)
      .pipe(map((raw) => mapProperty(raw)));
  }

  updateProperty(id: number, payload: PropertyUpdateRequest): Observable<Property> {
    return this.http
      .put<Record<string, unknown>>(`${this.baseUrl}/${id}`, payload)
      .pipe(map((raw) => mapProperty(raw)));
  }
}
