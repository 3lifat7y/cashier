import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ServiceDefinition } from '../../core/models/platform.models';
import { PlatformApiService } from '../../core/services/platform-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';
import { AdminApiService, SubscriptionPlan } from '../../core/services/admin-api.service';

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
    descriptionAr: 'إدارة تركيبات العطور وأحجام الملي والبراندات فوق نظام الكاشير العام.',
    icon: 'sparkles',
    routePrefix: '/perfumes',
    isAvailable: false,
    defaultModules: [],
  },
  {
    key: 'Apparel',
    nameAr: 'محلات الملابس والأحذية',
    nameEn: 'Apparel & Footwear',
    descriptionAr: 'متغيرات المقاس واللون والموديل مع باركود لكل قطعة واستبدال سهل.',
    icon: 'shirt',
    routePrefix: '/apparel',
    isAvailable: false,
    defaultModules: [],
  },
  {
    key: 'Restaurant',
    nameAr: 'المطاعم والكافيهات',
    nameEn: 'Restaurants & Cafes',
    descriptionAr: 'طاولات وصالة، تيك أواي ودليفري، شاشة مطبخ (KDS)، وإضافات الوجبات.',
    icon: 'utensils',
    routePrefix: '/restaurant',
    isAvailable: false,
    defaultModules: [],
  },
  {
    key: 'Pharmacy',
    nameAr: 'الصيدليات',
    nameEn: 'Pharmacies',
    descriptionAr: 'تتبع التشغيلات وتواريخ الصلاحية والمادة الفعالة والبدائل ووحدات البيع.',
    icon: 'pill',
    routePrefix: '/pharmacy',
    isAvailable: false,
    defaultModules: [],
  },
];

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]">
      <!-- Navbar -->
      <header class="sticky top-0 z-20 border-b border-[var(--border-color)] bg-[var(--surface-card)]/95 backdrop-blur">
        <div class="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
          <a routerLink="/" class="flex items-center gap-2.5">
            <span class="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center font-bold text-lg">
              C
            </span>
            <span class="leading-tight">
              <span class="block font-bold text-base tracking-tight">cashier</span>
              <span class="block text-xs text-[var(--text-muted)]">منصة إدارة الأنشطة التجارية</span>
            </span>
          </a>

          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="session.toggleTheme()"
              class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] transition"
            >
              {{ session.theme() === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي' }}
            </button>

            @if (session.isAuthenticated()) {
              @if (session.user()?.role === 'SuperAdmin') {
                <a
                  routerLink="/admin"
                  class="px-4 py-2 rounded-xl bg-[var(--accent-pear)] text-[#000000] text-xs font-bold hover:opacity-90"
                >
                  لوحة الأدمن
                </a>
              }
              <a
                routerLink="/cashier"
                class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-xs font-semibold hover:opacity-90 transition"
              >
                فتح {{ session.storeName() }}
              </a>
            } @else {
              <a
                routerLink="/login"
                class="px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs font-medium hover:bg-[var(--surface-hover)] transition"
              >
                تسجيل الدخول
              </a>
              <a
                routerLink="/register"
                class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-xs font-semibold hover:opacity-90 transition"
              >
                إنشاء حساب
              </a>
            }
          </div>
        </div>
      </header>

      <!-- Hero -->
      <main class="max-w-6xl mx-auto px-4 py-10 sm:py-16 space-y-14">
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-3xl border border-[var(--border-color)] bg-[var(--surface-card)] p-6 sm:p-12">
          <div class="lg:col-span-7 space-y-5">
            <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-color)] bg-[var(--accent-pear)] text-[var(--accent-pear-text)] text-xs font-semibold">
              <span class="w-2 h-2 rounded-full bg-[var(--text-primary)]"></span>
              يعمل أونلاين أو أوفلاين (SQLite) مع مزامنة
            </span>

            <h1 class="text-3xl sm:text-5xl font-bold leading-tight">
              منصة <span class="text-[var(--accent)]">cashier</span>
              <span class="block mt-1">لكل نشاط تجاري في مكان واحد</span>
            </h1>

            <p class="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
              سجّل حسابك، اختار مجال شغلك، اكتب اسم الكاشير الخاص بيك، وابدأ البيع وإدارة المخزون والعملاء والفواتير فوراً باسم متجرك الكامل.
            </p>

            <div class="flex flex-wrap items-center gap-3 pt-2">
              <a
                routerLink="/register"
                class="px-6 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-sm font-bold hover:opacity-90 transition"
              >
                ابدأ الآن مجاناً
              </a>
              <a
                routerLink="/login"
                class="px-6 py-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm font-medium hover:bg-[var(--surface-hover)] transition"
              >
                لديك حساب؟ سجّل دخول
              </a>
            </div>
          </div>

          <div class="lg:col-span-5 grid grid-cols-2 gap-3 text-xs">
            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4 space-y-1.5">
              <div class="text-lg font-bold text-[var(--accent)]">3 خطوات</div>
              <div class="font-semibold">إعداد فوري</div>
              <div class="text-[var(--text-muted)]">بياناتك ← المجال ← اسم الكاشير</div>
            </div>
            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4 space-y-1.5">
              <div class="text-lg font-bold text-[var(--status-success)]">Sync</div>
              <div class="font-semibold">مزامنة ذكية</div>
              <div class="text-[var(--text-muted)]">SQLite محلي + Cloud بدون تضارب</div>
            </div>
            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--accent-pear)] text-[#000000] p-4 space-y-1.5">
              <div class="text-lg font-bold">Branding</div>
              <div class="font-semibold">باسم محلك بالكامل</div>
              <div class="text-black/75">الهيدر، التاب، الفواتير والطباعة</div>
            </div>
            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4 space-y-1.5">
              <div class="text-lg font-bold text-[var(--text-primary)]">Modular</div>
              <div class="font-semibold">منصة قابلة للتوسّع</div>
              <div class="text-[var(--text-muted)]">كل مجال جديد موديول فوق نفس النواة</div>
            </div>
          </div>
        </section>

        <!-- Services Grid -->
        <section class="space-y-5">
          <div class="space-y-1">
            <h2 class="text-2xl font-bold">اختر مجالك وابدأ</h2>
            <p class="text-sm text-[var(--text-secondary)]">
              الكاشير العام جاهز للتشغيل الآن، وباقي المجالات تُضاف كموديولات مستقلة على نفس المنصة.
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (service of services(); track service.key) {
              <div
                class="rounded-2xl border p-5 bg-[var(--surface-card)] flex flex-col justify-between gap-4"
                [class.border-[var(--accent)]]="service.isAvailable"
                [class.border-[var(--border-color)]]="!service.isAvailable"
                [class.opacity-80]="!service.isAvailable"
              >
                <div class="space-y-2">
                  <div class="flex items-start justify-between gap-2">
                    <h3 class="font-bold text-base">{{ service.nameAr }}</h3>
                    <span
                      class="shrink-0 px-2.5 py-0.5 rounded-full text-xs font-medium border"
                      [class.border-[var(--status-success)]]="service.isAvailable"
                      [class.text-[var(--status-success)]]="service.isAvailable"
                      [class.border-[var(--border-color)]]="!service.isAvailable"
                      [class.text-[var(--text-muted)]]="!service.isAvailable"
                    >
                      {{ service.isAvailable ? 'متاح الآن' : 'قريباً' }}
                    </span>
                  </div>
                  <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {{ service.descriptionAr }}
                  </p>
                </div>

                @if (service.isAvailable) {
                  <button
                    type="button"
                    (click)="startWithService(service.key)"
                    class="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold hover:opacity-90 transition"
                  >
                    اختر وابدأ الآن
                  </button>
                } @else {
                  <button
                    type="button"
                    disabled
                    class="w-full py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-[var(--text-muted)] text-xs cursor-not-allowed"
                  >
                    قيد التطوير كموديول مستقل
                  </button>
                }
              </div>
            }
          </div>
        </section>

        <!-- Plans & Pricing -->
        @if (plans().length > 0) {
          <section class="space-y-5">
            <div class="space-y-1">
              <h2 class="text-2xl font-bold">الباقات والأسعار</h2>
              <p class="text-sm text-[var(--text-secondary)]">
                ابدأ بتجربة مجانية واختر الباقة المناسبة لعدد فروعك وأجهزتك.
              </p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              @for (plan of plans(); track plan.id) {
                <div
                  class="rounded-2xl border bg-[var(--surface-card)] p-6 flex flex-col justify-between gap-4"
                  [class.border-[var(--accent)]]="plan.allowOfflineSync"
                  [class.border-[var(--border-color)]]="!plan.allowOfflineSync"
                >
                  <div class="space-y-3">
                    <div class="flex items-center justify-between gap-2">
                      <h3 class="font-bold text-lg">{{ plan.nameAr }}</h3>
                      @if (plan.allowOfflineSync) {
                        <span class="px-2.5 py-0.5 rounded-full bg-[var(--accent-pear)] text-[#000000] text-xs font-bold">
                          أوفلاين + مزامنة
                        </span>
                      }
                    </div>
                    <div class="text-3xl font-black">
                      {{ plan.price === 0 ? 'مجاناً' : plan.price }}
                      @if (plan.price > 0) {
                        <span class="text-sm font-semibold">{{ plan.currency }}</span>
                      }
                      <span class="text-xs font-normal text-[var(--text-muted)]"> / {{ plan.durationDays }} يوم</span>
                    </div>
                    <p class="text-xs text-[var(--text-secondary)]">{{ plan.descriptionAr }}</p>
                    <div class="grid grid-cols-3 gap-1.5 text-[11px] text-center">
                      <div class="rounded-lg bg-[var(--surface-muted)] p-1.5">فروع: <strong>{{ plan.maxBranches }}</strong></div>
                      <div class="rounded-lg bg-[var(--surface-muted)] p-1.5">مستخدمين: <strong>{{ plan.maxUsers }}</strong></div>
                      <div class="rounded-lg bg-[var(--surface-muted)] p-1.5">أجهزة: <strong>{{ plan.maxDevices }}</strong></div>
                    </div>
                    <ul class="space-y-1.5 text-xs text-[var(--text-secondary)]">
                      @for (f of plan.features; track f) {
                        <li>✓ {{ f }}</li>
                      }
                    </ul>
                  </div>
                  <a
                    routerLink="/register"
                    class="w-full text-center py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold hover:opacity-90"
                  >
                    ابدأ الآن
                  </a>
                </div>
              }
            </div>
          </section>
        }
      </main>

      <footer class="border-t border-[var(--border-color)] py-6 text-center text-xs text-[var(--text-muted)]">
        منصة cashier — جميع الحقوق محفوظة © 2027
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

  ngOnInit(): void {
    this.session.applyDocumentTitle(null);
    this.api.getServices().subscribe({
      next: (list) => {
        if (list?.length) {
          this.services.set(list);
        }
      },
      error: () => {
        // Keep fallback list when API is offline
      },
    });
    this.adminApi.getPublicPlans().subscribe({
      next: (list) => this.plans.set(list ?? []),
      error: () => {},
    });
  }

  startWithService(key: string): void {
    this.router.navigate(['/register'], { queryParams: { service: key } });
  }
}
