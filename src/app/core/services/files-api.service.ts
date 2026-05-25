import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AttachmentType, FileRecord } from '../models/file.model';
import { mapFileRecord, mapList } from '../../shared/utils/api-mappers';

export interface UploadFileOptions {
  file: globalThis.File;
  type: AttachmentType;
  propertyId?: number;
  contractId?: number;
  maintenanceRequestId?: number;
}

@Injectable({ providedIn: 'root' })
export class FilesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/files`;

  upload(options: UploadFileOptions): Observable<FileRecord> {
    const formData = new FormData();
    formData.append('file', options.file);
    formData.append('type', options.type);
    if (options.propertyId != null) {
      formData.append('propertyId', String(options.propertyId));
    }
    if (options.contractId != null) {
      formData.append('contractId', String(options.contractId));
    }
    if (options.maintenanceRequestId != null) {
      formData.append('maintenanceRequestId', String(options.maintenanceRequestId));
    }
    return this.http
      .post<Record<string, unknown>>(this.baseUrl, formData)
      .pipe(map((raw) => mapFileRecord(raw)));
  }

  getByProperty(propertyId: number): Observable<FileRecord[]> {
    const params = new HttpParams().set('propertyId', propertyId);
    return this.http
      .get<unknown[]>(this.baseUrl, { params })
      .pipe(map((items) => mapList(items, mapFileRecord)));
  }

  getByContract(contractId: number): Observable<FileRecord[]> {
    const params = new HttpParams().set('contractId', contractId);
    return this.http
      .get<unknown[]>(this.baseUrl, { params })
      .pipe(map((items) => mapList(items, mapFileRecord)));
  }

  getByMaintenance(maintenanceRequestId: number): Observable<FileRecord[]> {
    const params = new HttpParams().set('maintenanceRequestId', maintenanceRequestId);
    return this.http
      .get<unknown[]>(this.baseUrl, { params })
      .pipe(map((items) => mapList(items, mapFileRecord)));
  }
}
