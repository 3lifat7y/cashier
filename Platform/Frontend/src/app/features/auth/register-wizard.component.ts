import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ServiceDefinition } from '../../core/models/platform.models';
import { PlatformApiService } from '../../core/services/platform-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';

const DEFAULT_SERVICES: ServiceDefinition[] = [
  {
    key: 'GeneralCashier',
    nameAr: 'السوبر ماركت والكاشير العام',
    nameEn: 'Supermarket & General Cashier',
    descriptionAr: 'نقطة بيع سريعة، باركود، مخزون، مشتريات، عملاء، آجل، مرتجعات وطباعة فواتير.',
    icon: 'store',
    routePrefix: '/cashier',
    isAvailable: true,
    defaultModules: [],
  },
  {
    key: 'Perfumes',
    nameAr: 'العطور ومستحضرات التجميل',
    nameEn: 'Perfumes & Cosmetics',
    descriptionAr: 'إدارة تركيبات العطور وأحجام الملي والبراندات.',
    icon: 'sparkles',
    routePrefix: '/perfumes',
    isAvailable: false,
    defaultModules: [],
  },
  {
    key: 'Apparel',
    nameAr: 'محلات الملابس والأحذية',
    nameEn: 'Apparel & Footwear',
    descriptionAr: 'متغيرات المقاس واللون والموديل.',
    icon: 'shirt',
    routePrefix: '/apparel',
    isAvailable: false,
    defaultModules: [],
  },
  {
    key: 'Restaurant',
    nameAr: 'المطاعم والكافيهات',
    nameEn: 'Restaurants & Cafes',
    descriptionAr: 'طاولات وصالة وتيك أواي ودليفري وشاشة مطبخ.',
    icon: 'utensils',
    routePrefix: '/restaurant',
    isAvailable: false,
    defaultModules: [],
  },
  {
    key: 'Pharmacy',
    nameAr: 'الصيدليات',
    nameEn: 'Pharmacies',
    descriptionAr: 'تشغيلات وتواريخ صلاحية ومادة فعالة.',
    icon: 'pill',
    routePrefix: '/pharmacy',
    isAvailable: false,
    defaultModules: [],
  },
];

@Component({
  selector: 'app-register-wizard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)] flex items-center justify-center p-4">
      <div class="w-full max-w-2xl space-y-5">
        <div class="text-center space-y-2">
          <a routerLink="/" class="inline-flex items-center gap-2.5">
            <span class="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center font-bold text-xl">
              C
            </span>
            <span class="font-bold text-2xl tracking-tight">cashier</span>
          </a>
          <p class="text-xs text-[var(--text-secondary)]">أنشئ حسابك في 3 خطوات وابدأ باستخدام الكاشير فوراً</p>
        </div>

        <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-6 sm:p-8 space-y-6">
          <!-- Stepper (4 Stages: Data -> Business -> Cashier Details -> Plan & Payment) -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            @for (label of stepLabels; track label; let idx = $index) {
              <div
                class="rounded-xl border px-2.5 py-2.5 text-center font-semibold transition"
                [class.border-[var(--accent)]]="step() === idx + 1"
                [class.bg-[var(--accent)]]="step() === idx + 1"
                [class.text-[var(--accent-text)]]="step() === idx + 1"
                [class.border-[var(--status-success)]]="step() > idx + 1"
                [class.text-[var(--status-success)]]="step() > idx + 1"
                [class.bg-[var(--surface-muted)]]="step() !== idx + 1"
                [class.border-[var(--border-color)]]="step() < idx + 1"
                [class.text-[var(--text-muted)]]="step() < idx + 1"
              >
                {{ idx + 1 }}. {{ label }}
              </div>
            }
          </div>

          @if (errorMessage()) {
            <div class="rounded-xl border border-[var(--status-danger)] bg-[var(--status-danger)]/10 px-3.5 py-2.5 text-xs text-[var(--status-danger)]">
              {{ errorMessage() }}
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onNextOrSubmit()" class="space-y-5">
            <!-- Step 1: User Data -->
            @if (step() === 1) {
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="space-y-1.5">
                  <label class="block text-xs font-medium text-[var(--text-secondary)]">الاسم الكامل *</label>
                  <input
                    type="text"
                    formControlName="fullName"
                    placeholder="مثال: أحمد محمد"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div class="space-y-1.5">
                  <label class="block text-xs font-medium text-[var(--text-secondary)]">رقم الهاتف *</label>
                  <input
                    type="tel"
                    formControlName="phoneNumber"
                    placeholder="01012345678"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div class="space-y-1.5">
                  <label class="block text-xs font-medium text-[var(--text-secondary)]">كلمة المرور *</label>
                  <input
                    type="password"
                    formControlName="password"
                    placeholder="6 أحرف على الأقل"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div class="space-y-1.5">
                  <label class="block text-xs font-medium text-[var(--text-secondary)]">البريد الإلكتروني (اختياري)</label>
                  <input
                    type="email"
                    formControlName="email"
                    placeholder="owner@store.com"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>
            }

            <!-- Step 2: Business Type Selection -->
            @if (step() === 2) {
              <div class="space-y-3">
                <p class="text-xs text-[var(--text-secondary)]">اختر المجال الذي تريد تشغيله الآن:</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  @for (service of services(); track service.key) {
                    <button
                      type="button"
                      [disabled]="!service.isAvailable"
                      (click)="selectService(service.key)"
                      class="text-right rounded-xl border p-4 space-y-1.5 transition"
                      [class.border-[var(--accent)]]="form.controls.businessType.value === service.key && service.isAvailable"
                      [class.bg-[var(--surface-muted)]]="form.controls.businessType.value === service.key || !service.isAvailable"
                      [class.border-[var(--border-color)]]="form.controls.businessType.value !== service.key || !service.isAvailable"
                      [class.opacity-60]="!service.isAvailable"
                      [class.cursor-not-allowed]="!service.isAvailable"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-bold text-sm">{{ service.nameAr }}</span>
                        <span
                          class="text-xs font-medium"
                          [class.text-[var(--status-success)]]="service.isAvailable"
                          [class.text-[var(--text-muted)]]="!service.isAvailable"
                        >
                          {{ service.isAvailable ? 'متاح' : 'قريباً' }}
                        </span>
                      </div>
                      <p class="text-xs text-[var(--text-secondary)] leading-relaxed">{{ service.descriptionAr }}</p>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- Step 3: Cashier / Store Details -->
            @if (step() === 3) {
              <div class="space-y-4">
                <div class="rounded-xl border border-[var(--accent)] bg-[var(--surface-muted)] p-3.5 text-xs leading-relaxed">
                  <strong>ملاحظة:</strong> اسم الكاشير اللي هتكتبه هنا هيتطبق تلقائياً في السيستم كله (عنوان المتصفح، الهيدر، الفواتير، الطباعة، والإعدادات).
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div class="space-y-1.5 sm:col-span-2">
                    <label class="block text-xs font-medium text-[var(--text-secondary)]">اسم الكاشير / المحل *</label>
                    <input
                      type="text"
                      formControlName="storeName"
                      placeholder="مثال: سوبر ماركت النور"
                      class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm font-semibold focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <label class="block text-xs font-medium text-[var(--text-secondary)]">هاتف المحل (اختياري)</label>
                    <input
                      type="tel"
                      formControlName="storePhone"
                      placeholder="01099998888"
                      class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <label class="block text-xs font-medium text-[var(--text-secondary)]">العملة</label>
                    <select
                      formControlName="currency"
                      class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                    >
                      <option value="EGP">جنيه مصري (EGP)</option>
                      <option value="SAR">ريال سعودي (SAR)</option>
                      <option value="AED">درهم إماراتي (AED)</option>
                      <option value="USD">دولار (USD)</option>
                    </select>
                  </div>
                  <div class="space-y-1.5 sm:col-span-2">
                    <label class="block text-xs font-medium text-[var(--text-secondary)]">العنوان (اختياري)</label>
                    <input
                      type="text"
                      formControlName="address"
                      placeholder="المدينة / الشارع"
                      class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div class="space-y-1.5 sm:col-span-2">
                    <label class="block text-xs font-medium text-[var(--text-secondary)]">رسالة أسفل الفاتورة (اختياري)</label>
                    <input
                      type="text"
                      formControlName="receiptFooter"
                      placeholder="شكراً لزيارتكم"
                      class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
              </div>
            }

            <!-- Actions -->
            <div class="pt-4 border-t border-[var(--border-color)] flex items-center justify-between gap-3">
              <button
                type="button"
                (click)="prevStep()"
                [class.invisible]="step() === 1"
                class="px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs font-medium hover:bg-[var(--surface-hover)] transition"
              >
                السابق
              </button>

              <button
                type="submit"
                [disabled]="loading()"
                class="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold hover:opacity-90 disabled:opacity-60 transition"
              >
                {{
                  step() < 3
                    ? 'التالي'
                    : loading()
                      ? 'جاري إنشاء الحساب...'
                      : 'التالي: اختيار الباقة والدفع'
                }}
              </button>
            </div>
          </form>

          <div class="text-center text-xs text-[var(--text-secondary)]">
            لديك حساب بالفعل؟
            <a routerLink="/login" class="font-bold text-[var(--accent)] hover:underline mr-1">تسجيل الدخول</a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class RegisterWizardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PlatformApiService);
  private readonly session = inject(PlatformSessionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly stepLabels = ['البيانات', 'المجال', 'اسم الكاشير', 'الباقة والدفع'];
  readonly step = signal<1 | 2 | 3>(1);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly services = signal<ServiceDefinition[]>(DEFAULT_SERVICES);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    phoneNumber: ['', [Validators.required, Validators.minLength(7)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    email: [''],
    businessType: ['GeneralCashier', [Validators.required]],
    storeName: ['', [Validators.required, Validators.minLength(2)]],
    storePhone: [''],
    address: [''],
    currency: ['EGP'],
    receiptFooter: ['شكراً لزيارتكم'],
  });

  ngOnInit(): void {
    this.session.applyDocumentTitle(null);
    const serviceParam = this.route.snapshot.queryParamMap.get('service');
    if (serviceParam) {
      this.form.controls.businessType.setValue(serviceParam);
    }

    this.api.getServices().subscribe({
      next: (list) => {
        if (list?.length) {
          this.services.set(list);
        }
      },
      error: () => {
        // Keep defaults
      },
    });
  }

  selectService(key: string): void {
    this.form.controls.businessType.setValue(key);
    this.errorMessage.set(null);
  }

  prevStep(): void {
    const cur = this.step();
    if (cur > 1) {
      this.errorMessage.set(null);
      this.step.set((cur - 1) as 1 | 2 | 3);
    }
  }

  onNextOrSubmit(): void {
    this.errorMessage.set(null);

    if (this.step() === 1) {
      const { fullName, phoneNumber, password } = this.form.controls;
      if (fullName.invalid || phoneNumber.invalid || password.invalid) {
        this.errorMessage.set('من فضلك أدخل الاسم الكامل ورقم هاتف صحيح وكلمة مرور لا تقل عن 6 أحرف.');
        return;
      }
      this.step.set(2);
      return;
    }

    if (this.step() === 2) {
      const selected = this.services().find((s) => s.key === this.form.controls.businessType.value);
      if (!selected || !selected.isAvailable) {
        this.errorMessage.set('من فضلك اختر مجالاً متاحاً حالياً (السوبر ماركت والكاشير العام).');
        return;
      }
      this.step.set(3);
      return;
    }

    if (this.form.controls.storeName.invalid) {
      this.errorMessage.set('من فضلك أدخل اسم الكاشير / المحل.');
      return;
    }

    const raw = this.form.getRawValue();
    this.loading.set(true);
    this.api
      .register({
        fullName: raw.fullName,
        phoneNumber: raw.phoneNumber,
        password: raw.password,
        email: raw.email || null,
        businessType: raw.businessType,
        storeName: raw.storeName,
        storePhone: raw.storePhone || null,
        address: raw.address || null,
        currency: raw.currency,
        timeZoneId: 'Africa/Cairo',
        receiptFooter: raw.receiptFooter || null,
      })
      .subscribe({
        next: (res) => {
          this.session.saveSession(res);
          this.loading.set(false);
          this.router.navigateByUrl(res.redirectRoute || '/plans');
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'تعذّر إنشاء الحساب. تأكد من تشغيل Platform.Api.');
        },
      });
  }
}
