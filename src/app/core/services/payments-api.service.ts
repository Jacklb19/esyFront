import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Payment, PaymentCreateRequest } from '../models/payment.model';
import { ContractsApiService } from './contracts-api.service';
import { mapList, mapPayment } from '../../shared/utils/api-mappers';

@Injectable({ providedIn: 'root' })
export class PaymentsApiService {
  private readonly http = inject(HttpClient);
  private readonly contractsApi = inject(ContractsApiService);
  private readonly baseUrl = `${environment.apiUrl}/payments`;

  getPaymentsByContract(contractId: number): Observable<Payment[]> {
    const params = new HttpParams().set('contractId', contractId);
    return this.http
      .get<unknown[]>(this.baseUrl, { params })
      .pipe(map((items) => mapList(items, mapPayment)));
  }

  getPaymentsForSession(contractId?: number): Observable<Payment[]> {
    if (contractId) {
      return this.getPaymentsByContract(contractId);
    }
    return this.contractsApi.getContractsForSession().pipe(
      switchMap((contracts) => {
        if (!contracts.length) {
          return of([] as Payment[]);
        }
        return forkJoin(
          contracts.map((c) => this.getPaymentsByContract(c.id))
        ).pipe(map((groups) => groups.flat()));
      })
    );
  }

  findPaymentInSession(paymentId: number, contractId: number): Observable<Payment | null> {
    return this.getPaymentsByContract(contractId).pipe(
      map((payments) => payments.find((p) => p.id === paymentId) ?? null)
    );
  }

  createPayment(payload: PaymentCreateRequest): Observable<Payment> {
    return this.http
      .post<Record<string, unknown>>(this.baseUrl, payload)
      .pipe(map((raw) => mapPayment(raw)));
  }
}
