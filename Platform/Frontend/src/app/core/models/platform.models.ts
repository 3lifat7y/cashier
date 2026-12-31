export interface ServiceDefinition {
  key: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  icon: string;
  routePrefix: string;
  isAvailable: boolean;
  defaultModules: string[];
}

export interface RegisterTenantRequest {
  fullName: string;
  phoneNumber: string;
  password: string;
  email?: string | null;
  businessType: string;
  storeName: string;
  storePhone?: string | null;
  address?: string | null;
  currency?: string | null;
  timeZoneId?: string | null;
  receiptFooter?: string | null;
}

export interface LoginRequest {
  phoneNumber: string;
  password: string;
}

export interface UpdateTenantProfileRequest {
  storeName: string;
  storePhone?: string | null;
  address?: string | null;
  currency?: string | null;
  timeZoneId?: string | null;
  logoUrl?: string | null;
  receiptFooter?: string | null;
}

export interface TenantSummary {
  id: string;
  storeName: string;
  slug: string;
  businessType: string;
  routePrefix: string;
  storePhone?: string | null;
  address?: string | null;
  currency: string;
  timeZoneId: string;
  logoUrl?: string | null;
  receiptFooter?: string | null;
  planCode: string;
  enabledModules: string[];
}

export interface UserSummary {
  id: string;
  fullName: string;
  phoneNumber: string;
  email?: string | null;
  role: string;
  defaultBranchId?: string | null;
}

export interface BranchSummary {
  id: string;
  name: string;
  code: string;
  isMainBranch: boolean;
}

export interface AuthResponse {
  accessToken: string;
  expiresAtUtc: string;
  user: UserSummary;
  tenant: TenantSummary;
  branch: BranchSummary;
  redirectRoute: string;
  hasActiveSubscription?: boolean;
  lastPaymentStatus?: 'None' | 'Pending' | 'Approved' | 'Rejected' | string;
  lastPaymentNote?: string | null;
  lastPaymentPlanName?: string | null;
}
