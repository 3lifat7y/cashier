import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  AdminApiService,
  PaymentMethodConfig,
  SubscriptionPlan,
} from '../../core/services/admin-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';

@Component({
  selector: 'app-onboarding-payment',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DecimalPipe],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]" dir="rtl">
      <!-- Top Bar -->
      <header class="border-b border-[var(--border-color)] bg-[var(--surface-card)]">
        <div class="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center font-black text-base">
              C
            </span>
            <div class="leading-tight">
              <div class="font-bold text-sm">cashier — اختيار الباقة والدفع</div>
              <div class="text-xs text-[var(--text-muted)]">
                متجرك: <strong>{{ session.storeName() }}</strong> • الخطوة 4 من 4
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 text-xs">
            <button
              type="button"
              (click)="session.toggleTheme()"
              class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)]"
            >
              {{ session.theme() === 'dark' ? 'نهاري' : 'ليلي' }}
            </button>
            <button
              type="button"
              (click)="enterCashier()"
              class="px-3.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] font-medium hover:bg-[var(--surface-hover)]"
            >
              تخطي والدخول للكاشير
            </button>
          </div>
        </div>
      </header>

      <main class="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <!-- Completed Progress Stepper -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div class="rounded-xl border border-[var(--status-success)] bg-[var(--surface-muted)] text-[var(--status-success)] px-3 py-2 text-center font-semibold">
            ✓ 1. البيانات
          </div>
          <div class="rounded-xl border border-[var(--status-success)] bg-[var(--surface-muted)] text-[var(--status-success)] px-3 py-2 text-center font-semibold">
            ✓ 2. المجال
          </div>
          <div class="rounded-xl border border-[var(--status-success)] bg-[var(--surface-muted)] text-[var(--status-success)] px-3 py-2 text-center font-semibold">
            ✓ 3. بيانات الكاشير
          </div>
          <div class="rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)] px-3 py-2 text-center font-bold">
            4. الباقة والدفع
          </div>
        </div>

        <!-- Intro -->
        <div class="text-center max-w-2xl mx-auto space-y-2">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-pear)] text-[#000000] text-xs font-bold">
            تم إنشاء متجر «{{ session.storeName() }}» بنجاح!
          </span>
          <h1 class="text-2xl sm:text-3xl font-bold">اختر الباقة المناسبة لنشاطك</h1>
          <p class="text-sm text-[var(--text-secondary)]">
            يمكنك البدء فوراً بالتجربة المجانية، أو اختيار باقة مدفوعة ورفع إثبات التحويل ليتم تفعيلها من إدارة المنصة.
          </p>
        </div>

        @if (errorMessage()) {
          <div class="max-w-3xl mx-auto rounded-xl border border-[var(--status-danger)] bg-[#FEE2E2] text-[#7F1D1D] px-4 py-3 text-xs font-semibold">
            {{ errorMessage() }}
          </div>
        }

        @if (successMessage()) {
          <div class="max-w-3xl mx-auto rounded-2xl border border-[var(--status-success)] bg-[var(--accent-pear)] text-[#000000] p-5 space-y-3 text-center">
            <div class="font-bold text-base">{{ successMessage() }}</div>
            <p class="text-xs">يمكنك الدخول الآن إلى الكاشير والبدء في العمل لحين انتهاء مراجعة الدفع.</p>
            <button
              type="button"
              (click)="enterCashier()"
              class="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold text-xs"
            >
              الدخول إلى {{ session.storeName() }} الآن
            </button>
          </div>
        }

        <!-- Plans Grid -->
        @if (loadingPlans()) {
          <div class="text-center py-12 text-sm text-[var(--text-muted)]">جاري تحميل الباقات المتاحة...</div>
        } @else {
          <section class="grid grid-cols-1 md:grid-cols-3 gap-5">
            @for (plan of plans(); track plan.id) {
              <button
                type="button"
                (click)="selectPlan(plan)"
                class="text-right rounded-2xl border p-6 bg-[var(--surface-card)] flex flex-col justify-between gap-5 cursor-pointer"
                [class.border-2]="selectedPlanId() === plan.id"
                [class.border-[var(--accent)]]="selectedPlanId() === plan.id"
                [class.border-[var(--border-color)]]="selectedPlanId() !== plan.id"
              >
                <div class="space-y-3 w-full">
                  <div class="flex items-start justify-between gap-2">
                    <h2 class="font-bold text-lg">{{ plan.nameAr }}</h2>
                    @if (selectedPlanId() === plan.id) {
                      <span class="px-2.5 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold">
                        مختارة
                      </span>
                    } @else if (plan.allowOfflineSync) {
                      <span class="px-2.5 py-0.5 rounded-full bg-[var(--accent-pear)] text-[#000000] text-xs font-bold">
                        الأكثر شمولاً
                      </span>
                    } @else if (plan.isTrialPlan) {
                      <span class="px-2.5 py-0.5 rounded-full bg-[var(--surface-mist)] text-[var(--text-primary)] text-xs font-semibold">
                        مجانية
                      </span>
                    }
                  </div>

                  <div class="text-3xl font-black">
                    {{ plan.price === 0 ? 'مجاناً' : (plan.price | number:'1.0-2') }}
                    @if (plan.price > 0) {
                      <span class="text-sm font-semibold">{{ plan.currency }}</span>
                    }
                    <span class="text-xs font-normal text-[var(--text-muted)]"> / {{ plan.durationDays }} يوم</span>
                  </div>

                  <p class="text-xs text-[var(--text-secondary)] leading-relaxed">{{ plan.descriptionAr }}</p>

                  <div class="grid grid-cols-3 gap-1.5 text-[11px] text-center">
                    <div class="rounded-lg bg-[var(--surface-muted)] p-2">فروع<div class="font-bold text-xs">{{ plan.maxBranches }}</div></div>
                    <div class="rounded-lg bg-[var(--surface-muted)] p-2">مستخدمين<div class="font-bold text-xs">{{ plan.maxUsers }}</div></div>
                    <div class="rounded-lg bg-[var(--surface-muted)] p-2">أجهزة<div class="font-bold text-xs">{{ plan.maxDevices }}</div></div>
                  </div>

                  <ul class="space-y-1.5 text-xs text-[var(--text-secondary)]">
                    @for (feat of plan.features; track feat) {
                      <li>✓ {{ feat }}</li>
                    }
                  </ul>

                  @if (plan.termsAr) {
                    <div class="pt-2 border-t border-[var(--border-color)] text-[11px] text-[var(--text-muted)]">
                      {{ plan.termsAr }}
                    </div>
                  }
                </div>

                <div
                  class="w-full py-2.5 rounded-xl text-center text-xs font-bold"
                  [class.bg-[var(--accent)]]="selectedPlanId() === plan.id"
                  [class.text-[var(--accent-text)]]="selectedPlanId() === plan.id"
                  [class.bg-[var(--surface-muted)]]="selectedPlanId() !== plan.id"
                  [class.text-[var(--text-primary)]]="selectedPlanId() !== plan.id"
                >
                  {{ selectedPlanId() === plan.id ? '✓ تم اختيار هذه الباقة' : 'اختر هذه الباقة' }}
                </div>
              </button>
            } @empty {
              <div class="md:col-span-3 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-8 text-center text-sm text-[var(--text-muted)]">
                لا توجد باقات متاحة حالياً. يمكنك الدخول للكاشير مباشرةً.
              </div>
            }
          </section>
        }

        <!-- Checkout Action Panel -->
        @if (selectedPlan(); as plan) {
          <section class="max-w-3xl mx-auto rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-6 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-4">
              <div>
                <div class="font-bold text-base">ملخص الاختيار: {{ plan.nameAr }}</div>
                <div class="text-xs text-[var(--text-muted)]">
                  المدة: {{ plan.durationDays }} يوم • {{ plan.allowOfflineSync ? 'يشمل الأوفلاين + المزامنة' : 'تشغيل أونلاين' }}
                </div>
              </div>
              <div class="text-xl font-black">
                {{ plan.price === 0 ? '0 EGP (مجاناً)' : ((plan.price | number:'1.0-2') + ' ' + plan.currency) }}
              </div>
            </div>

            <!-- Free / Trial Plan Path -->
            @if (plan.isTrialPlan || plan.price === 0) {
              <div class="space-y-4 text-center">
                <p class="text-xs text-[var(--text-secondary)]">
                  التجربة المجانية مفعّلة تلقائياً على متجرك لمدة {{ plan.durationDays }} يوماً. اضغط بالأسفل للدخول إلى الكاشير والبدء فوراً!
                </p>
                <button
                  type="button"
                  (click)="enterCashier()"
                  class="px-8 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold text-sm hover:opacity-90"
                >
                  بدء التجربة المجانية وفتح {{ session.storeName() }}
                </button>
              </div>
            } @else {
              <!-- Paid Plan Path: Payment Methods -->
              <div class="space-y-4">
                <div class="font-semibold text-sm">اختر طريقة الدفع</div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  @for (method of paymentMethods(); track method.id) {
                    <button
                      type="button"
                      (click)="selectedMethodId.set(method.id)"
                      class="text-right rounded-xl border p-4 space-y-1 cursor-pointer"
                      [class.border-2]="selectedMethodId() === method.id"
                      [class.border-[var(--accent)]]="selectedMethodId() === method.id"
                      [class.bg-[var(--surface-muted)]]="selectedMethodId() === method.id"
                      [class.border-[var(--border-color)]]="selectedMethodId() !== method.id"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-bold text-xs">{{ method.nameAr }}</span>
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold" [class.bg-[var(--accent-pear)]]="method.flowType === 'Manual'" [class.text-[#000000]]="method.flowType === 'Manual'" [class.bg-[var(--accent)]]="method.flowType === 'Automatic'">
                          {{ method.flowType === 'Manual' ? 'يدوي' : 'تلقائي' }}
                        </span>
                      </div>
                      @if (method.instructionsAr) {
                        <p class="text-[11px] text-[var(--text-secondary)] leading-relaxed">{{ method.instructionsAr }}</p>
                      }
                    </button>
                  } @empty {
                    <div class="sm:col-span-2 rounded-xl bg-[var(--surface-muted)] p-4 text-xs text-[var(--text-muted)]">
                      لا توجد طرق دفع مفعّلة حالياً. يمكنك الدخول بالتجربة المجانية والتواصل مع الدعم لتفعيل الباقة.
                    </div>
                  }
                </div>

                @if (selectedMethod(); as method) {
                  @if (method.flowType === 'Manual') {
                    <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4 space-y-3 text-xs">
                      @if (method.accountInfo) {
                        <div class="rounded-lg bg-[var(--surface-card)] border border-[var(--border-color)] p-3 flex flex-wrap items-center justify-between gap-2">
                          <span class="text-[var(--text-secondary)]">حوّل المبلغ إلى:</span>
                          <span class="font-mono font-bold text-sm">{{ method.accountInfo }}</span>
                        </div>
                      }

                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label class="space-y-1">
                          <span class="text-[var(--text-secondary)]">رقم مرجع التحويل (اختياري)</span>
                          <input
                            type="text"
                            [(ngModel)]="referenceNumber"
                            placeholder="مثال: INSTA-12345"
                            class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)]"
                          />
                        </label>
                        <label class="space-y-1">
                          <span class="text-[var(--text-secondary)]">رفع صورة إثبات التحويل (PNG / JPG / PDF)</span>
                          <input
                            type="file"
                            accept=".png,.jpg,.jpeg,.webp,.pdf"
                            (change)="onFileSelected($event)"
                            class="w-full px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] text-xs"
                          />
                        </label>
                      </div>

                      <label class="space-y-1 block">
                        <span class="text-[var(--text-secondary)]">ملاحظات إضافية (اختياري)</span>
                        <input
                          type="text"
                          [(ngModel)]="customerNotes"
                          placeholder="اسم المحوّل أو أي تفاصيل إضافية"
                          class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)]"
                        />
                      </label>

                      <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <button
                          type="button"
                          (click)="enterCashier()"
                          class="px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] font-medium"
                        >
                          تخطي حالياً والدخول للكاشير
                        </button>
                        <button
                          type="button"
                          (click)="submitPayment()"
                          [disabled]="submitting()"
                          class="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold hover:opacity-90 disabled:opacity-60"
                        >
                          {{ submitting() ? 'جاري إرسال الطلب...' : 'إرسال إثبات الدفع وتأكيد الباقة' }}
                        </button>
                      </div>
                    </div>
                  } @else {
                    <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4 space-y-3 text-xs">
                      <div class="font-semibold">
                        بوابة الدفع التلقائي ({{ method.gatewayProvider || 'Online Gateway' }})
                      </div>
                      <p class="text-[var(--text-secondary)]">
                        الدفع الإلكتروني المباشر قيد ربط مفاتيح البوابة الإنتاجية. يمكنك اختيار التحويل اليدوي أو الدخول الآن بالتجربة المجانية.
                      </p>
                      <button
                        type="button"
                        (click)="enterCashier()"
                        class="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold"
                      >
                        الدخول الآن بالتجربة المجانية
                      </button>
                    </div>
                  }
                }
              </div>
            }
          </section>
        }

        <div class="text-center text-xs text-[var(--text-muted)]">
          <a routerLink="/" class="hover:underline">← العودة للصفحة الرئيسية</a>
        </div>
      </main>
    </div>
  `,
})
export class OnboardingPaymentComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly router = inject(Router);
  readonly session = inject(PlatformSessionService);

  readonly loadingPlans = signal(true);
  readonly submitting = signal(false);
  readonly plans = signal<SubscriptionPlan[]>([]);
  readonly paymentMethods = signal<PaymentMethodConfig[]>([]);
  readonly selectedPlanId = signal<string>('');
  readonly selectedMethodId = signal<string>('');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  referenceNumber = '';
  customerNotes = '';
  selectedFile: File | null = null;

  readonly selectedPlan = computed(() =>
    this.plans().find((p) => p.id === this.selectedPlanId()) ?? null,
  );

  readonly selectedMethod = computed(() =>
    this.paymentMethods().find((m) => m.id === this.selectedMethodId()) ?? null,
  );

  ngOnInit(): void {
    this.session.applyDocumentTitle(`اختيار الباقة والدفع — ${this.session.storeName()}`);

    this.adminApi.getPublicPlans().subscribe({
      next: (list) => {
        this.plans.set(list ?? []);
        this.loadingPlans.set(false);
        if (list?.length) {
          this.selectedPlanId.set(list[0].id);
        }
      },
      error: () => {
        this.loadingPlans.set(false);
        this.errorMessage.set('تعذّر تحميل الباقات المتاحة.');
      },
    });

    this.adminApi.getPublicPaymentMethods().subscribe({
      next: (list) => {
        this.paymentMethods.set(list ?? []);
        if (list?.length) {
          this.selectedMethodId.set(list[0].id);
        }
      },
      error: () => {},
    });
  }

  selectPlan(plan: SubscriptionPlan): void {
    this.selectedPlanId.set(plan.id);
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  submitPayment(): void {
    const plan = this.selectedPlan();
    const method = this.selectedMethod();
    if (!plan || !method) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.submitting.set(true);

    const fd = new FormData();
    fd.append('planId', plan.id);
    fd.append('paymentMethodId', method.id);
    if (this.referenceNumber.trim()) fd.append('referenceNumber', this.referenceNumber.trim());
    if (this.customerNotes.trim()) fd.append('customerNotes', this.customerNotes.trim());
    if (this.selectedFile) fd.append('proofFile', this.selectedFile);

    this.adminApi.submitManualPayment(fd).subscribe({
      next: () => {
        this.submitting.set(false);
        this.successMessage.set(`تم إرسال طلب تفعيل باقة «${plan.nameAr}» وإثبات التحويل بنجاح!`);
        this.referenceNumber = '';
        this.customerNotes = '';
        this.selectedFile = null;
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'تعذّر إرسال طلب الدفع. يرجى المحاولة مرة أخرى.');
      },
    });
  }

  enterCashier(): void {
    this.router.navigateByUrl('/dashboard');
  }
}
