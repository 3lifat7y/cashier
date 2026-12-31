import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  AdminApiService,
  PaymentMethodConfig,
  SubscriptionPayment,
  SubscriptionPlan,
  TenantSubscription,
} from '../../core/services/admin-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';

@Component({
  selector: 'app-plans-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DecimalPipe, DatePipe],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]" dir="rtl">
      <!-- Top Bar -->
      <header class="sticky top-0 z-20 border-b border-[var(--border-color)] bg-[var(--surface-card)]">
        <div class="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center font-black text-lg">
              C
            </span>
            <div class="leading-tight">
              <div class="font-bold text-base">{{ session.storeName() }}</div>
              <div class="text-xs text-[var(--text-muted)]">
                أهلاً {{ session.user()?.fullName }} • اختيار الباقة والدفع
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 text-xs">
            @if (session.hasActiveSubscription()) {
              <a
                routerLink="/dashboard"
                class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold hover:opacity-90"
              >
                الدخول إلى الكاشير
              </a>
            }
            <button
              type="button"
              (click)="session.toggleTheme()"
              class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] hover:bg-[var(--surface-hover)]"
            >
              {{ session.theme() === 'dark' ? 'نهاري' : 'ليلي' }}
            </button>
            <button
              type="button"
              (click)="logout()"
              class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] text-[var(--status-danger)] hover:bg-[var(--surface-hover)]"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-4 py-8 sm:py-12 space-y-8">
        <!-- Hero Heading + 4-step indicator -->
        <div class="text-center max-w-2xl mx-auto space-y-3">
          <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[var(--accent-pear)] text-[#000000] text-xs font-bold">
            الخطوة الأخيرة: اختر الباقة المناسبة لمتجرك
          </div>
          <h1 class="text-3xl sm:text-4xl font-bold leading-snug">
            باقات منصة <span class="text-[#2B6CA3]">cashier</span>
          </h1>
          <p class="text-sm text-[var(--text-secondary)]">
            اختر الباقة التجريبية المجانية للتشغيل الفوري، أو اشترك في إحدى الباقات المدفوعة وأتمم الدفع لفتح الكاشير لمتجرك
            <strong>{{ session.storeName() }}</strong>.
          </p>
        </div>

        <!-- Pending Payment Banner -->
        @if (pendingPayment(); as pp) {
          <div class="rounded-2xl border border-[var(--accent)] bg-[var(--accent-pear)]/65 text-[#000000] p-5 flex flex-wrap items-center justify-between gap-4">
            <div class="space-y-1">
              <div class="font-bold text-sm">لديك طلب دفع قيد مراجعة الإدارة</div>
              <div class="text-xs">
                الباقة: <strong>{{ pp.planNameAr }}</strong> • المبلغ: <strong>{{ pp.amount }} {{ pp.currency }}</strong> •
                تاريخ الطلب: <span class="font-mono">{{ pp.createdAtUtc | date:'yyyy-MM-dd HH:mm' }}</span>
              </div>
              <div class="text-xs opacity-80">سيتم تفعيل اشتراكك وفتح الكاشير تلقائياً فور موافقة مدير المنصة على الدفعة.</div>
            </div>
            <span class="px-3 py-1.5 rounded-full bg-[#000000] text-[#FBFBF8] text-xs font-bold">
              قيد المراجعة
            </span>
          </div>
        }

        <!-- Current Subscription Info (if already subscribed/expired) -->
        @if (currentSub(); as sub) {
          <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              اشتراكك الحالي: <strong>{{ sub.planNameAr }}</strong> — الحالة:
              <span class="font-bold">{{ sub.status }}</span> — تاريخ الانتهاء:
              <span class="font-mono">{{ sub.expiresAtUtc | date:'yyyy-MM-dd' }}</span>
            </div>
            @if (session.hasActiveSubscription()) {
              <a routerLink="/dashboard" class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold">
                العودة للوحة التحكم
              </a>
            }
          </div>
        }

        @if (notice()) {
          <div class="rounded-xl border border-[var(--status-success)] bg-[#DCFCE7] text-[#14532D] px-4 py-3 text-sm font-semibold">
            {{ notice() }}
          </div>
        }

        @if (error()) {
          <div class="rounded-xl border border-[var(--status-danger)] bg-[#FEE2E2] text-[#7F1D1D] px-4 py-3 text-sm font-semibold">
            {{ error() }}
          </div>
        }

        <!-- Full-Size Plans Grid -->
        <section class="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          @for (plan of plans(); track plan.id) {
            <div
              class="rounded-3xl border-2 bg-[var(--surface-card)] p-7 flex flex-col justify-between gap-6"
              [class.border-[var(--accent)]]="selectedPlan()?.id === plan.id || (plan.allowOfflineSync && !selectedPlan())"
              [class.border-[var(--border-color)]]="selectedPlan()?.id !== plan.id && !(plan.allowOfflineSync && !selectedPlan())"
            >
              <div class="space-y-4">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <h2 class="text-xl font-bold">{{ plan.nameAr }}</h2>
                    <div class="text-xs text-[var(--text-muted)] font-mono mt-0.5">{{ plan.code }}</div>
                  </div>
                  @if (plan.isTrialPlan) {
                    <span class="px-3 py-1 rounded-full bg-[var(--accent-pear)] text-[#000000] text-xs font-bold">
                      تجربة مجانية
                    </span>
                  } @else if (plan.allowOfflineSync) {
                    <span class="px-3 py-1 rounded-full bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold">
                      الأكثر طلباً
                    </span>
                  }
                </div>

                <div class="py-2">
                  <span class="text-4xl font-black">
                    {{ plan.price === 0 ? 'مجاناً' : (plan.price | number:'1.0-2') }}
                  </span>
                  @if (plan.price > 0) {
                    <span class="text-base font-bold mr-1">{{ plan.currency }}</span>
                  }
                  <div class="text-xs text-[var(--text-muted)] mt-1">لمدة {{ plan.durationDays }} يوم</div>
                </div>

                <p class="text-sm text-[var(--text-secondary)] leading-relaxed">{{ plan.descriptionAr }}</p>

                <!-- Limits -->
                <div class="grid grid-cols-3 gap-2 text-center text-xs">
                  <div class="rounded-xl bg-[var(--surface-muted)] border border-[var(--border-color)] p-2.5">
                    <div class="font-bold text-base">{{ plan.maxBranches }}</div>
                    <div class="text-[var(--text-muted)]">فروع</div>
                  </div>
                  <div class="rounded-xl bg-[var(--surface-muted)] border border-[var(--border-color)] p-2.5">
                    <div class="font-bold text-base">{{ plan.maxUsers }}</div>
                    <div class="text-[var(--text-muted)]">مستخدمين</div>
                  </div>
                  <div class="rounded-xl bg-[var(--surface-muted)] border border-[var(--border-color)] p-2.5">
                    <div class="font-bold text-base">{{ plan.maxDevices }}</div>
                    <div class="text-[var(--text-muted)]">أجهزة</div>
                  </div>
                </div>

                <!-- Features -->
                <ul class="space-y-2 text-sm text-[var(--text-secondary)] pt-1">
                  @for (feat of plan.features; track feat) {
                    <li class="flex items-start gap-2">
                      <span class="text-[#2B6CA3] font-bold">✓</span>
                      <span>{{ feat }}</span>
                    </li>
                  }
                </ul>

                @if (plan.termsAr) {
                  <div class="text-xs text-[var(--text-muted)] border-t border-[var(--border-color)] pt-3">
                    {{ plan.termsAr }}
                  </div>
                }
              </div>

              <div>
                @if (plan.isTrialPlan) {
                  <button
                    type="button"
                    (click)="startTrial(plan)"
                    [disabled]="busy()"
                    class="w-full py-3.5 rounded-2xl bg-[var(--accent-pear)] text-[#000000] font-bold text-sm hover:opacity-90 disabled:opacity-60"
                  >
                    {{ busy() ? 'جاري التفعيل...' : 'ابدأ التجربة المجانية وافتح الكاشير' }}
                  </button>
                } @else {
                  <button
                    type="button"
                    (click)="choosePaidPlan(plan)"
                    class="w-full py-3.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] font-bold text-sm hover:opacity-90"
                  >
                    اختيار باقة {{ plan.nameAr }} والمتابعة للدفع
                  </button>
                }
              </div>
            </div>
          }
        </section>

        <!-- Payment Checkout Section (appears when user picks a paid plan) -->
        @if (selectedPlan(); as plan) {
          <section id="payment-section" class="rounded-3xl border-2 border-[var(--accent)] bg-[var(--surface-card)] p-6 sm:p-8 space-y-6">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-4">
              <div>
                <h2 class="text-xl font-bold">إتمام الدفع لباقة «{{ plan.nameAr }}»</h2>
                <p class="text-xs text-[var(--text-secondary)] mt-1">
                  المبلغ المطلوب: <strong>{{ plan.price | number:'1.0-2' }} {{ plan.currency }}</strong> لمدة {{ plan.durationDays }} يوم
                </p>
              </div>
              <button
                type="button"
                (click)="selectedPlan.set(null)"
                class="px-3.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs"
              >
                تغيير الباقة
              </button>
            </div>

            <div class="space-y-3">
              <div class="text-sm font-bold">اختر طريقة الدفع:</div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                @for (m of paymentMethods(); track m.id) {
                  <button
                    type="button"
                    (click)="selectedMethodId = m.id"
                    class="text-right rounded-2xl border-2 p-4 space-y-1.5"
                    [class.border-[var(--accent)]]="selectedMethodId === m.id"
                    [class.bg-[var(--surface-muted)]]="selectedMethodId === m.id"
                    [class.border-[var(--border-color)]]="selectedMethodId !== m.id"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-bold text-sm">{{ m.nameAr }}</span>
                      <span class="px-2 py-0.5 rounded-full text-xs font-semibold" [class.bg-[var(--accent-pear)]]="m.flowType === 'Manual'" [class.text-[#000000]]="m.flowType === 'Manual'" [class.bg-[var(--accent)]]="m.flowType === 'Automatic'">
                        {{ m.flowType === 'Manual' ? 'يدوي' : 'تلقائي' }}
                      </span>
                    </div>
                    @if (m.instructionsAr) {
                      <p class="text-xs text-[var(--text-secondary)]">{{ m.instructionsAr }}</p>
                    }
                    @if (m.accountInfo) {
                      <div class="text-xs font-mono font-bold pt-1">رقم/حساب التحويل: {{ m.accountInfo }}</div>
                    }
                  </button>
                }
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div class="space-y-1.5">
                <label class="block font-semibold text-[var(--text-secondary)]">رقم مرجع التحويل (اختياري)</label>
                <input
                  type="text"
                  [(ngModel)]="referenceNumber"
                  placeholder="مثال: INSTA-123456"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm"
                />
              </div>
              <div class="space-y-1.5">
                <label class="block font-semibold text-[var(--text-secondary)]">رفع صورة / PDF إثبات التحويل</label>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.pdf"
                  (change)="onFileSelected($event)"
                  class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs"
                />
              </div>
              <div class="md:col-span-2 space-y-1.5">
                <label class="block font-semibold text-[var(--text-secondary)]">ملاحظات إضافية (اختياري)</label>
                <textarea
                  rows="2"
                  [(ngModel)]="customerNotes"
                  placeholder="أي تفاصيل تساعد الأدمن في مراجعة التحويل بسرعة..."
                  class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm"
                ></textarea>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                (click)="submitPayment()"
                [disabled]="busy()"
                class="px-7 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] font-bold text-sm hover:opacity-90 disabled:opacity-60"
              >
                {{ busy() ? 'جاري إرسال الطلب...' : 'إرسال طلب الدفع وإثبات التحويل' }}
              </button>
            </div>
          </section>
        }
      </main>
    </div>
  `,
})
export class PlansPageComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly router = inject(Router);
  readonly session = inject(PlatformSessionService);

  readonly plans = signal<SubscriptionPlan[]>([]);
  readonly paymentMethods = signal<PaymentMethodConfig[]>([]);
  readonly currentSub = signal<TenantSubscription | null>(null);
  readonly pendingPayment = signal<SubscriptionPayment | null>(null);
  readonly selectedPlan = signal<SubscriptionPlan | null>(null);

  readonly busy = signal(false);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  selectedMethodId = '';
  referenceNumber = '';
  customerNotes = '';
  proofFile: File | null = null;

  ngOnInit(): void {
    this.session.applyDocumentTitle('الباقات والاشتراكات');
    this.loadData();
  }

  loadData(): void {
    this.adminApi.getPublicPlans().subscribe({ next: (list) => this.plans.set(list ?? []), error: () => {} });
    this.adminApi.getPublicPaymentMethods().subscribe({
      next: (list) => {
        this.paymentMethods.set(list ?? []);
        if (list?.length && !this.selectedMethodId) this.selectedMethodId = list[0].id;
      },
      error: () => {},
    });
    this.adminApi.getMySubscription().subscribe({
      next: (sub) => {
        this.currentSub.set(sub);
        if (sub && ['Active', 'Trial', 'GracePeriod'].includes(sub.status) && sub.daysRemaining > 0) {
          this.session.markSubscriptionActive();
        }
      },
      error: () => {},
    });
    this.adminApi.getMyPayments().subscribe({
      next: (list) => {
        const pending = list.find((p) => p.status === 'Pending') ?? null;
        this.pendingPayment.set(pending);
      },
      error: () => {},
    });
  }

  startTrial(plan: SubscriptionPlan): void {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    this.adminApi.activateTrial(plan.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.session.markSubscriptionActive();
        this.router.navigateByUrl('/dashboard');
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(err?.error?.detail ?? 'تعذّر تفعيل التجربة المجانية.');
      },
    });
  }

  choosePaidPlan(plan: SubscriptionPlan): void {
    this.selectedPlan.set(plan);
    this.error.set(null);
    this.notice.set(null);
    setTimeout(() => {
      document.getElementById('payment-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.proofFile = input.files?.[0] ?? null;
  }

  submitPayment(): void {
    const plan = this.selectedPlan();
    if (!plan || !this.selectedMethodId) {
      this.error.set('اختر الباقة وطريقة الدفع أولاً.');
      return;
    }

    const fd = new FormData();
    fd.append('planId', plan.id);
    fd.append('paymentMethodId', this.selectedMethodId);
    if (this.referenceNumber) fd.append('referenceNumber', this.referenceNumber);
    if (this.customerNotes) fd.append('customerNotes', this.customerNotes);
    if (this.proofFile) fd.append('proofFile', this.proofFile);

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    this.adminApi.submitManualPayment(fd).subscribe({
      next: (payment) => {
        this.busy.set(false);
        this.pendingPayment.set(payment);
        this.session.updatePaymentState('Pending', null, payment.planNameAr, false);
        this.selectedPlan.set(null);
        this.referenceNumber = '';
        this.customerNotes = '';
        this.proofFile = null;
        this.router.navigateByUrl('/subscription-pending');
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(err?.error?.detail ?? 'تعذّر إرسال طلب الدفع.');
      },
    });
  }

  logout(): void {
    this.session.clearSession();
    this.router.navigate(['/login']);
  }
}
