import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ServiceDefinition } from '../../core/models/platform.models';
import { PlatformApiService } from '../../core/services/platform-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';
import { AdminApiService, FooterLink, GeneralSettings, SubscriptionPlan } from '../../core/services/admin-api.service';

const FALLBACK_SERVICES: ServiceDefinition[] = [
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
    descriptionAr: 'إدارة الأصناف والأحجام والعلامات التجارية بسهولة ووضوح.',
    icon: 'sparkles',
    routePrefix: '/perfumes',
    isAvailable: false,
    defaultModules: [],
  },
  {
    key: 'Apparel',
    nameAr: 'محلات الملابس والأحذية',
    nameEn: 'Apparel & Footwear',
    descriptionAr: 'إدارة المقاسات والألوان والموديلات واستبدال القطع بكل سرعة.',
    icon: 'shirt',
    routePrefix: '/apparel',
    isAvailable: false,
    defaultModules: [],
  },
  {
    key: 'Restaurant',
    nameAr: 'المطاعم والكافيهات',
    nameEn: 'Restaurants & Cafes',
    descriptionAr: 'إدارة الصالة والطلبات الخارجية والتوصيل ومتابعة التحضير.',
    icon: 'utensils',
    routePrefix: '/restaurant',
    isAvailable: false,
    defaultModules: [],
  },
  {
    key: 'Pharmacy',
    nameAr: 'الصيدليات',
    nameEn: 'Pharmacies',
    descriptionAr: 'متابعة الكميات وتواريخ الصلاحية والبدائل بكل دقة.',
    icon: 'pill',
    routePrefix: '/pharmacy',
    isAvailable: false,
    defaultModules: [],
  },
];

const FALLBACK_FOOTER_LINKS: FooterLink[] = [
  { label: 'من نحن', url: '#about' },
  { label: 'اختر مجالك', url: '#services' },
  { label: 'الباقات والأسعار', url: '#plans' },
  { label: 'تسجيل الدخول', url: '/login' },
  { label: 'إنشاء حساب', url: '/register' },
];

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink, DecimalPipe],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)] scroll-smooth" dir="rtl">
      <!-- ================= TRANSPARENT FLOATING NAVBAR ================= -->
      <header
        class="fixed top-0 inset-x-0 z-40 transition-colors duration-200"
        [ngClass]="
          isScrolled()
            ? 'bg-[var(--surface-card)]/95 backdrop-blur border-b border-[var(--border-color)] shadow-sm'
            : 'bg-transparent border-b border-transparent'
        "
      >
        <div class="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
          <!-- Brand Wordmark Only (Larger Arabic "كاشير", No Logo Box) -->
          <a
            routerLink="/"
            class="text-4xl sm:text-5xl font-extrabold leading-none select-none"
            [ngClass]="isScrolled() ? 'text-[var(--text-primary)]' : 'text-[#FBFBF8] drop-shadow-sm'"
          >
            {{ siteSettings().platformName || 'كاشير' }}
          </a>

          <!-- Actions: Sun/Moon Icon + Sleek Login & Register Buttons -->
          <div class="flex items-center gap-2.5 sm:gap-3">
            <!-- Theme Toggle (Sun / Moon Icon Only) -->
            <button
              type="button"
              (click)="session.toggleTheme()"
              class="w-10 h-10 rounded-full flex items-center justify-center border transition hover:scale-105 cursor-pointer"
              [ngClass]="
                isScrolled()
                  ? 'border-[var(--border-color)] bg-[var(--surface-muted)] text-[var(--text-primary)]'
                  : 'border-white/35 bg-black/30 text-[#FBFBF8] hover:bg-black/50 backdrop-blur-sm'
              "
              [attr.aria-label]="session.theme() === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'"
              [attr.title]="session.theme() === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'"
            >
              @if (session.theme() === 'dark') {
                <!-- Sun icon -->
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="4" />
                  <path stroke-linecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
                </svg>
              } @else {
                <!-- Moon icon -->
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                </svg>
              }
            </button>

            @if (session.isAuthenticated()) {
              @if (session.user()?.role === 'SuperAdmin') {
                <a
                  routerLink="/admin"
                  class="px-4 py-2 rounded-full bg-[var(--accent-pear)] text-[#000000] text-xs sm:text-sm font-bold shadow-sm hover:opacity-90"
                >
                  لوحة الأدمن
                </a>
              }
              <a
                [routerLink]="session.hasActiveSubscription() ? '/dashboard' : '/plans'"
                class="px-5 py-2.5 rounded-full bg-[var(--accent)] text-[#000000] text-xs sm:text-sm font-bold shadow-sm hover:bg-[var(--accent-hover)]"
              >
                {{ session.hasActiveSubscription() ? ('دخول ' + session.storeName()) : 'إتمام الاشتراك' }}
              </a>
            } @else {
              <a
                routerLink="/login"
                class="px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold border transition"
                [ngClass]="
                  isScrolled()
                    ? 'border-[var(--border-strong)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
                    : 'border-white/50 bg-black/30 text-[#FBFBF8] hover:bg-black/50 backdrop-blur-sm'
                "
              >
                تسجيل الدخول
              </a>
              <a
                routerLink="/register"
                class="px-4 sm:px-6 py-2 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-xs sm:text-sm font-bold shadow-sm transition"
              >
                إنشاء حساب
              </a>
            }
          </div>
        </div>
      </header>

      <!-- ================= 1. HERO SECTION (Full Screen Height + Black Overlay + Centered Content) ================= -->
      <section class="relative min-h-screen min-h-[100svh] flex items-center justify-center overflow-hidden">
        <!-- Background Image -->
        <img
          src="/images/hero-warehouse.jpg"
          alt="إدارة المخزون والمبيعات مع منصة كاشير"
          class="absolute inset-0 w-full h-full object-cover object-center"
        />

        <!-- Soft black overlay in both dark mode and light mode -->
        <div
          class="absolute inset-0 bg-gradient-to-b from-black/55 via-black/42 to-black/55"
        ></div>

        <!-- Centered Hero Content -->
        <div class="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 pt-24 pb-16 w-full text-center flex flex-col items-center">
          <div class="space-y-6 flex flex-col items-center">
            <span class="inline-block px-4 py-1.5 rounded-full bg-[#E1E5AC] text-[#000000] text-xs sm:text-sm font-bold shadow-sm">
              شريكك اليومي في إدارة محلك بسهولة
            </span>

            <h1 class="text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.22] tracking-tight text-[#FBFBF8] drop-shadow-sm">
              {{ siteSettings().heroHeadlineAr }}
            </h1>

            <p class="text-base sm:text-lg leading-relaxed max-w-2xl mx-auto font-medium text-[#FBFBF8]/92">
              {{ siteSettings().heroSubtitleAr }}
            </p>

            <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                routerLink="/register"
                class="px-8 py-3.5 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-sm sm:text-base font-bold shadow-md transition"
              >
                ابدأ الآن مجاناً
              </a>
              <a
                href="#services"
                class="px-7 py-3.5 rounded-full text-sm sm:text-base font-bold border border-white/50 bg-black/35 text-[#FBFBF8] hover:bg-black/55 backdrop-blur-sm transition"
              >
                تعرّف على المجالات
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- ================= TRANSLUCENT SECTIONS WITH CASHIER / MONEY / BUSINESS BACKGROUND ICONS ================= -->
      <div class="cashier-pattern-backdrop bg-[var(--app-bg)]">
        <!-- ================= 2. ABOUT US & WHAT WE DO (#about) ================= -->
        <section id="about" class="relative z-10 py-20 sm:py-24 bg-[var(--surface-mist)]/30 border-b border-[var(--border-color)]/70">
          <div class="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div class="lg:col-span-5 space-y-5">
              <span class="inline-block px-3.5 py-1 rounded-full bg-[#E1E5AC] text-[#000000] text-xs font-bold">
                إحنا مين وبنعمل إيه
              </span>
              <h2 class="text-3xl sm:text-4xl font-bold leading-snug text-[var(--text-primary)]">
                {{ siteSettings().aboutTitleAr || 'من نحن؟ ولماذا يختارنا أصحاب المحلات؟' }}
              </h2>
              <p class="text-sm sm:text-base text-[var(--text-secondary)] leading-loose">
                {{ siteSettings().aboutBodyAr }}
              </p>
              <div class="pt-2">
                <a
                  routerLink="/register"
                  class="inline-block px-7 py-3 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-sm font-bold shadow-sm transition"
                >
                  جرّب كاشير بنفسك
                </a>
              </div>
            </div>

            <div class="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="rounded-3xl bg-[var(--surface-card)]/90 backdrop-blur-[2px] border border-[var(--border-color)] p-6 space-y-2 shadow-sm">
                <div class="w-11 h-11 rounded-2xl bg-[#6AA6DA] text-[#000000] flex items-center justify-center font-extrabold text-lg">1</div>
                <h3 class="font-bold text-base">بيع وفواتير سريعة</h3>
                <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
                  طلّع فاتورة عميلك في ثوانٍ بالباركود أو البحث المباشر واطبعها بشكل مرتب وواضح.
                </p>
              </div>
              <div class="rounded-3xl bg-[var(--surface-card)]/90 backdrop-blur-[2px] border border-[var(--border-color)] p-6 space-y-2 shadow-sm">
                <div class="w-11 h-11 rounded-2xl bg-[#E1E5AC] text-[#000000] flex items-center justify-center font-extrabold text-lg">2</div>
                <h3 class="font-bold text-base">متابعة المخزون لحظة بلحظة</h3>
                <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
                  اعرف الكميات المتوفرة والأصناف اللي قربت تخلص أول بأول علشان شغلك ما يوقفش.
                </p>
              </div>
              <div class="rounded-3xl bg-[var(--surface-card)]/90 backdrop-blur-[2px] border border-[var(--border-color)] p-6 space-y-2 shadow-sm">
                <div class="w-11 h-11 rounded-2xl bg-[#E1E5AC] text-[#000000] flex items-center justify-center font-extrabold text-lg">3</div>
                <h3 class="font-bold text-base">حسابات العملاء والموردين</h3>
                <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
                  سجّل المبيعات الآجلة والدفعات والمشتريات والمرتجعات بدقة من غير دفاتر ورقية.
                </p>
              </div>
              <div class="rounded-3xl bg-[var(--surface-card)]/90 backdrop-blur-[2px] border border-[var(--border-color)] p-6 space-y-2 shadow-sm">
                <div class="w-11 h-11 rounded-2xl bg-[#6AA6DA] text-[#000000] flex items-center justify-center font-extrabold text-lg">4</div>
                <h3 class="font-bold text-base">تقارير يومية واضحة</h3>
                <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
                  تابع مبيعات يومك والمدفوع والمستحق في شاشة واحدة بسيطة تساعدك تاخد قرارات صح.
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- ================= 3. CHOOSE YOUR BUSINESS (#services) ================= -->
        <section id="services" class="relative z-10 py-20 sm:py-24 bg-transparent">
          <div class="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
            <div class="text-center max-w-2xl mx-auto space-y-3">
              <span class="inline-block px-3.5 py-1 rounded-full bg-[var(--surface-mist)]/85 text-[var(--text-primary)] text-xs font-bold">
                مجالات العمل
              </span>
              <h2 class="text-3xl sm:text-4xl font-bold">اختر مجالك وابدأ فوراً</h2>
              <p class="text-sm sm:text-base text-[var(--text-secondary)]">
                نظام كاشير جاهز لخدمة محلك اليوم، ومجالات جديدة تُضاف تباعاً لتناسب كل نوع تجارة.
              </p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              @for (service of services(); track service.key) {
                <div
                  class="rounded-3xl border p-6 flex flex-col justify-between gap-5 backdrop-blur-[2px]"
                  [ngClass]="
                    service.isAvailable
                      ? 'bg-[var(--surface-card)]/92 border-2 border-[#6AA6DA] shadow-sm'
                      : 'bg-[var(--surface-card)]/86 border-[var(--border-color)]'
                  "
                >
                  <div class="space-y-3">
                    <div class="flex items-start justify-between gap-3">
                      <h3 class="font-bold text-lg text-[var(--text-primary)]">{{ service.nameAr }}</h3>
                      <span
                        class="shrink-0 px-3 py-1 rounded-full text-xs font-bold"
                        [ngClass]="
                          service.isAvailable
                            ? 'bg-[#E1E5AC] text-[#000000]'
                            : 'bg-[var(--surface-mist)] text-[var(--text-muted)]'
                        "
                      >
                        {{ service.isAvailable ? 'متاح الآن' : 'قريباً' }}
                      </span>
                    </div>
                    <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {{ service.descriptionAr }}
                    </p>
                  </div>

                  @if (service.isAvailable) {
                    <button
                      type="button"
                      (click)="startWithService(service.key)"
                      class="w-full py-3 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-sm font-bold cursor-pointer"
                    >
                      اختر وابدأ الآن
                    </button>
                  } @else {
                    <button
                      type="button"
                      disabled
                      class="w-full py-3 rounded-full border border-[var(--border-color)] bg-[var(--surface-muted)] text-[var(--text-muted)] text-sm font-medium cursor-not-allowed"
                    >
                      سيتوفر قريباً
                    </button>
                  }
                </div>
              }
            </div>
          </div>
        </section>

        <!-- ================= 4. PLANS & PRICING (#plans) ================= -->
        @if (plans().length > 0) {
          <section id="plans" class="relative z-10 py-20 sm:py-24 bg-[var(--surface-mist)]/25 border-t border-[var(--border-color)]/70">
            <div class="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
              <div class="text-center max-w-2xl mx-auto space-y-3">
                <span class="inline-block px-3.5 py-1 rounded-full bg-[var(--surface-mist)]/85 text-[var(--text-primary)] text-xs font-bold">
                  الباقات والاشتراكات
                </span>
                <h2 class="text-3xl sm:text-4xl font-bold">باقات مرنة تناسب حجم محلك</h2>
                <p class="text-sm sm:text-base text-[var(--text-secondary)]">
                  ابدأ بالتجربة المجانية، واختار الباقة الأنسب لما شغلك يكبر.
                </p>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                @for (plan of plans(); track plan.id) {
                  <div
                    class="rounded-3xl border p-7 flex flex-col justify-between gap-6 bg-[var(--surface-card)]/92 backdrop-blur-[2px]"
                    [ngClass]="plan.allowOfflineSync ? 'border-2 border-[#6AA6DA] shadow-md' : 'border-[var(--border-color)]'"
                  >
                    <div class="space-y-4">
                      <div class="flex items-center justify-between gap-2">
                        <h3 class="font-bold text-xl">{{ plan.nameAr }}</h3>
                        @if (plan.isTrialPlan) {
                          <span class="px-3 py-1 rounded-full bg-[#E1E5AC] text-[#000000] text-xs font-bold">
                            مجانية
                          </span>
                        } @else if (plan.allowOfflineSync) {
                          <span class="px-3 py-1 rounded-full bg-[#6AA6DA] text-[#000000] text-xs font-bold">
                            الأكثر طلباً
                          </span>
                        }
                      </div>

                      <div>
                        <span class="text-4xl font-extrabold">
                          {{ plan.price === 0 ? 'مجاناً' : (plan.price | number:'1.0-2') }}
                        </span>
                        @if (plan.price > 0) {
                          <span class="text-sm font-bold mr-1">{{ plan.currency }}</span>
                        }
                        <div class="text-xs text-[var(--text-muted)] mt-1">لمدة {{ plan.durationDays }} يوم</div>
                      </div>

                      <p class="text-sm text-[var(--text-secondary)] leading-relaxed">{{ plan.descriptionAr }}</p>

                      <div class="grid grid-cols-3 gap-2 text-center text-xs">
                        <div class="rounded-xl bg-[var(--surface-muted)] p-2">فروع<div class="font-bold text-sm mt-0.5">{{ plan.maxBranches }}</div></div>
                        <div class="rounded-xl bg-[var(--surface-muted)] p-2">مستخدمين<div class="font-bold text-sm mt-0.5">{{ plan.maxUsers }}</div></div>
                        <div class="rounded-xl bg-[var(--surface-muted)] p-2">أجهزة<div class="font-bold text-sm mt-0.5">{{ plan.maxDevices }}</div></div>
                      </div>

                      <ul class="space-y-2 text-sm text-[var(--text-secondary)] pt-1">
                        @for (f of plan.features; track f) {
                          <li class="flex items-start gap-2">
                            <span class="font-bold" [ngClass]="session.theme() === 'dark' ? 'text-[#6AA6DA]' : 'text-[#2B6CA3]'">✓</span>
                            <span>{{ f }}</span>
                          </li>
                        }
                      </ul>
                    </div>

                    <a
                      routerLink="/register"
                      class="w-full text-center py-3 rounded-full text-sm font-bold transition"
                      [ngClass]="
                        plan.isTrialPlan
                          ? 'bg-[#E1E5AC] text-[#000000] hover:opacity-90'
                          : 'bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000]'
                      "
                    >
                      {{ plan.isTrialPlan ? 'ابدأ تجربتك المجانية' : 'اشترك الآن' }}
                    </a>
                  </div>
                }
              </div>
            </div>
          </section>
        }
      </div>

      <!-- ================= 5. EDITABLE FOOTER ================= -->
      <footer class="bg-[#10161E] text-[#FBFBF8] border-t border-white/10 pt-14 pb-8">
        <div class="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-10">
            <!-- Brand -->
            <div class="space-y-3">
              <div class="text-3xl font-black text-[#FBFBF8]">
                {{ siteSettings().platformName || 'كاشير' }}
              </div>
              <p class="text-sm text-[#DBE3E9] leading-relaxed max-w-sm">
                {{ siteSettings().heroSubtitleAr }}
              </p>
            </div>

            <!-- Dynamic Links (Editable from Admin) -->
            <div class="space-y-3">
              <h4 class="font-bold text-base text-[#E1E5AC]">روابط سريعة</h4>
              <ul class="space-y-2 text-sm text-[#DBE3E9]">
                @for (lnk of footerLinks(); track lnk.label) {
                  <li>
                    @if (lnk.url.startsWith('/')) {
                      <a [routerLink]="lnk.url" class="hover:text-[#6AA6DA] transition">{{ lnk.label }}</a>
                    } @else {
                      <a [href]="lnk.url" class="hover:text-[#6AA6DA] transition">{{ lnk.label }}</a>
                    }
                  </li>
                }
              </ul>
            </div>

            <!-- Contact Info (Editable from Admin) -->
            <div class="space-y-3">
              <h4 class="font-bold text-base text-[#E1E5AC]">تواصل معنا</h4>
              <ul class="space-y-2.5 text-sm text-[#DBE3E9]">
                @if (siteSettings().supportPhone) {
                  <li>هاتف: <a [href]="'tel:' + siteSettings().supportPhone" class="font-mono hover:text-[#6AA6DA]">{{ siteSettings().supportPhone }}</a></li>
                }
                @if (siteSettings().whatsappNumber) {
                  <li>واتساب: <a [href]="'https://wa.me/' + siteSettings().whatsappNumber" target="_blank" rel="noopener" class="font-mono hover:text-[#E1E5AC]">{{ siteSettings().whatsappNumber }}</a></li>
                }
                @if (siteSettings().supportEmail) {
                  <li>بريد: <a [href]="'mailto:' + siteSettings().supportEmail" class="hover:text-[#6AA6DA]">{{ siteSettings().supportEmail }}</a></li>
                }
                @if (siteSettings().addressAr) {
                  <li>العنوان: {{ siteSettings().addressAr }}</li>
                }
              </ul>
            </div>
          </div>

          <div class="border-t border-white/15 pt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[#DBE3E9]/80">
            <span>{{ siteSettings().copyrightTextAr || 'جميع الحقوق محفوظة لمنصة كاشير © 2027' }}</span>
            <span>صُنع لسهولة إدارة متجرك</span>
          </div>
        </div>
      </footer>
    </div>
  `,
})
export class HomePageComponent implements OnInit {
  private readonly api = inject(PlatformApiService);
  private readonly adminApi = inject(AdminApiService);
  private readonly router = inject(Router);
  readonly session = inject(PlatformSessionService);

  readonly services = signal<ServiceDefinition[]>(FALLBACK_SERVICES);
  readonly plans = signal<SubscriptionPlan[]>([]);
  readonly isScrolled = signal(false);

  readonly siteSettings = signal<GeneralSettings>({
    platformName: 'كاشير',
    heroHeadlineAr: 'كل تفاصيل محلك في مكان واحد مع كاشير',
    heroSubtitleAr: 'نظام سهل وسريع يساعدك تدير مبيعاتك ومخزونك وفواتيرك وعملاءك من أول دقيقة بكل بساطة ووضوح.',
    aboutTitleAr: 'من نحن؟ ولماذا يختارنا أصحاب المحلات؟',
    aboutBodyAr: 'منصة كاشير صُممت خصيصاً لتسهيل إدارة المحلات والأنشطة التجارية في يومها العادي. نساعدك تتابع البيع والأسعار والكميات والعملاء والموردين من شاشة واحدة واضحة وسريعة بدون أي تعقيد.',
    termsAr: '',
    privacyPolicyAr: '',
    supportPhone: '01000000000',
    whatsappNumber: '201000000000',
    supportEmail: 'support@cashier.app',
    addressAr: 'القاهرة، جمهورية مصر العربية',
    footerLinks: FALLBACK_FOOTER_LINKS,
    copyrightTextAr: 'جميع الحقوق محفوظة لمنصة كاشير © 2027',
    defaultTrialDays: 14,
    defaultGracePeriodDays: 3,
  });

  readonly footerLinks = signal<FooterLink[]>(FALLBACK_FOOTER_LINKS);

  @HostListener('window:scroll')
  onScroll(): void {
    this.isScrolled.set(window.scrollY > 40);
  }

  ngOnInit(): void {
    this.session.applyDocumentTitle('كاشير');
    this.onScroll();

    this.api.getServices().subscribe({
      next: (list) => {
        if (list?.length) this.services.set(list);
      },
      error: () => {},
    });

    this.adminApi.getPublicPlans().subscribe({
      next: (list) => this.plans.set(list ?? []),
      error: () => {},
    });

    this.adminApi.getPublicSettings().subscribe({
      next: (st) => {
        if (st) {
          this.siteSettings.set(st);
          if (st.footerLinks?.length) {
            this.footerLinks.set(st.footerLinks);
          }
        }
      },
      error: () => {},
    });
  }

  startWithService(key: string): void {
    this.router.navigate(['/register'], { queryParams: { service: key } });
  }
}
