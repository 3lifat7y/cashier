import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PlatformApiService } from '../../core/services/platform-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';
import { AdminApiService, PaymentMethodConfig, SubscriptionPlan, TenantSubscription } from '../../core/services/admin-api.service';

@Component({
  selector: 'app-cashier-shell',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, DatePipe],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]">
      <!-- Dynamic Store Header -->
      <header class="sticky top-0 z-20 border-b border-[var(--border-color)] bg-[var(--surface-card)]">
        <div class="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center font-bold text-lg">
              {{ storeInitial() }}
            </span>
            <div class="leading-tight">
              <div class="font-bold text-base">{{ session.storeName() }}</div>
              <div class="text-xs text-[var(--text-muted)]">
                {{ session.branch()?.name || 'الفرع الرئيسي' }} • هوية المتجر والمزامنة
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 text-xs">
            <a
              routerLink="/dashboard"
              class="px-3.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] font-bold hover:opacity-90 transition"
            >
              العودة للوحة التحكم
            </a>
            <a
              routerLink="/pos"
              class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] hover:bg-[var(--surface-hover)] transition"
            >
              فتح الكاشير
            </a>
            <button
              type="button"
              (click)="session.toggleTheme()"
              class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] hover:bg-[var(--surface-hover)] transition"
            >
              {{ session.theme() === 'dark' ? 'نهاري' : 'ليلي' }}
            </button>
            <button
              type="button"
              (click)="logout()"
              class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] text-[var(--status-danger)] hover:bg-[var(--surface-hover)] transition"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>
      </header>

      <main class="max-w-6xl mx-auto px-4 py-6 space-y-5">
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <!-- Update Store Branding Form -->
          <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-4">
            <h2 class="font-bold text-base">تحديث اسم الكاشير وهوية المتجر</h2>

            @if (statusMessage()) {
              <div class="rounded-xl border border-[var(--status-success)] bg-[var(--status-success)]/10 px-3 py-2 text-xs text-[var(--status-success)]">
                {{ statusMessage() }}
              </div>
            }
            @if (errorMessage()) {
              <div class="rounded-xl border border-[var(--status-danger)] bg-[var(--status-danger)]/10 px-3 py-2 text-xs text-[var(--status-danger)]">
                {{ errorMessage() }}
              </div>
            }

            <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="space-y-3 text-xs">
              <div class="space-y-1">
                <label class="block text-[var(--text-secondary)]">اسم الكاشير / المحل</label>
                <input
                  type="text"
                  formControlName="storeName"
                  class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm font-semibold focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div class="space-y-1">
                <label class="block text-[var(--text-secondary)]">هاتف المحل</label>
                <input
                  type="tel"
                  formControlName="storePhone"
                  class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div class="space-y-1">
                <label class="block text-[var(--text-secondary)]">العنوان</label>
                <input
                  type="text"
                  formControlName="address"
                  class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div class="space-y-1">
                <label class="block text-[var(--text-secondary)]">تذييل الفاتورة</label>
                <input
                  type="text"
                  formControlName="receiptFooter"
                  class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <button
                type="submit"
                [disabled]="saving()"
                class="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold hover:opacity-90 disabled:opacity-60 transition"
              >
                {{ saving() ? 'جاري الحفظ...' : 'حفظ وتحديث الاسم في السيستم كله' }}
              </button>
            </form>
          </div>

          <!-- Offline SQLite Sync Engine Panel -->
          <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h2 class="font-bold text-base">المزامنة والأوفلاين (SQLite Sync)</h2>
              <span
                class="px-2.5 py-1 rounded-full text-xs font-medium border"
                [class.border-[var(--status-success)]]="isOnline()"
                [class.text-[var(--status-success)]]="isOnline()"
                [class.border-[var(--status-warning)]]="!isOnline()"
                [class.text-[var(--status-warning)]]="!isOnline()"
              >
                {{ isOnline() ? '● متصل' : '◐ أوفلاين' }}
              </span>
            </div>

            <div class="grid grid-cols-2 gap-3 text-xs">
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-3 space-y-1">
                <div class="text-[var(--text-muted)]">وضع التشغيل</div>
                <div class="font-bold text-sm">{{ syncStatus()?.runMode || 'Cloud' }}</div>
              </div>
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-3 space-y-1">
                <div class="text-[var(--text-muted)]">قاعدة البيانات</div>
                <div class="font-bold text-sm">{{ syncStatus()?.databaseProvider || 'Sqlite' }}</div>
              </div>
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-3 space-y-1">
                <div class="text-[var(--text-muted)]">الأجهزة المسجّلة</div>
                <div class="font-bold text-sm">{{ syncStatus()?.registeredDevicesCount ?? 0 }} جهاز</div>
              </div>
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-3 space-y-1">
                <div class="text-[var(--text-muted)]">الكيانات المدعومة</div>
                <div class="font-bold text-sm">{{ syncStatus()?.pendingChangesSupportedEntities ?? 4 }} كيانات</div>
              </div>
            </div>

            @if (syncMessage()) {
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                {{ syncMessage() }}
              </div>
            }

            <div class="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                (click)="runPullSync()"
                [disabled]="syncBusy()"
                class="flex-1 py-2.5 px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold hover:opacity-90 disabled:opacity-60 transition"
              >
                {{ syncBusy() ? 'جاري الفحص...' : 'فحص ومزامنة التغييرات الآن' }}
              </button>
              <button
                type="button"
                (click)="registerCurrentDevice()"
                [disabled]="syncBusy()"
                class="py-2.5 px-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] font-medium hover:bg-[var(--surface-hover)] disabled:opacity-60 transition"
              >
                تسجيل هذا الجهاز للمزامنة
              </button>
            </div>

            <!-- Live Receipt Preview -->
            <div class="pt-3 border-t border-[var(--border-color)] space-y-2">
              <div class="text-xs font-semibold text-[var(--text-secondary)]">معاينة ترويسة الفاتورة المطبوعة</div>
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4 text-center font-mono text-xs space-y-1.5">
                <div class="text-sm font-bold">{{ profileForm.controls.storeName.value || session.storeName() }}</div>
                <div class="text-[var(--text-secondary)]">{{ profileForm.controls.address.value || '—' }}</div>
                <div class="text-[var(--text-secondary)]">{{ profileForm.controls.storePhone.value || '—' }}</div>
                <div class="border-t border-dashed border-[var(--border-color)] pt-1.5 text-[var(--text-muted)]">
                  {{ profileForm.controls.receiptFooter.value || 'شكراً لزيارتكم' }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Subscription Status & Manual Payment Proof Submission -->
        <section class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-bold text-base">باقتي واشتراكي</h2>
            @if (subscription(); as sub) {
              <span class="px-3 py-1 rounded-full bg-[var(--accent-pear)] text-[#000000] text-xs font-bold">
                {{ sub.planNameAr }} • {{ sub.status }} • متبقي {{ sub.daysRemaining }} يوم
              </span>
            }
          </div>

          @if (subscription(); as sub) {
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-3">
                <div class="text-[var(--text-muted)]">تاريخ الانتهاء</div>
                <div class="font-mono font-bold mt-0.5">{{ sub.expiresAtUtc | date:'yyyy-MM-dd' }}</div>
              </div>
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-3">
                <div class="text-[var(--text-muted)]">الحد الأقصى للفروع</div>
                <div class="font-bold mt-0.5">{{ sub.maxBranches }} فرع</div>
              </div>
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-3">
                <div class="text-[var(--text-muted)]">الحد الأقصى للمستخدمين</div>
                <div class="font-bold mt-0.5">{{ sub.maxUsers }} مستخدم</div>
              </div>
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-3">
                <div class="text-[var(--text-muted)]">أجهزة المزامنة</div>
                <div class="font-bold mt-0.5">{{ sub.maxDevices }} جهاز</div>
              </div>
            </div>
          }

          @if (paymentMethods().length > 0 && plans().length > 0) {
            <div class="pt-3 border-t border-[var(--border-color)] space-y-3 text-xs">
              <div class="font-semibold">تجديد أو ترقية الباقة (رفع إثبات التحويل اليدوي)</div>
              @if (paymentMessage()) {
                <div class="rounded-xl border border-[var(--accent)] bg-[var(--accent-pear)]/60 text-[#000000] px-3 py-2 font-semibold">
                  {{ paymentMessage() }}
                </div>
              }
              <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                <select [(ngModel)]="selectedPlanId" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]">
                  @for (p of plans(); track p.id) {
                    <option [ngValue]="p.id">{{ p.nameAr }} — {{ p.price }} {{ p.currency }}</option>
                  }
                </select>
                <select [(ngModel)]="selectedMethodId" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]">
                  @for (m of paymentMethods(); track m.id) {
                    <option [ngValue]="m.id">{{ m.nameAr }}</option>
                  }
                </select>
                <input type="text" [(ngModel)]="paymentRef" placeholder="رقم مرجع التحويل" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              </div>
              <div class="flex flex-wrap items-center gap-3">
                <input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" (change)="onProofFileSelected($event)" class="text-xs" />
                <button
                  type="button"
                  (click)="submitPaymentProof()"
                  [disabled]="submittingPayment()"
                  class="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold hover:opacity-90 disabled:opacity-60"
                >
                  {{ submittingPayment() ? 'جاري الإرسال...' : 'إرسال طلب التفعيل للمراجعة' }}
                </button>
              </div>
            </div>
          }
        </section>
      </main>
    </div>
  `,
})
export class CashierShellComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PlatformApiService);
  private readonly adminApi = inject(AdminApiService);
  private readonly router = inject(Router);
  readonly session = inject(PlatformSessionService);

  readonly subscription = signal<TenantSubscription | null>(null);
  readonly plans = signal<SubscriptionPlan[]>([]);
  readonly paymentMethods = signal<PaymentMethodConfig[]>([]);
  readonly paymentMessage = signal<string | null>(null);
  readonly submittingPayment = signal(false);
  selectedPlanId = '';
  selectedMethodId = '';
  paymentRef = '';
  selectedProofFile: File | null = null;

  readonly saving = signal(false);
  readonly syncBusy = signal(false);
  readonly statusMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly syncMessage = signal<string | null>(null);
  readonly isOnline = signal(typeof navigator !== 'undefined' ? navigator.onLine : true);
  readonly syncStatus = signal<{
    tenantId: string;
    runMode: string;
    databaseProvider: string;
    registeredDevicesCount: number;
    pendingChangesSupportedEntities: number;
    serverTimestampUtc: string;
  } | null>(null);

  readonly storeInitial = computed(() => (this.session.storeName() || 'C').trim().charAt(0));

  readonly profileForm = this.fb.nonNullable.group({
    storeName: ['', [Validators.required, Validators.minLength(2)]],
    storePhone: [''],
    address: [''],
    receiptFooter: [''],
  });

  ngOnInit(): void {
    const t = this.session.tenant();
    if (t) {
      this.session.applyDocumentTitle(t.storeName);
      this.profileForm.patchValue({
        storeName: t.storeName,
        storePhone: t.storePhone ?? '',
        address: t.address ?? '',
        receiptFooter: t.receiptFooter ?? '',
      });
    }

    this.loadSyncStatus();
    this.adminApi.getMySubscription().subscribe({ next: (s) => this.subscription.set(s), error: () => {} });
    this.adminApi.getPublicPlans().subscribe({
      next: (list) => {
        const paid = list.filter((p) => !p.isTrialPlan);
        this.plans.set(paid);
        if (paid.length) this.selectedPlanId = paid[0].id;
      },
      error: () => {},
    });
    this.adminApi.getPublicPaymentMethods().subscribe({
      next: (list) => {
        this.paymentMethods.set(list);
        if (list.length) this.selectedMethodId = list[0].id;
      },
      error: () => {},
    });
  }

  onProofFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedProofFile = input.files?.[0] ?? null;
  }

  submitPaymentProof(): void {
    if (!this.selectedPlanId || !this.selectedMethodId) return;
    const fd = new FormData();
    fd.append('planId', this.selectedPlanId);
    fd.append('paymentMethodId', this.selectedMethodId);
    if (this.paymentRef) fd.append('referenceNumber', this.paymentRef);
    if (this.selectedProofFile) fd.append('proofFile', this.selectedProofFile);
    this.submittingPayment.set(true);
    this.paymentMessage.set(null);
    this.adminApi.submitManualPayment(fd).subscribe({
      next: () => {
        this.submittingPayment.set(false);
        this.paymentRef = '';
        this.selectedProofFile = null;
        this.paymentMessage.set('تم إرسال طلب الدفع وإثبات التحويل بنجاح! بانتظار مراجعة مدير المنصة.');
      },
      error: (err) => {
        this.submittingPayment.set(false);
        this.paymentMessage.set(err?.error?.detail ?? 'تعذّر إرسال طلب الدفع.');
      },
    });
  }

  saveProfile(): void {
    this.statusMessage.set(null);
    this.errorMessage.set(null);
    if (this.profileForm.invalid) {
      this.errorMessage.set('اسم الكاشير مطلوب ولا يقل عن حرفين.');
      return;
    }

    const raw = this.profileForm.getRawValue();
    this.saving.set(true);
    this.api
      .updateMyTenant({
        storeName: raw.storeName,
        storePhone: raw.storePhone || null,
        address: raw.address || null,
        receiptFooter: raw.receiptFooter || null,
        currency: this.session.tenant()?.currency ?? 'EGP',
        timeZoneId: this.session.tenant()?.timeZoneId ?? 'Africa/Cairo',
      })
      .subscribe({
        next: (updated) => {
          this.session.updateTenant(updated);
          this.saving.set(false);
          this.statusMessage.set('تم حفظ الاسم الجديد وتحديثه في السيستم كله.');
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'تعذّر تحديث بيانات المتجر.');
        },
      });
  }

  loadSyncStatus(): void {
    this.api.getSyncStatus().subscribe({
      next: (s) => this.syncStatus.set(s),
      error: () => {},
    });
  }

  runPullSync(): void {
    this.syncBusy.set(true);
    this.syncMessage.set(null);
    this.api.pullSync().subscribe({
      next: (res) => {
        this.syncBusy.set(false);
        this.syncMessage.set(`تمت المزامنة بنجاح — عدد السجلات الراجعة من السيرفر: ${res.changes.length}`);
        this.loadSyncStatus();
      },
      error: (err) => {
        this.syncBusy.set(false);
        this.syncMessage.set(err?.error?.detail ?? 'تعذّر الاتصال بمحرك المزامنة.');
      },
    });
  }

  registerCurrentDevice(): void {
    this.syncBusy.set(true);
    this.syncMessage.set(null);
    const label = `جهاز ${this.session.storeName()} - ${new Date().toLocaleDateString('en-GB')}`;
    this.api.registerSyncDevice(label, 'Web/Desktop').subscribe({
      next: (device) => {
        this.syncBusy.set(false);
        this.syncMessage.set(`تم تسجيل الجهاز بنجاح بكود: ${device.deviceCode}`);
        this.loadSyncStatus();
      },
      error: (err) => {
        this.syncBusy.set(false);
        this.syncMessage.set(err?.error?.detail ?? 'تعذّر تسجيل الجهاز.');
      },
    });
  }

  logout(): void {
    this.session.clearSession();
    this.router.navigate(['/login']);
  }
}
