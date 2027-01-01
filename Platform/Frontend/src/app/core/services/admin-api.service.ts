import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AdminOverview {
  totalUsers: number;
  totalStores: number;
  activeSubscriptions: number;
  trialSubscriptions: number;
  gracePeriodSubscriptions: number;
  expiredSubscriptions: number;
  suspendedSubscriptions: number;
  pendingPaymentsCount: number;
  totalRevenue: number;
  monthlyRevenue: number;
  currency: string;
}

export interface SubscriptionPlan {
  id: string;
  code: string;
  nameAr: string;
  descriptionAr: string;
  price: number;
  currency: string;
  durationDays: number;
  termsAr?: string | null;
  features: string[];
  maxBranches: number;
  maxUsers: number;
  maxDevices: number;
  allowOfflineSync: boolean;
  isActive: boolean;
  isHidden: boolean;
  isTrialPlan: boolean;
  sortOrder: number;
}

export interface PaymentMethodConfig {
  id: string;
  code: string;
  nameAr: string;
  flowType: 'Automatic' | 'Manual';
  instructionsAr?: string | null;
  gatewayProvider?: string | null;
  accountInfo?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface TenantSubscription {
  id: string;
  tenantId: string;
  planId: string;
  planCode: string;
  planNameAr: string;
  status: string;
  startsAtUtc: string;
  expiresAtUtc: string;
  graceEndsAtUtc?: string | null;
  daysRemaining: number;
  maxBranches: number;
  maxUsers: number;
  maxDevices: number;
  allowOfflineSync: boolean;
  notes?: string | null;
}

export interface SubscriptionPayment {
  id: string;
  tenantId: string;
  storeName: string;
  planId: string;
  planNameAr: string;
  paymentMethodId?: string | null;
  paymentMethodNameAr?: string | null;
  amount: number;
  currency: string;
  flowType: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  referenceNumber?: string | null;
  proofFileName?: string | null;
  hasProof: boolean;
  customerNotes?: string | null;
  adminNotes?: string | null;
  createdAtUtc: string;
  reviewedAtUtc?: string | null;
}

export interface AdminUserListItem {
  userId: string;
  tenantId: string;
  fullName: string;
  phoneNumber: string;
  email?: string | null;
  role: string;
  isUserActive: boolean;
  storeName: string;
  businessType: string;
  isTenantActive: boolean;
  planNameAr?: string | null;
  subscriptionStatus?: string | null;
  expiresAtUtc?: string | null;
  devicesCount: number;
  totalPaid: number;
}

export interface SyncDeviceSummary {
  id: string;
  deviceCode: string;
  deviceName: string;
  platform: string;
  branchId?: string | null;
  lastSyncedAtUtc?: string | null;
  lastPulledVersion: number;
  isActive: boolean;
}

export interface AdminUserCard {
  userId: string;
  tenantId: string;
  fullName: string;
  phoneNumber: string;
  email?: string | null;
  role: string;
  isUserActive: boolean;
  createdAtUtc: string;
  lastLoginAtUtc?: string | null;
  storeName: string;
  businessType: string;
  storePhone?: string | null;
  address?: string | null;
  currency: string;
  isTenantActive: boolean;
  currentSubscription?: TenantSubscription | null;
  devices: SyncDeviceSummary[];
  payments: SubscriptionPayment[];
}

export interface FooterLink {
  label: string;
  url: string;
}

export interface GeneralSettings {
  platformName: string;
  heroHeadlineAr: string;
  heroSubtitleAr: string;
  aboutTitleAr?: string;
  aboutBodyAr?: string;
  termsAr: string;
  privacyPolicyAr: string;
  supportPhone?: string | null;
  whatsappNumber?: string | null;
  supportEmail?: string | null;
  addressAr?: string | null;
  footerLinks?: FooterLink[];
  copyrightTextAr?: string;
  defaultTrialDays: number;
  defaultGracePeriodDays: number;
}

export interface BusinessTypeConfig {
  id: string;
  key: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  icon: string;
  routePrefix: string;
  features: string[];
  isAvailable: boolean;
  sortOrder: number;
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.platformApiUrl;
  private readonly admin = `${this.base}/admin`;

  // Public / Tenant
  getPublicPlans(): Observable<SubscriptionPlan[]> {
    return this.http.get<SubscriptionPlan[]>(`${this.base}/plans`);
  }

  getPublicPaymentMethods(): Observable<PaymentMethodConfig[]> {
    return this.http.get<PaymentMethodConfig[]>(`${this.base}/payment-methods`);
  }

  getPublicSettings(): Observable<GeneralSettings> {
    return this.http.get<GeneralSettings>(`${this.base}/settings/public`);
  }

  getMySubscription(): Observable<TenantSubscription | null> {
    return this.http.get<TenantSubscription | null>(`${this.base}/tenants/me/subscription`);
  }

  getMyAccessState(): Observable<{
    hasActiveSubscription: boolean;
    redirectRoute: string;
    lastPaymentStatus: string;
    lastPaymentNote?: string | null;
    lastPaymentPlanName?: string | null;
    currentPlanName?: string | null;
    subscriptionStatus?: string | null;
  }> {
    return this.http.get<{
      hasActiveSubscription: boolean;
      redirectRoute: string;
      lastPaymentStatus: string;
      lastPaymentNote?: string | null;
      lastPaymentPlanName?: string | null;
      currentPlanName?: string | null;
      subscriptionStatus?: string | null;
    }>(`${this.base}/tenants/me/access-state`);
  }

  activateTrial(planId?: string): Observable<TenantSubscription> {
    return this.http.post<TenantSubscription>(`${this.base}/tenants/me/subscribe/trial`, { planId: planId ?? null });
  }

  getMyPayments(): Observable<SubscriptionPayment[]> {
    return this.http.get<SubscriptionPayment[]>(`${this.base}/tenants/me/payments`);
  }

  submitManualPayment(formData: FormData): Observable<SubscriptionPayment> {
    return this.http.post<SubscriptionPayment>(`${this.base}/tenants/me/payments/manual`, formData);
  }

  // Super Admin
  getOverview(): Observable<AdminOverview> {
    return this.http.get<AdminOverview>(`${this.admin}/overview`);
  }

  getUsers(search?: string, status?: string, businessType?: string): Observable<AdminUserListItem[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    if (status) params = params.set('status', status);
    if (businessType) params = params.set('businessType', businessType);
    return this.http.get<AdminUserListItem[]>(`${this.admin}/users`, { params });
  }

  getUserCard(userId: string): Observable<AdminUserCard> {
    return this.http.get<AdminUserCard>(`${this.admin}/users/${userId}`);
  }

  createUser(payload: Record<string, unknown>): Observable<AdminUserCard> {
    return this.http.post<AdminUserCard>(`${this.admin}/users`, payload);
  }

  updateUser(userId: string, payload: Record<string, unknown>): Observable<AdminUserCard> {
    return this.http.put<AdminUserCard>(`${this.admin}/users/${userId}`, payload);
  }

  deleteUser(userId: string): Observable<void> {
    return this.http.delete<void>(`${this.admin}/users/${userId}`);
  }

  manageSubscription(tenantId: string, payload: Record<string, unknown>): Observable<TenantSubscription> {
    return this.http.post<TenantSubscription>(`${this.admin}/tenants/${tenantId}/subscription`, payload);
  }

  getAllPlans(): Observable<SubscriptionPlan[]> {
    return this.http.get<SubscriptionPlan[]>(`${this.admin}/plans`);
  }

  createPlan(payload: Record<string, unknown>): Observable<SubscriptionPlan> {
    return this.http.post<SubscriptionPlan>(`${this.admin}/plans`, payload);
  }

  updatePlan(id: string, payload: Record<string, unknown>): Observable<SubscriptionPlan> {
    return this.http.put<SubscriptionPlan>(`${this.admin}/plans/${id}`, payload);
  }

  getAllPaymentMethods(): Observable<PaymentMethodConfig[]> {
    return this.http.get<PaymentMethodConfig[]>(`${this.admin}/payment-methods`);
  }

  createPaymentMethod(payload: Record<string, unknown>): Observable<PaymentMethodConfig> {
    return this.http.post<PaymentMethodConfig>(`${this.admin}/payment-methods`, payload);
  }

  updatePaymentMethod(id: string, payload: Record<string, unknown>): Observable<PaymentMethodConfig> {
    return this.http.put<PaymentMethodConfig>(`${this.admin}/payment-methods/${id}`, payload);
  }

  getPayments(status?: string): Observable<SubscriptionPayment[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<SubscriptionPayment[]>(`${this.admin}/payments`, { params });
  }

  reviewPayment(paymentId: string, approve: boolean, adminNotes?: string): Observable<SubscriptionPayment> {
    return this.http.post<SubscriptionPayment>(`${this.admin}/payments/${paymentId}/review`, { approve, adminNotes });
  }

  getProofUrl(paymentId: string): string {
    return `${this.admin}/payments/${paymentId}/proof`;
  }

  downloadProofBlob(paymentId: string): Observable<Blob> {
    return this.http.get(`${this.admin}/payments/${paymentId}/proof`, { responseType: 'blob' });
  }

  getSettings(): Observable<GeneralSettings> {
    return this.http.get<GeneralSettings>(`${this.admin}/settings`);
  }

  updateSettings(payload: GeneralSettings): Observable<GeneralSettings> {
    return this.http.put<GeneralSettings>(`${this.admin}/settings`, payload);
  }

  getBusinessTypes(): Observable<BusinessTypeConfig[]> {
    return this.http.get<BusinessTypeConfig[]>(`${this.admin}/business-types`);
  }

  updateBusinessType(id: string, payload: Record<string, unknown>): Observable<BusinessTypeConfig> {
    return this.http.put<BusinessTypeConfig>(`${this.admin}/business-types/${id}`, payload);
  }
}
