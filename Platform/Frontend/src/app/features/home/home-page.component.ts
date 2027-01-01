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
      <!-- ================= WHITE CAPSULE FLOATING NAVBAR ================= -->
      <header class="fixed top-3.5 sm:top-5 inset-x-0 z-40 px-3 sm:px-6">
        <nav
          class="max-w-7xl mx-auto h-16 sm:h-[68px] rounded-full bg-[#FBFBF8]/96 backdrop-blur-md border border-[#DBE3E9] px-5 sm:px-7 flex items-center justify-between gap-3 transition-shadow duration-200"
          [ngClass]="isScrolled() ? 'shadow-xl' : 'shadow-md'"
        >
          <!-- Brand Wordmark (Compact Arabic "كاشير") -->
          <a
            href="#hero"
            (click)="setActive('hero')"
            class="text-2xl sm:text-[26px] font-extrabold text-[#000000] leading-none select-none shrink-0"
          >
            {{ siteSettings().platformName || 'كاشير' }}
          </a>

          <!-- Center Nav Links (Desktop) -->
          <div class="hidden lg:flex items-center gap-6 text-sm">
            <a
              href="#hero"
              (click)="setActive('hero')"
              class="pb-1 border-b-2 transition whitespace-nowrap"
              [ngClass]="activeSection() === 'hero' ? 'font-bold text-[#000000] border-[#6AA6DA]' : 'font-medium text-[#3E4C59] border-transparent hover:text-[#000000]'"
            >
              الرئيسية
            </a>
            <a
              href="#about"
              (click)="setActive('about')"
              class="pb-1 border-b-2 transition whitespace-nowrap"
              [ngClass]="activeSection() === 'about' ? 'font-bold text-[#000000] border-[#6AA6DA]' : 'font-medium text-[#3E4C59] border-transparent hover:text-[#000000]'"
            >
              من نحن
            </a>
            <a
              href="#services"
              (click)="setActive('services')"
              class="pb-1 border-b-2 transition whitespace-nowrap"
              [ngClass]="activeSection() === 'services' ? 'font-bold text-[#000000] border-[#6AA6DA]' : 'font-medium text-[#3E4C59] border-transparent hover:text-[#000000]'"
            >
              اختر مجالك
            </a>
            @if (plans().length > 0) {
              <a
                href="#plans"
                (click)="setActive('plans')"
                class="pb-1 border-b-2 transition whitespace-nowrap"
                [ngClass]="activeSection() === 'plans' ? 'font-bold text-[#000000] border-[#6AA6DA]' : 'font-medium text-[#3E4C59] border-transparent hover:text-[#000000]'"
              >
                الباقات
              </a>
            }
            <a
              href="#footer"
              (click)="setActive('footer')"
              class="pb-1 border-b-2 transition whitespace-nowrap"
              [ngClass]="activeSection() === 'footer' ? 'font-bold text-[#000000] border-[#6AA6DA]' : 'font-medium text-[#3E4C59] border-transparent hover:text-[#000000]'"
            >
              تواصل معنا
            </a>
          </div>

          <!-- Actions: Sun/Moon Circle + Outlined Login + Primary CTA -->
          <div class="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <!-- Theme Toggle (Sun / Moon Icon Only) -->
            <button
              type="button"
              (click)="session.toggleTheme()"
              class="w-10 h-10 rounded-full flex items-center justify-center bg-[#EFF3F6] border border-[#DBE3E9] text-[#000000] hover:bg-[#DBE3E9] transition cursor-pointer"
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
                  class="px-4 py-2 rounded-full bg-[#E1E5AC] text-[#000000] text-xs sm:text-sm font-bold hover:opacity-90 whitespace-nowrap"
                >
                  لوحة الأدمن
                </a>
              }
              <a
                [routerLink]="session.hasActiveSubscription() ? '/dashboard' : '/plans'"
                class="px-5 py-2.5 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-xs sm:text-sm font-bold shadow-sm whitespace-nowrap"
              >
                {{ session.hasActiveSubscription() ? ('دخول ' + session.storeName()) : 'إتمام الاشتراك' }}
              </a>
            } @else {
              <a
                routerLink="/login"
                class="px-4 sm:px-5 py-2 rounded-full bg-white border border-[#DBE3E9] text-[#000000] text-xs sm:text-sm font-bold hover:bg-[#EFF3F6] transition whitespace-nowrap"
              >
                تسجيل الدخول
              </a>
              <a
                routerLink="/register"
                class="px-4 sm:px-6 py-2.5 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-xs sm:text-sm font-bold shadow-sm transition whitespace-nowrap"
              >
                إنشاء حساب
              </a>
            }
          </div>
        </nav>
      </header>

      <!-- ================= 1. HERO SECTION (Full Screen Height + Black Overlay + Centered Content) ================= -->
      <section id="hero" class="relative min-h-screen min-h-[100svh] flex items-center justify-center overflow-hidden">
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

      <!-- ================= 2. ABOUT US & WHAT WE DO (#about) — Own Store/Invoice Icons ================= -->
      <section id="about" class="relative overflow-hidden py-20 sm:py-24 bg-[var(--surface-mist)]/30 border-b border-[var(--border-color)]/70">
        <!-- Isolated Decorative Icons (never touch top/bottom borders) -->
        <div
          class="pointer-events-none select-none absolute inset-x-0 top-8 bottom-8 z-0 overflow-hidden"
          [ngClass]="session.theme() === 'dark' ? 'text-[#DBE3E9] opacity-[0.09]' : 'text-[#1E293B] opacity-[0.07]'"
          aria-hidden="true"
        >
          <!-- Receipt -->
          <svg class="absolute top-[6%] right-[4%] w-10 h-10 -rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M4 2h16v20l-3-2-3 2-2-2-2 2-3-2-3 2V2z" /><path d="M8 7h8M8 11h8M8 15h5" />
          </svg>
          <!-- Calculator / POS -->
          <svg class="absolute top-[10%] left-[6%] w-10 h-10 rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <rect x="4" y="2" width="16" height="20" rx="2.5" /><rect x="7" y="5" width="10" height="4" rx="1" /><path d="M8 13h2M14 13h2M8 17h2M14 17h2" />
          </svg>
          <!-- Storefront -->
          <svg class="absolute top-[46%] right-[2%] w-11 h-11 rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M3 10h18l-1.5-6h-15L3 10z" /><path d="M5 10v10h14V10" /><path d="M9 20v-5h6v5" />
          </svg>
          <!-- Analytics Chart -->
          <svg class="absolute top-[48%] left-[3%] w-11 h-11 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M3 18l5-5 4 4 7-8" /><path d="M14 9h5v5" /><path d="M3 21h18" />
          </svg>
          <!-- Clipboard Check -->
          <svg class="absolute bottom-[8%] right-[14%] w-9 h-9 rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2h6v2" /><path d="M9 13l2 2 4-4" />
          </svg>
          <!-- Clock -->
          <svg class="absolute bottom-[6%] left-[16%] w-9 h-9 -rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
          </svg>
          <!-- Box / Inventory -->
          <svg class="hidden md:block absolute top-[8%] right-[44%] w-9 h-9 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" /><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
          </svg>
          <!-- Receipt 2 -->
          <svg class="hidden md:block absolute bottom-[7%] right-[46%] w-9 h-9 rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M4 2h16v20l-3-2-3 2-2-2-2 2-3-2-3 2V2z" /><path d="M8 8h8M8 12h6" />
          </svg>
        </div>

        <div class="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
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
            <div class="rounded-3xl bg-[var(--surface-card)]/92 backdrop-blur-[2px] border border-[var(--border-color)] p-6 space-y-2 shadow-sm">
              <div class="w-11 h-11 rounded-2xl bg-[#6AA6DA] text-[#000000] flex items-center justify-center font-extrabold text-lg">1</div>
              <h3 class="font-bold text-base">بيع وفواتير سريعة</h3>
              <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
                طلّع فاتورة عميلك في ثوانٍ بالباركود أو البحث المباشر واطبعها بشكل مرتب وواضح.
              </p>
            </div>
            <div class="rounded-3xl bg-[var(--surface-card)]/92 backdrop-blur-[2px] border border-[var(--border-color)] p-6 space-y-2 shadow-sm">
              <div class="w-11 h-11 rounded-2xl bg-[#E1E5AC] text-[#000000] flex items-center justify-center font-extrabold text-lg">2</div>
              <h3 class="font-bold text-base">متابعة المخزون لحظة بلحظة</h3>
              <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
                اعرف الكميات المتوفرة والأصناف اللي قربت تخلص أول بأول علشان شغلك ما يوقفش.
              </p>
            </div>
            <div class="rounded-3xl bg-[var(--surface-card)]/92 backdrop-blur-[2px] border border-[var(--border-color)] p-6 space-y-2 shadow-sm">
              <div class="w-11 h-11 rounded-2xl bg-[#E1E5AC] text-[#000000] flex items-center justify-center font-extrabold text-lg">3</div>
              <h3 class="font-bold text-base">حسابات العملاء والموردين</h3>
              <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
                سجّل المبيعات الآجلة والدفعات والمشتريات والمرتجعات بدقة من غير دفاتر ورقية.
              </p>
            </div>
            <div class="rounded-3xl bg-[var(--surface-card)]/92 backdrop-blur-[2px] border border-[var(--border-color)] p-6 space-y-2 shadow-sm">
              <div class="w-11 h-11 rounded-2xl bg-[#6AA6DA] text-[#000000] flex items-center justify-center font-extrabold text-lg">4</div>
              <h3 class="font-bold text-base">تقارير يومية واضحة</h3>
              <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
                تابع مبيعات يومك والمدفوع والمستحق في شاشة واحدة بسيطة تساعدك تاخد قرارات صح.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- ================= 3. CHOOSE YOUR BUSINESS (#services) — Own Retail/Commerce Icons ================= -->
      <section id="services" class="relative overflow-hidden py-20 sm:py-24 bg-[var(--app-bg)]">
        <!-- Isolated Decorative Icons (never touch top/bottom borders) -->
        <div
          class="pointer-events-none select-none absolute inset-x-0 top-8 bottom-8 z-0 overflow-hidden"
          [ngClass]="session.theme() === 'dark' ? 'text-[#6AA6DA] opacity-[0.11]' : 'text-[#2B6CA3] opacity-[0.08]'"
          aria-hidden="true"
        >
          <!-- Shopping Cart -->
          <svg class="absolute top-[7%] right-[5%] w-10 h-10 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M3 4h2l2.4 10.2a2 2 0 002 1.6h8.2a2 2 0 002-1.6L21 7H6" /><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" />
          </svg>
          <!-- Barcode -->
          <svg class="absolute top-[8%] left-[7%] w-11 h-11 rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M3 5v14M7 5v14M10 5v14M14 5v14M17 5v14M21 5v14" />
          </svg>
          <!-- Shopping Bag -->
          <svg class="absolute top-[46%] right-[2%] w-10 h-10 rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M6 7h12l1 13H5L6 7z" /><path d="M9 7a3 3 0 016 0" />
          </svg>
          <!-- Shirt / Apparel -->
          <svg class="absolute top-[45%] left-[2.5%] w-10 h-10 -rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3-2 2h-4L8 4z" />
          </svg>
          <!-- Pharmacy Cross -->
          <svg class="absolute bottom-[7%] right-[12%] w-9 h-9 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" />
          </svg>
          <!-- Coffee Cup / Restaurant -->
          <svg class="absolute bottom-[7%] left-[12%] w-9 h-9 rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M4 9h12v5a5 5 0 01-5 5H9a5 5 0 01-5-5V9z" /><path d="M16 10h2a2.5 2.5 0 010 5h-2" /><path d="M8 5v1M12 4v2" />
          </svg>
          <!-- Tag -->
          <svg class="hidden md:block absolute top-[10%] left-[26%] w-8 h-8 -rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M20 12l-8 8a2 2 0 01-2.8 0L3 13.8V4h9.8L20 11.2a1 1 0 010 .8z" /><circle cx="8" cy="9" r="1.2" />
          </svg>
          <!-- Sparkle / Perfumes -->
          <svg class="hidden md:block absolute bottom-[8%] left-[47%] w-8 h-8 rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />
          </svg>
        </div>

        <div class="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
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
                    ? 'bg-[var(--surface-card)]/94 border-2 border-[#6AA6DA] shadow-sm'
                    : 'bg-[var(--surface-card)]/88 border-[var(--border-color)]'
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

      <!-- ================= 4. PLANS & PRICING (#plans) — Own Money/Wallet/Growth Icons ================= -->
      @if (plans().length > 0) {
        <section id="plans" class="relative overflow-hidden py-20 sm:py-24 bg-[var(--surface-mist)]/25 border-t border-[var(--border-color)]/70">
          <!-- Isolated Decorative Icons (never touch top/bottom borders) -->
          <div
            class="pointer-events-none select-none absolute inset-x-0 top-8 bottom-8 z-0 overflow-hidden"
            [ngClass]="session.theme() === 'dark' ? 'text-[#E1E5AC] opacity-[0.10]' : 'text-[#334155] opacity-[0.075]'"
            aria-hidden="true"
          >
            <!-- Coin -->
            <svg class="absolute top-[8%] right-[6%] w-10 h-10 -rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" /><path d="M12 7v10M9.5 9.5c0-1.1 1.1-2 2.5-2s2.5.9 2.5 2-1.1 1.8-2.5 2-2.5.9-2.5 2 1.1 2 2.5 2 2.5-.9 2.5-2" />
            </svg>
            <!-- Wallet -->
            <svg class="absolute top-[9%] left-[6%] w-10 h-10 rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <rect x="2" y="5" width="20" height="14" rx="3" /><path d="M16 12h6" /><circle cx="16" cy="12" r="1" />
            </svg>
            <!-- Credit Card -->
            <svg class="absolute top-[48%] right-[2%] w-10 h-10 rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <rect x="2" y="5" width="20" height="14" rx="2.5" /><path d="M2 10h20M6 15h4" />
            </svg>
            <!-- Banknote -->
            <svg class="absolute top-[48%] left-[2%] w-11 h-11 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" />
            </svg>
            <!-- Shield Check -->
            <svg class="absolute bottom-[7%] right-[14%] w-9 h-9 rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3z" /><path d="M9 12l2 2 4-4" />
            </svg>
            <!-- Percent Badge -->
            <svg class="absolute bottom-[7%] left-[15%] w-9 h-9 -rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" /><path d="M9 15l6-6" /><circle cx="9.5" cy="9.5" r="1" /><circle cx="14.5" cy="14.5" r="1" />
            </svg>
            <!-- Crown / Premium -->
            <svg class="hidden md:block absolute top-[10%] left-[27%] w-9 h-9 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <path d="M3 18l2-10 5 4 2-6 2 6 5-4 2 10H3z" />
            </svg>
            <!-- Growth -->
            <svg class="hidden md:block absolute bottom-[7%] left-[48%] w-9 h-9 rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" />
            </svg>
          </div>

          <div class="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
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
                  class="rounded-3xl border p-7 flex flex-col justify-between gap-6 bg-[var(--surface-card)]/94 backdrop-blur-[2px]"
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

      <!-- ================= 5. EDITABLE FOOTER ================= -->
      <footer id="footer" class="bg-[#10161E] text-[#FBFBF8] border-t border-white/10 pt-14 pb-8">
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
  readonly activeSection = signal<'hero' | 'about' | 'services' | 'plans' | 'footer'>('hero');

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
    const y = window.scrollY;
    this.isScrolled.set(y > 40);

    const probe = y + 180;
    const ids: Array<'footer' | 'plans' | 'services' | 'about' | 'hero'> = ['footer', 'plans', 'services', 'about', 'hero'];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= probe) {
        this.activeSection.set(id);
        break;
      }
    }
  }

  setActive(section: 'hero' | 'about' | 'services' | 'plans' | 'footer'): void {
    this.activeSection.set(section);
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
