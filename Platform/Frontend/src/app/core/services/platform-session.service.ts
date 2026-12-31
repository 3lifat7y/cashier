import { Injectable, computed, signal } from '@angular/core';
import { AuthResponse, BranchSummary, TenantSummary, UserSummary } from '../models/platform.models';

const STORAGE_KEY = 'cashier_platform_session_v1';
const THEME_KEY = 'cashier_platform_theme';

@Injectable({ providedIn: 'root' })
export class PlatformSessionService {
  private readonly sessionState = signal<AuthResponse | null>(this.loadSession());
  readonly theme = signal<'dark' | 'light'>(this.loadTheme());

  readonly isAuthenticated = computed(() => {
    const s = this.sessionState();
    if (!s?.accessToken) return false;
    return new Date(s.expiresAtUtc).getTime() > Date.now();
  });

  readonly accessToken = computed(() => this.sessionState()?.accessToken ?? null);
  readonly user = computed<UserSummary | null>(() => this.sessionState()?.user ?? null);
  readonly tenant = computed<TenantSummary | null>(() => this.sessionState()?.tenant ?? null);
  readonly branch = computed<BranchSummary | null>(() => this.sessionState()?.branch ?? null);
  readonly storeName = computed(() => this.sessionState()?.tenant?.storeName ?? 'cashier');
  readonly hasActiveSubscription = computed(() => {
    const s = this.sessionState();
    if (!s) return false;
    if (s.user?.role === 'SuperAdmin') return true;
    return s.hasActiveSubscription === true;
  });

  readonly lastPaymentStatus = computed(() => this.sessionState()?.lastPaymentStatus ?? 'None');
  readonly lastPaymentNote = computed(() => this.sessionState()?.lastPaymentNote ?? null);
  readonly lastPaymentPlanName = computed(() => this.sessionState()?.lastPaymentPlanName ?? null);
  readonly approvalBannerDismissed = signal(false);

  readonly showApprovalBanner = computed(() =>
    this.isAuthenticated() &&
    this.hasActiveSubscription() &&
    this.lastPaymentStatus() === 'Approved' &&
    !this.approvalBannerDismissed() &&
    this.user()?.role !== 'SuperAdmin',
  );

  dismissApprovalBanner(): void {
    this.approvalBannerDismissed.set(true);
  }

  updatePaymentState(status: string, note?: string | null, planName?: string | null, hasActive?: boolean): void {
    const current = this.sessionState();
    if (!current) return;
    this.approvalBannerDismissed.set(false);
    this.saveSession({
      ...current,
      hasActiveSubscription: hasActive ?? current.hasActiveSubscription,
      lastPaymentStatus: status,
      lastPaymentNote: note ?? null,
      lastPaymentPlanName: planName ?? current.lastPaymentPlanName,
    });
  }

  markSubscriptionActive(): void {
    const current = this.sessionState();
    if (!current) return;
    this.saveSession({ ...current, hasActiveSubscription: true, redirectRoute: '/cashier' });
  }

  saveSession(auth: AuthResponse): void {
    this.sessionState.set(auth);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
      // Bridge unified platform JWT and operator identity into GeneralCashier module storage keys
      sessionStorage.setItem('younes_pos_jwt_token', auth.accessToken);
      localStorage.setItem('younes_pos_jwt_token', auth.accessToken);
      const moduleRole =
        auth.user.role === 'TenantOwner' || auth.user.role === 'TenantAdmin' || auth.user.role === 'SuperAdmin'
          ? 'Admin'
          : 'User';
      const moduleUser = {
        userId: 0,
        username: auth.user.phoneNumber,
        fullName: auth.user.fullName,
        phoneNumber: auth.user.phoneNumber,
        role: moduleRole,
        assignedSections: auth.tenant.enabledModules,
        expiresAtUtc: auth.expiresAtUtc,
      };
      sessionStorage.setItem('younes_pos_user_info', JSON.stringify(moduleUser));
      localStorage.setItem('younes_pos_user_info', JSON.stringify(moduleUser));
    } catch {
      // Ignore storage quota errors
    }
    this.applyDocumentTitle(auth.tenant.storeName);
  }

  updateTenant(tenant: TenantSummary): void {
    const current = this.sessionState();
    if (!current) return;
    const updated: AuthResponse = { ...current, tenant };
    this.saveSession(updated);
  }

  clearSession(): void {
    this.sessionState.set(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem('younes_pos_jwt_token');
      localStorage.removeItem('younes_pos_jwt_token');
      sessionStorage.removeItem('younes_pos_user_info');
      localStorage.removeItem('younes_pos_user_info');
    } catch {
      // Ignore storage errors
    }
    this.applyDocumentTitle(null);
  }

  toggleTheme(): void {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    document.documentElement.setAttribute('data-theme', next);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', next === 'dark' ? '#000000' : '#FBFBF8');
    }
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore
    }
  }

  applyDocumentTitle(storeName?: string | null): void {
    document.title = storeName?.trim()
      ? `${storeName.trim()} | cashier`
      : 'cashier — منصة إدارة الأنشطة التجارية';
  }

  private loadSession(): AuthResponse | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthResponse;
      if (!parsed?.accessToken || new Date(parsed.expiresAtUtc).getTime() <= Date.now()) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private loadTheme(): 'dark' | 'light' {
    try {
      const attr = document.documentElement.getAttribute('data-theme');
      if (attr === 'light' || attr === 'dark') return attr;
      const stored = localStorage.getItem(THEME_KEY);
      return stored === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }
}
