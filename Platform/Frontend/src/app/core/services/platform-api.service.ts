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

  getSyncStatus(): Observable<{
    tenantId: string;
    runMode: string;
    databaseProvider: string;
    registeredDevicesCount: number;
    pendingChangesSupportedEntities: number;
    serverTimestampUtc: string;
  }> {
    return this.http.get<{
      tenantId: string;
      runMode: string;
      databaseProvider: string;
      registeredDevicesCount: number;
      pendingChangesSupportedEntities: number;
      serverTimestampUtc: string;
    }>(`${this.baseUrl}/sync/status`);
  }

  pullSync(sinceUtc?: string): Observable<{
    tenantId: string;
    sinceUtc?: string | null;
    serverTimestampUtc: string;
    changes: unknown[];
  }> {
    const query = sinceUtc ? `?sinceUtc=${encodeURIComponent(sinceUtc)}` : '';
    return this.http.get<{
      tenantId: string;
      sinceUtc?: string | null;
      serverTimestampUtc: string;
      changes: unknown[];
    }>(`${this.baseUrl}/sync/pull${query}`);
  }

  registerSyncDevice(deviceName: string, platform = 'Desktop'): Observable<{
    id: string;
    deviceCode: string;
    deviceName: string;
    platform: string;
    isActive: boolean;
  }> {
    return this.http.post<{
      id: string;
      deviceCode: string;
      deviceName: string;
      platform: string;
      isActive: boolean;
    }>(`${this.baseUrl}/sync-devices`, { deviceName, platform, branchId: null });
  }
}
