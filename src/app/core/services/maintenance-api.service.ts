import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Maintenance, MaintenanceCreateRequest } from '../models/maintenance.model';
import { ContractsApiService } from './contracts-api.service';
import { mapList, mapMaintenance } from '../../shared/utils/api-mappers';

@Injectable({ providedIn: 'root' })
export class MaintenanceApiService {
  private readonly http = inject(HttpClient);
  private readonly contractsApi = inject(ContractsApiService);
  private readonly baseUrl = `${environment.apiUrl}/maintenance`;

  getByContract(contractId: number): Observable<Maintenance[]> {
    const params = new HttpParams().set('contractId', contractId);
    return this.http
      .get<unknown[]>(this.baseUrl, { params })
      .pipe(map((items) => mapList(items, mapMaintenance)));
  }

  getForSession(contractId?: number): Observable<Maintenance[]> {
    if (contractId) {
      return this.getByContract(contractId);
    }
    return this.contractsApi.getContractsForSession().pipe(
      switchMap((contracts) => {
        if (!contracts.length) {
          return of([] as Maintenance[]);
        }
        return forkJoin(
          contracts.map((c) => this.getByContract(c.id))
        ).pipe(map((groups) => groups.flat()));
      })
    );
  }

  findInSession(maintenanceId: number, contractId?: number): Observable<Maintenance | null> {
    if (contractId) {
      return this.getByContract(contractId).pipe(
        map((items) => items.find((m) => m.id === maintenanceId) ?? null)
      );
    }
    return this.getForSession().pipe(
      map((items) => items.find((m) => m.id === maintenanceId) ?? null)
    );
  }

  createMaintenance(payload: MaintenanceCreateRequest): Observable<Maintenance> {
    return this.http
      .post<Record<string, unknown>>(this.baseUrl, payload)
      .pipe(map((raw) => mapMaintenance(raw)));
  }

  advanceMaintenance(maintenanceRequestId: number): Observable<Maintenance> {
    return this.http
      .put<Record<string, unknown>>(`${this.baseUrl}/${maintenanceRequestId}/advance`, {})
      .pipe(map((raw) => mapMaintenance(raw)));
  }
}
