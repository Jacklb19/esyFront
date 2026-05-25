import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Contract,
  ContractCancelRequest,
  ContractCreateRequest
} from '../models/contract.model';
import { AuthStateService } from '../auth/auth-state.service';
import { PropertiesApiService } from './properties-api.service';
import { mapContract, mapList } from '../../shared/utils/api-mappers';

@Injectable({ providedIn: 'root' })
export class ContractsApiService {
  private readonly http = inject(HttpClient);
  private readonly authState = inject(AuthStateService);
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly baseUrl = `${environment.apiUrl}/contracts`;

  getContractsByTenant(tenantId: number): Observable<Contract[]> {
    const params = new HttpParams().set('tenantId', tenantId);
    return this.http
      .get<unknown[]>(this.baseUrl, { params })
      .pipe(map((items) => mapList(items, (raw) => mapContract(raw))));
  }

  getContractsByProperty(propertyId: number): Observable<Contract[]> {
    const params = new HttpParams().set('propertyId', propertyId);
    return this.http
      .get<unknown[]>(this.baseUrl, { params })
      .pipe(map((items) => mapList(items, (raw) => mapContract(raw))));
  }

  /** Contratos visibles según rol (el backend exige tenantId o propertyId). */
  getContractsForSession(): Observable<Contract[]> {
    const user = this.authState.getCurrentUser();
    if (!user) {
      return of([]);
    }

    if (user.role === 'TENANT') {
      return this.getContractsByTenant(user.id);
    }

    const ownerId = user.role === 'OWNER' ? user.id : undefined;
    return this.propertiesApi.getProperties(ownerId).pipe(
      switchMap((properties) => {
        if (!properties.length) {
          return of([] as Contract[]);
        }
        return forkJoin(
          properties.map((p) =>
            this.getContractsByProperty(p.id).pipe(
              map((contracts) =>
                contracts.map((c) => ({ ...c, propertyAddress: p.address }))
              )
            )
          )
        ).pipe(
          map((groups) => {
            const merged = groups.flat();
            const byId = new Map<number, Contract>();
            for (const contract of merged) {
              byId.set(contract.id, contract);
            }
            return [...byId.values()];
          })
        );
      })
    );
  }

  getContract(id: number): Observable<Contract> {
    return this.http
      .get<Record<string, unknown>>(`${this.baseUrl}/${id}`)
      .pipe(map((raw) => mapContract(raw)));
  }

  createContract(payload: ContractCreateRequest): Observable<Contract> {
    return this.http
      .post<Record<string, unknown>>(this.baseUrl, payload)
      .pipe(map((raw) => mapContract(raw)));
  }

  cancelContract(id: number, payload: ContractCancelRequest): Observable<Contract> {
    return this.http
      .put<Record<string, unknown>>(`${this.baseUrl}/${id}/cancel`, payload)
      .pipe(map((raw) => mapContract(raw)));
  }
}
