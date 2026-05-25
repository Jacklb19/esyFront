import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';
import { RegisterRequest } from '../models/auth.model';

export interface ProfileUpdateRequest {
  fullName: string;
  email: string;
  phone: string;
}

@Injectable({ providedIn: 'root' })
export class UsersApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  getUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.baseUrl);
  }

  getTenants(): Observable<User[]> {
    return this.http.get<User[]>(`${this.baseUrl}/tenants`);
  }

  getUser(userId: number): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/${userId}`);
  }

  createUser(payload: RegisterRequest): Observable<User> {
    return this.http.post<User>(this.baseUrl, payload);
  }

  updateProfile(userId: number, payload: ProfileUpdateRequest): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/${userId}/profile`, payload);
  }
}
