import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  LoginRequest,
  RegisterTenantRequest,
  ServiceDefinition,
  TenantSummary,
  UpdateTenantProfileRequest,
} from '../models/platform.models';

@Injectable({ providedIn: 'root' })
export class PlatformApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.platformApiUrl;

  getServices(): Observable<ServiceDefinition[]> {
    return this.http.get<ServiceDefinition[]>(`${this.baseUrl}/services`);
  }

  register(payload: RegisterTenantRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/register`, payload);
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, payload);
  }

  getMyTenant(): Observable<TenantSummary> {
    return this.http.get<TenantSummary>(`${this.baseUrl}/tenants/me`);
  }

  updateMyTenant(payload: UpdateTenantProfileRequest): Observable<TenantSummary> {
    return this.http.put<TenantSummary>(`${this.baseUrl}/tenants/me`, payload);
  }
}
