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
    <div
      class="min-h-screen min-h-[100svh] bg-[var(--app-bg)] text-[var(--text-primary)] flex flex-col justify-center px-4 sm:px-6 py-8 sm:py-12"
      dir="rtl"
    >
      <div class="w-full max-w-3xl mx-auto space-y-5">
        <!-- Top Actions: Back to Home on Right + Dark Mode Toggle on Left -->
        <div class="flex items-center justify-between gap-3">
          <a
            routerLink="/"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-mist)] transition shadow-sm"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
            </svg>
            <span>العودة للصفحة الرئيسية</span>
          </a>

          <button
            type="button"
            (click)="session.toggleTheme()"
            class="w-10 h-10 rounded-full flex items-center justify-center border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-mist)] transition shadow-sm cursor-pointer"
            [attr.aria-label]="session.theme() === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'"
            [attr.title]="session.theme() === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'"
          >
            @if (session.theme() === 'dark') {
              <svg class="w-5 h-5 text-[#E1E5AC]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="4" />
                <path stroke-linecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
              </svg>
            } @else {
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
              </svg>
            }
          </button>
        </div>

        <!-- Main Card -->
        <div
          class="rounded-3xl border border-[var(--border-color)] bg-[var(--surface-card)] p-7 sm:p-10 md:p-12 space-y-7 shadow-sm"
        >
          <!-- Arabic Brand Heading -->
          <div class="text-center space-y-2.5">
            <a routerLink="/" class="inline-block text-4xl sm:text-5xl font-extrabold text-[var(--text-primary)] select-none">
              كاشير
            </a>
            <h1 class="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">إنشاء حساب جديد</h1>
            <p class="text-sm sm:text-base text-[var(--text-secondary)]">
              أنشئ حسابك بسهولة في خطوات بسيطة وابدأ بإدارة محلك مع كاشير
            </p>
          </div>

          <!-- Stepper (4 Stages: Data -> Business -> Cashier Details -> Plan & Payment) -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs sm:text-sm">
            @for (label of stepLabels; track label; let idx = $index) {
              <div
                class="rounded-2xl border px-3 py-3 text-center font-bold transition flex items-center justify-center gap-1.5"
                [ngClass]="
                  step() === idx + 1
                    ? 'bg-[#6AA6DA] border-[#6AA6DA] text-[#000000] shadow-sm'
                    : step() > idx + 1
                      ? 'bg-[#E1E5AC] border-[#C8CE83] text-[#000000]'
                      : 'bg-[var(--surface-muted)] border-[var(--border-color)] text-[var(--text-muted)]'
                "
              >
                @if (step() > idx + 1) {
                  <span>✓</span>
                } @else {
                  <span>{{ idx + 1 }}.</span>
                }
                <span>{{ label }}</span>
              </div>
            }
          </div>

          @if (errorMessage()) {
            <div
              class="rounded-2xl border border-[var(--status-danger)] bg-[var(--status-danger)]/10 px-4 py-3 text-sm font-medium text-[var(--status-danger)]"
            >
              {{ errorMessage() }}
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onNextOrSubmit()" class="space-y-6">
            <!-- Step 1: User Data -->
            @if (step() === 1) {
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div class="space-y-2">
                  <label class="block text-sm font-semibold text-[var(--text-primary)]">الاسم الكامل *</label>
                  <input
                    type="text"
                    formControlName="fullName"
                    placeholder="مثال: أحمد محمد"
                    class="w-full px-4 py-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-base text-[var(--text-primary)] focus:outline-none focus:border-[#6AA6DA] transition"
                  />
                </div>
                <div class="space-y-2">
                  <label class="block text-sm font-semibold text-[var(--text-primary)]">رقم الهاتف *</label>
                  <input
                    type="tel"
                    formControlName="phoneNumber"
                    placeholder="01012345678"
                    dir="ltr"
                    class="w-full px-4 py-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-base text-right text-[var(--text-primary)] focus:outline-none focus:border-[#6AA6DA] transition"
                  />
                </div>
                <div class="space-y-2">
                  <label class="block text-sm font-semibold text-[var(--text-primary)]">كلمة المرور *</label>
                  <div class="relative">
                    <input
                      [type]="showPassword() ? 'text' : 'password'"
                      formControlName="password"
                      placeholder="6 أحرف على الأقل"
                      class="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-base text-[var(--text-primary)] focus:outline-none focus:border-[#6AA6DA] transition"
                    />
                    <button
                      type="button"
                      (click)="showPassword.set(!showPassword())"
                      class="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      [attr.aria-label]="showPassword() ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'"
                    >
                      @if (showPassword()) {
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18M10.58 10.58A2 2 0 0013.42 13.42M9.88 5.09A10.94 10.94 0 0112 5c4.5 0 8.27 2.94 9.54 7a10.97 10.97 0 01-2.16 3.56M6.61 6.61A10.97 10.97 0 002.46 12c1.27 4.06 5.04 7 9.54 7 1.38 0 2.71-.27 3.92-.76" />
                        </svg>
                      } @else {
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M2.46 12C3.73 7.94 7.5 5 12 5s8.27 2.94 9.54 7c-1.27 4.06-5.04 7-9.54 7s-8.27-2.94-9.54-7z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      }
                    </button>
                  </div>
                </div>
                <div class="space-y-2">
                  <label class="block text-sm font-semibold text-[var(--text-primary)]">البريد الإلكتروني (اختياري)</label>
                  <input
                    type="email"
                    formControlName="email"
                    placeholder="owner@store.com"
                    dir="ltr"
                    class="w-full px-4 py-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-base text-right text-[var(--text-primary)] focus:outline-none focus:border-[#6AA6DA] transition"
                  />
                </div>
              </div>
            }

            <!-- Step 2: Business Type Selection -->
            @if (step() === 2) {
              <div class="space-y-4">
                <p class="text-sm font-medium text-[var(--text-secondary)]">اختر المجال الذي تريد تشغيله الآن:</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  @for (service of services(); track service.key) {
                    <button
                      type="button"
                      [disabled]="!service.isAvailable"
                      (click)="selectService(service.key)"
                      class="text-right rounded-2xl border p-5 space-y-2 transition"
                      [ngClass]="
                        form.controls.businessType.value === service.key && service.isAvailable
                          ? 'border-2 border-[#6AA6DA] bg-[var(--surface-muted)] shadow-sm cursor-pointer'
                          : service.isAvailable
                            ? 'border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] cursor-pointer'
                            : 'border-[var(--border-color)] bg-[var(--surface-muted)]/60 opacity-65 cursor-not-allowed'
                      "
                    >
                      <div class="flex items-start justify-between gap-2">
                        <span class="font-bold text-base text-[var(--text-primary)]">{{ service.nameAr }}</span>
                        <span
                          class="shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold"
                          [ngClass]="
                            service.isAvailable
                              ? 'bg-[#E1E5AC] text-[#000000]'
                              : 'bg-[var(--surface-mist)] text-[var(--text-muted)]'
                          "
                        >
                          {{ service.isAvailable ? 'متاح الآن' : 'قريباً' }}
                        </span>
                      </div>
                      <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">{{ service.descriptionAr }}</p>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- Step 3: Cashier / Store Details -->
            @if (step() === 3) {
              <div class="space-y-5">
                <div
                  class="rounded-2xl border border-[#6AA6DA] px-4 py-3.5 text-sm leading-relaxed"
                  [ngClass]="session.theme() === 'dark' ? 'bg-[#E1E5AC]/15 text-[#FBFBF8]' : 'bg-[#E1E5AC]/40 text-[#000000]'"
                >
                  <strong>ملاحظة:</strong> اسم الكاشير اللي هتكتبه هنا هيتطبق تلقائياً في السيستم كله (عنوان المتصفح، الهيدر، الفواتير، الطباعة، والإعدادات).
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div class="space-y-2 sm:col-span-2">
                    <label class="block text-sm font-semibold text-[var(--text-primary)]">اسم الكاشير / المحل *</label>
                    <input
                      type="text"
                      formControlName="storeName"
                      placeholder="مثال: سوبر ماركت النور"
                      class="w-full px-4 py-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-base font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[#6AA6DA] transition"
                    />
                  </div>
                  <div class="space-y-2">
                    <label class="block text-sm font-semibold text-[var(--text-primary)]">هاتف المحل (اختياري)</label>
                    <input
                      type="tel"
                      formControlName="storePhone"
                      placeholder="01099998888"
                      dir="ltr"
                      class="w-full px-4 py-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-base text-right text-[var(--text-primary)] focus:outline-none focus:border-[#6AA6DA] transition"
                    />
                  </div>
                  <div class="space-y-2">
                    <label class="block text-sm font-semibold text-[var(--text-primary)]">العملة</label>
                    <select
                      formControlName="currency"
                      class="w-full px-4 py-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-base text-[var(--text-primary)] focus:outline-none focus:border-[#6AA6DA] transition"
                    >
                      <option value="EGP">جنيه مصري (EGP)</option>
                      <option value="SAR">ريال سعودي (SAR)</option>
                      <option value="AED">درهم إماراتي (AED)</option>
                      <option value="USD">دولار (USD)</option>
                    </select>
                  </div>
                  <div class="space-y-2 sm:col-span-2">
                    <label class="block text-sm font-semibold text-[var(--text-primary)]">العنوان (اختياري)</label>
                    <input
                      type="text"
                      formControlName="address"
                      placeholder="المدينة / الشارع"
                      class="w-full px-4 py-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-base text-[var(--text-primary)] focus:outline-none focus:border-[#6AA6DA] transition"
                    />
                  </div>
                  <div class="space-y-2 sm:col-span-2">
                    <label class="block text-sm font-semibold text-[var(--text-primary)]">رسالة أسفل الفاتورة (اختياري)</label>
                    <input
                      type="text"
                      formControlName="receiptFooter"
                      placeholder="شكراً لزيارتكم"
                      class="w-full px-4 py-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-base text-[var(--text-primary)] focus:outline-none focus:border-[#6AA6DA] transition"
                    />
                  </div>
                </div>
              </div>
            }

            <!-- Actions -->
            <div class="pt-5 border-t border-[var(--border-color)] flex items-center justify-between gap-3">
              <button
                type="button"
                (click)="prevStep()"
                [class.invisible]="step() === 1"
                class="px-6 py-3 rounded-full border border-[var(--border-strong)] bg-[var(--surface-muted)] text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
              >
                السابق
              </button>

              <button
                type="submit"
                [disabled]="loading()"
                class="px-8 py-3.5 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-sm sm:text-base font-bold shadow-sm disabled:opacity-60 transition cursor-pointer"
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

          <div class="pt-4 border-t border-[var(--border-color)] flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
            <span>لديك حساب بالفعل؟</span>
            <a
              routerLink="/login"
              class="font-bold hover:underline"
              [ngClass]="session.theme() === 'dark' ? 'text-[#6AA6DA]' : 'text-[#2B6CA3]'"
            >
              تسجيل الدخول
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class RegisterWizardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PlatformApiService);
  readonly session = inject(PlatformSessionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly stepLabels = ['البيانات', 'المجال', 'اسم الكاشير', 'الباقة والدفع'];
  readonly step = signal<1 | 2 | 3>(1);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly services = signal<ServiceDefinition[]>(DEFAULT_SERVICES);
  readonly showPassword = signal(false);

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
    this.session.applyDocumentTitle('كاشير');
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
