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

interface VerticalFeatureDetail {
  key: string;
  labelAr: string;
  titleAr: string;
  summaryAr: string;
  isAvailable: boolean;
  highlights: Array<{ title: string; desc: string }>;
}

const VERTICAL_FEATURE_DETAILS: VerticalFeatureDetail[] = [
  {
    key: 'GeneralCashier',
    labelAr: 'السوبر ماركت والكاشير',
    titleAr: 'كل أدوات إدارة السوبر ماركت والمحلات العامة',
    summaryAr: 'مصمم عشان الكاشير يخلص البيع بسرعة وصاحب المحل يتابع المخزون والأرباح والعملاء من غير أي تعقيد.',
    isAvailable: true,
    highlights: [
      { title: 'بيع سريع بالباركود', desc: 'امسح الصنف أو ابحث عنه بالاسم وطلّع فاتورة عميلك في ثوانٍ مع طباعة منظمة.' },
      { title: 'متابعة الكميات والنواقص', desc: 'اعرف الأصناف المتوفرة واللي قربت تخلص عشان تعيد الطلب قبل ما تقف المبيعات.' },
      { title: 'حسابات العملاء والآجل', desc: 'سجّل مبيعات الآجل والدفعات والمتبقي لكل عميل بكشف واضح ومرتب.' },
      { title: 'المشتريات والموردين', desc: 'تابع فواتير الشراء والمدفوعات للموردين وحركة البضاعة اللي داخلة المحل.' },
      { title: 'إدارة المرتجعات بسهولة', desc: 'رجّع أي صنف أو فاتورة بوضوح مع تحديث فوري للكمية والحساب.' },
      { title: 'تقارير يومية مفهومة', desc: 'اعرف مبيعات يومك والمبالغ المحصّلة والأكثر مبيعاً في شاشة واحدة واضحة.' },
    ],
  },
  {
    key: 'Perfumes',
    labelAr: 'العطور والتجميل',
    titleAr: 'تجربة مرتبة لمحلات العطور ومستحضرات التجميل',
    summaryAr: 'تنظيم كامل للأحجام والماركات والتركيبات عشان تلاقي أي منتج وتبيعه بسهولة أمام العميل.',
    isAvailable: false,
    highlights: [
      { title: 'أحجام وتركيبات مختلفة', desc: 'تابع كل حجم وسعر على حدة سواء عبوات جاهزة أو تركيبات حسب الطلب.' },
      { title: 'تصنيف حسب الماركة', desc: 'رتّب منتجاتك بالعلامة التجارية والفئة عشان تسرّع البحث أثناء البيع.' },
      { title: 'إدارة العبوات والهدايا', desc: 'اجمع أكثر من صنف في عرض أو باكدج هدية وسعّرها بخطوة واحدة.' },
      { title: 'متابعة الأكثر طلباً', desc: 'اعرف أكتر الروائح والمنتجات اللي عملاءك بيطلبوها عشان تزوّد منها.' },
      { title: 'حسابات الزبائن الدائمين', desc: 'سجّل بيانات عملائك وتفضيلاتهم ومشترياتهم السابقة بسهولة.' },
      { title: 'عروض وتخفيضات موسمية', desc: 'اعمل خصومات واضحة للأعياد والمواسم وراقب تأثيرها على مبيعاتك.' },
    ],
  },
  {
    key: 'Apparel',
    labelAr: 'الملابس والأحذية',
    titleAr: 'إدارة المقاسات والألوان والموديلات بكل بساطة',
    summaryAr: 'بدل اللخبطة بين المقاسات والألوان، تابع كل قطعة بدقة واستبدل بسرعة أمام العميل.',
    isAvailable: false,
    highlights: [
      { title: 'المقاسات والألوان', desc: 'اعرف المتوفر من كل مقاس ولون داخل نفس الموديل في لحظة.' },
      { title: 'تنظيم المواسم والموديلات', desc: 'افصل بين الكولكشن الصيفي والشتوي وتابع مبيعات كل موسم.' },
      { title: 'استبدال واسترجاع سريع', desc: 'غيّر مقاس أو لون القطعة بكل سهولة مع ضبط تلقائي لرصيد المحل.' },
      { title: 'باركود لكل قطعة', desc: 'اطبع وسعّر القطع بسرعة عشان الكاشير يشتغل بدقة بدون أخطاء.' },
      { title: 'جرد مريح للمحل', desc: 'راجع رصيد المخزن والأرفف بسرعة واكتشف أي عجز فوراً.' },
      { title: 'تقارير الموديلات الرابحة', desc: 'اعرف الموديلات اللي خلصت بسرعة واللي محتاجة عروض وتصفيات.' },
    ],
  },
  {
    key: 'Restaurant',
    labelAr: 'المطاعم والكافيهات',
    titleAr: 'انسيابية في استقبال الطلبات ومتابعة الشغل اليومي',
    summaryAr: 'من الطلب على الكاشير أو الطاولة لحد التوصيل، كل طلب ماشي بوضوح وترتيب.',
    isAvailable: false,
    highlights: [
      { title: 'صالة وتيك أواي ودليفري', desc: 'افصل بين طلبات الطاولات والطلبات الخارجية والتوصيل بكل سهولة.' },
      { title: 'منيو واضح وسريع', desc: 'رتّب الأصناف والمشروبات والإضافات عشان الكاشير يسجّل الطلب في ثوانٍ.' },
      { title: 'إيصالات مرتبة للمطبخ', desc: 'اطبع تفاصيل الطلب والملاحظات بوضوح عشان الطلب يطلع مظبوط.' },
      { title: 'متابعة حساب الطاولة', desc: 'ضيف أصناف جديدة على الفاتورة المفتوحة واقفل الحساب وقت ما العميل يطلب.' },
      { title: 'متابعة الخامات اليومية', desc: 'راقب استهلاك الأصناف الأساسية والنواقص عشان ما تعطلش في وقت الذروة.' },
      { title: 'ملخص المبيعات والورديات', desc: 'تابع مبيعات كل وردية وأكثر الوجبات طلباً في تقرير يومي بسيط.' },
    ],
  },
  {
    key: 'Pharmacy',
    labelAr: 'الصيدليات',
    titleAr: 'دقة عالية في الصرف ومتابعة الصلاحية والنواقص',
    summaryAr: 'ساعد الصيدلي يشتغل بسرعة وأمان مع متابعة واضحة للكميات وتواريخ الانتهاء.',
    isAvailable: false,
    highlights: [
      { title: 'تنبيهات الصلاحية', desc: 'تابع تواريخ الانتهاء بدري عشان تتصرف في الأصناف قبل ما تنتهي.' },
      { title: 'العلبة والشريط', desc: 'بيع بالعلبة أو بالوحدة الأصغر مع حساب دقيق للسعر والكمية المتبقية.' },
      { title: 'متابعة النواقص اليومية', desc: 'اعرف الأدوية والمنتجات اللي قربت تخلص عشان تدرجها في طلبية المورد.' },
      { title: 'سريع في البحث والصرف', desc: 'اوصل للصنف بالاسم أو الباركود وخلّص الفاتورة بدون انتظار للعميل.' },
      { title: 'حسابات العملاء والشركات', desc: 'نظّم الحسابات الآجلة وسجّل المدفوعات بدقة وكشوف واضحة.' },
      { title: 'فواتير واضحة ومرتبة', desc: 'اطبع فاتورة مفهومة فيها كل التفاصيل والسعر والكمية لكل صنف.' },
    ],
  },
];

const ABOUT_HIGHLIGHTS = [
  { num: '1', title: 'بيع وفواتير سريعة', desc: 'طلّع فاتورة عميلك في ثوانٍ بالباركود أو البحث المباشر واطبعها بشكل مرتب وواضح.', accent: 'cornflower' as const },
  { num: '2', title: 'متابعة المخزون لحظة بلحظة', desc: 'اعرف الكميات المتوفرة والأصناف اللي قربت تخلص أول بأول علشان شغلك ما يوقفش.', accent: 'pear' as const },
  { num: '3', title: 'حسابات العملاء والموردين', desc: 'سجّل المبيعات الآجلة والدفعات والمشتريات والمرتجعات بدقة من غير دفاتر ورقية.', accent: 'pear' as const },
  { num: '4', title: 'تقارير يومية واضحة', desc: 'تابع مبيعات يومك والمدفوع والمستحق في شاشة واحدة بسيطة تساعدك تاخد قرارات صح.', accent: 'cornflower' as const },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: '1',
    title: 'أنشئ حسابك',
    desc: 'سجّل اسمك ورقم تليفونك وكلمة المرور في أقل من دقيقة وبدون أي تعقيد.',
    accent: 'cornflower' as const,
  },
  {
    num: '2',
    title: 'اختر مجالك',
    desc: 'حدد نوع نشاطك التجاري من المجالات المتاحة عشان يتجهز لك النظام المناسب.',
    accent: 'pear' as const,
  },
  {
    num: '3',
    title: 'اكتب اسم محلك',
    desc: 'اسم الكاشير اللي هتكتبه هيظهر تلقائياً في النظام كله وعلى الفواتير والطباعة.',
    accent: 'cornflower' as const,
  },
  {
    num: '4',
    title: 'اختار باقتك وابدأ',
    desc: 'ابدأ بالتجربة المجانية فوراً، أو اختار باقة مدفوعة وارفع إيصال التحويل للتفعيل.',
    accent: 'pear' as const,
  },
];

const FAQ_ITEMS = [
  {
    q: 'هل أقدر أجرّب كاشير مجاناً قبل ما أدفع؟',
    a: 'طبعاً! بعد إنشاء حسابك تقدر تختار الباقة التجريبية المجانية ويتفتح لك النظام فوراً عشان تتأكد إنه مناسب لشغلك.',
  },
  {
    q: 'هل النظام مناسب للمحلات الصغيرة والمتوسطة؟',
    a: 'نعم، كاشير مصمم بواجهة بسيطة وواضحة تشتغل بسهولة لمحل واحد أو أكتر من فرع، وتختار الباقة على قد حجم شغلك.',
  },
  {
    q: 'إزاي بيتم تفعيل الباقات المدفوعة؟',
    a: 'بتختار الباقة وطريقة الدفع المناسبة، وترفع صورة إيصال التحويل من داخل صفحة الباقات. فريق الإدارة بيراجع الطلب ويتم التفعيل وتظهر لك رسالة التأكيد مباشرة.',
  },
  {
    q: 'هل اسم محلي هيظهر في الفواتير والنظام؟',
    a: 'أكيد، أول ما تكتب اسم محلك أو الكاشير أثناء إنشاء الحساب، بيتغير في الواجهة والفواتير والطباعة تلقائياً، وتقدر تعدله بعدين من الإعدادات.',
  },
  {
    q: 'إمتى هتتوفر المجالات التانية زي الملابس والصيدليات والمطاعم؟',
    a: 'حالياً مجال السوبر ماركت والكاشير العام متاح وجاهز للعمل فوراً، وباقي المجالات بيتجهز لها نفس السهولة والتفاصيل الخاصة بكل نشاط وهتتضاف تباعاً.',
  },
];

const FALLBACK_FOOTER_LINKS: FooterLink[] = [
  { label: 'من نحن', url: '#about' },
  { label: 'اختر مجالك', url: '#services' },
  { label: 'مميزات كل مجال', url: '#features' },
  { label: 'الأسئلة الشائعة', url: '#faq' },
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
            (click)="scrollToSection($event, 'hero')"
            class="text-2xl sm:text-[26px] font-extrabold text-[#000000] leading-none select-none shrink-0"
          >
            {{ siteSettings().platformName || 'كاشير' }}
          </a>

          <!-- Center Nav Links (Desktop lg+) -->
          <div class="hidden lg:flex items-center gap-6 text-sm">
            <a
              href="#hero"
              (click)="scrollToSection($event, 'hero')"
              class="pb-1 border-b-2 transition whitespace-nowrap"
              [ngClass]="activeSection() === 'hero' ? 'font-bold text-[#000000] border-[#6AA6DA]' : 'font-medium text-[#3E4C59] border-transparent hover:text-[#000000]'"
            >
              الرئيسية
            </a>
            <a
              href="#about"
              (click)="scrollToSection($event, 'about')"
              class="pb-1 border-b-2 transition whitespace-nowrap"
              [ngClass]="activeSection() === 'about' ? 'font-bold text-[#000000] border-[#6AA6DA]' : 'font-medium text-[#3E4C59] border-transparent hover:text-[#000000]'"
            >
              من نحن
            </a>
            <a
              href="#services"
              (click)="scrollToSection($event, 'services')"
              class="pb-1 border-b-2 transition whitespace-nowrap"
              [ngClass]="activeSection() === 'services' ? 'font-bold text-[#000000] border-[#6AA6DA]' : 'font-medium text-[#3E4C59] border-transparent hover:text-[#000000]'"
            >
              المجالات
            </a>
            <a
              href="#features"
              (click)="scrollToSection($event, 'features')"
              class="pb-1 border-b-2 transition whitespace-nowrap"
              [ngClass]="activeSection() === 'features' ? 'font-bold text-[#000000] border-[#6AA6DA]' : 'font-medium text-[#3E4C59] border-transparent hover:text-[#000000]'"
            >
              المميزات
            </a>
            @if (plans().length > 0) {
              <a
                href="#plans"
                (click)="scrollToSection($event, 'plans')"
                class="pb-1 border-b-2 transition whitespace-nowrap"
                [ngClass]="activeSection() === 'plans' ? 'font-bold text-[#000000] border-[#6AA6DA]' : 'font-medium text-[#3E4C59] border-transparent hover:text-[#000000]'"
              >
                الباقات
              </a>
            }
            <a
              href="#footer"
              (click)="scrollToSection($event, 'footer')"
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
                  class="hidden lg:inline-flex px-4 py-2 rounded-full bg-[#E1E5AC] text-[#000000] text-xs sm:text-sm font-bold hover:opacity-90 whitespace-nowrap"
                >
                  لوحة الأدمن
                </a>
              }
              <a
                [routerLink]="session.hasActiveSubscription() ? '/dashboard' : '/plans'"
                class="hidden lg:inline-flex px-5 py-2.5 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-xs sm:text-sm font-bold shadow-sm whitespace-nowrap"
              >
                {{ session.hasActiveSubscription() ? ('دخول ' + session.storeName()) : 'إتمام الاشتراك' }}
              </a>
            } @else {
              <a
                routerLink="/login"
                class="hidden lg:inline-flex px-4 sm:px-5 py-2 rounded-full bg-white border border-[#DBE3E9] text-[#000000] text-xs sm:text-sm font-bold hover:bg-[#EFF3F6] transition whitespace-nowrap"
              >
                تسجيل الدخول
              </a>
              <a
                routerLink="/register"
                class="hidden lg:inline-flex px-4 sm:px-6 py-2.5 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-xs sm:text-sm font-bold shadow-sm transition whitespace-nowrap"
              >
                إنشاء حساب
              </a>
            }

            <!-- Sidebar Drawer Toggle Button (Only visible when navbar links collapse < lg) -->
            <button
              type="button"
              (click)="drawerOpen.set(!drawerOpen())"
              class="lg:hidden w-10 h-10 rounded-full flex items-center justify-center bg-[#EFF3F6] border border-[#DBE3E9] text-[#000000] hover:bg-[#DBE3E9] transition cursor-pointer"
              [attr.aria-label]="drawerOpen() ? 'إغلاق القائمة' : 'فتح القائمة'"
              [attr.title]="drawerOpen() ? 'إغلاق القائمة' : 'القائمة'"
            >
              @if (drawerOpen()) {
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
                </svg>
              } @else {
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              }
            </button>
          </div>
        </nav>
      </header>

      <!-- ================= SLIDE-OVER SIDEBAR DRAWER ================= -->
      @if (drawerOpen()) {
        <div
          class="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] transition-opacity"
          (click)="drawerOpen.set(false)"
        ></div>
      }
      <aside
        class="lg:hidden fixed top-0 right-0 bottom-0 z-50 w-80 max-w-[85vw] bg-[var(--surface-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col p-6 transition-transform duration-300 ease-out overflow-y-auto"
        [ngClass]="drawerOpen() ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'"
        aria-label="القائمة الجانبية"
      >
        <div class="space-y-6">
          <!-- Drawer Header -->
          <div class="flex items-center justify-between pb-4 border-b border-[var(--border-color)]">
            <a
              href="#hero"
              (click)="scrollFromDrawer($event, 'hero')"
              class="text-2xl font-extrabold text-[var(--text-primary)]"
            >
              {{ siteSettings().platformName || 'كاشير' }}
            </a>
            <button
              type="button"
              (click)="drawerOpen.set(false)"
              class="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--surface-muted)] border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer text-lg font-bold"
              aria-label="إغلاق القائمة"
            >
              ×
            </button>
          </div>

          <!-- Auth Buttons (Prominent in Sidebar) -->
          <div class="space-y-2.5">
            @if (session.isAuthenticated()) {
              @if (session.user()?.role === 'SuperAdmin') {
                <a
                  routerLink="/admin"
                  (click)="drawerOpen.set(false)"
                  class="w-full block text-center py-3 rounded-full bg-[#E1E5AC] text-[#000000] text-sm font-bold shadow-sm hover:opacity-90"
                >
                  لوحة الأدمن
                </a>
              }
              <a
                [routerLink]="session.hasActiveSubscription() ? '/dashboard' : '/plans'"
                (click)="drawerOpen.set(false)"
                class="w-full block text-center py-3 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-sm font-bold shadow-sm"
              >
                {{ session.hasActiveSubscription() ? ('دخول ' + session.storeName()) : 'إتمام الاشتراك' }}
              </a>
            } @else {
              <a
                routerLink="/register"
                (click)="drawerOpen.set(false)"
                class="w-full block text-center py-3 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-sm font-bold shadow-sm transition"
              >
                إنشاء حساب جديد
              </a>
              <a
                routerLink="/login"
                (click)="drawerOpen.set(false)"
                class="w-full block text-center py-3 rounded-full border border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--text-primary)] text-sm font-bold hover:bg-[var(--surface-hover)] transition"
              >
                تسجيل الدخول
              </a>
            }
          </div>

          <!-- Section Links -->
          <nav class="space-y-1.5 pt-2 border-t border-[var(--border-color)]">
            <a
              href="#hero"
              (click)="scrollFromDrawer($event, 'hero')"
              class="flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-bold transition"
              [ngClass]="activeSection() === 'hero' ? 'bg-[#6AA6DA] text-[#000000]' : 'text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'"
            >
              <span>الرئيسية</span>
            </a>
            <a
              href="#about"
              (click)="scrollFromDrawer($event, 'about')"
              class="flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-bold transition"
              [ngClass]="activeSection() === 'about' ? 'bg-[#6AA6DA] text-[#000000]' : 'text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'"
            >
              <span>من نحن</span>
            </a>
            <a
              href="#services"
              (click)="scrollFromDrawer($event, 'services')"
              class="flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-bold transition"
              [ngClass]="activeSection() === 'services' ? 'bg-[#6AA6DA] text-[#000000]' : 'text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'"
            >
              <span>اختر مجالك</span>
            </a>
            <a
              href="#features"
              (click)="scrollFromDrawer($event, 'features')"
              class="flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-bold transition"
              [ngClass]="activeSection() === 'features' ? 'bg-[#6AA6DA] text-[#000000]' : 'text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'"
            >
              <span>مميزات كل مجال</span>
            </a>
            <a
              href="#how-it-works"
              (click)="scrollFromDrawer($event, 'how-it-works')"
              class="flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-bold transition"
              [ngClass]="activeSection() === 'how-it-works' ? 'bg-[#6AA6DA] text-[#000000]' : 'text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'"
            >
              <span>إزاي تبدأ</span>
            </a>
            <a
              href="#faq"
              (click)="scrollFromDrawer($event, 'faq')"
              class="flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-bold transition"
              [ngClass]="activeSection() === 'faq' ? 'bg-[#6AA6DA] text-[#000000]' : 'text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'"
            >
              <span>الأسئلة الشائعة</span>
            </a>
            @if (plans().length > 0) {
              <a
                href="#plans"
                (click)="scrollFromDrawer($event, 'plans')"
                class="flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-bold transition"
                [ngClass]="activeSection() === 'plans' ? 'bg-[#6AA6DA] text-[#000000]' : 'text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'"
              >
                <span>الباقات والأسعار</span>
              </a>
            }
            <a
              href="#footer"
              (click)="scrollFromDrawer($event, 'footer')"
              class="flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-bold transition"
              [ngClass]="activeSection() === 'footer' ? 'bg-[#6AA6DA] text-[#000000]' : 'text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'"
            >
              <span>تواصل معنا</span>
            </a>
          </nav>
        </div>
      </aside>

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
                (click)="scrollToSection($event, 'services')"
                class="px-7 py-3.5 rounded-full text-sm sm:text-base font-bold border border-white/50 bg-black/35 text-[#FBFBF8] hover:bg-black/55 backdrop-blur-sm transition"
              >
                تعرّف على المجالات
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- ================= 2. ABOUT US & WHAT WE DO (#about) — Full on Desktop, Collapsible on Mobile ================= -->
      <section id="about" class="relative overflow-hidden py-12 sm:py-20 lg:py-24 bg-[var(--surface-mist)]/30 border-b border-[var(--border-color)]/70">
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

          <div class="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            @for (card of aboutHighlights; track card.num; let idx = $index) {
              <div class="rounded-2xl sm:rounded-3xl bg-[var(--surface-card)]/94 backdrop-blur-[2px] border border-[var(--border-color)] shadow-sm overflow-hidden">
                <button
                  type="button"
                  (click)="toggleAbout(idx)"
                  class="w-full p-4 sm:p-6 sm:pb-2 flex items-center justify-between gap-3 text-right cursor-pointer sm:cursor-default hover:bg-[var(--surface-muted)]/40 sm:hover:bg-transparent transition"
                >
                  <div class="flex items-center sm:flex-col sm:items-start gap-3 min-w-0">
                    <span
                      class="w-9 h-9 sm:w-11 sm:h-11 shrink-0 rounded-xl sm:rounded-2xl text-[#000000] flex items-center justify-center font-extrabold text-sm sm:text-lg"
                      [ngClass]="card.accent === 'cornflower' ? 'bg-[#6AA6DA]' : 'bg-[#E1E5AC]'"
                    >
                      {{ card.num }}
                    </span>
                    <span class="font-bold text-sm sm:text-base text-[var(--text-primary)]">{{ card.title }}</span>
                  </div>
                  <span
                    class="sm:hidden w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-sm font-extrabold"
                    [ngClass]="openAboutIndex() === idx ? 'bg-[#6AA6DA] text-[#000000]' : 'bg-[var(--surface-muted)] text-[var(--text-primary)]'"
                  >
                    {{ openAboutIndex() === idx ? '−' : '+' }}
                  </span>
                </button>
                <div
                  class="px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-0 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t sm:border-t-0 border-[var(--border-color)]/50"
                  [ngClass]="openAboutIndex() === idx ? 'block' : 'hidden sm:block'"
                >
                  {{ card.desc }}
                </div>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- ================= 3. CHOOSE YOUR BUSINESS (#services) — Full on Desktop, Collapsible on Mobile ================= -->
      <section id="services" class="relative overflow-hidden py-12 sm:py-20 lg:py-24 bg-[var(--app-bg)]">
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

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 md:gap-6">
            @for (service of services(); track service.key) {
              <div
                class="rounded-2xl md:rounded-3xl border p-4 md:p-6 flex flex-col justify-between gap-3 md:gap-5 backdrop-blur-[2px]"
                [ngClass]="
                  service.isAvailable
                    ? 'bg-[var(--surface-card)]/94 border-2 border-[#6AA6DA] shadow-sm'
                    : 'bg-[var(--surface-card)]/88 border-[var(--border-color)]'
                "
              >
                <div class="space-y-2 md:space-y-3">
                  <div class="flex items-center md:items-start justify-between gap-2 md:gap-3">
                    <button
                      type="button"
                      (click)="toggleServiceCard(service.key)"
                      class="flex-1 flex items-center justify-between gap-2 text-right cursor-pointer md:cursor-default"
                    >
                      <h3 class="font-bold text-sm md:text-lg text-[var(--text-primary)]">{{ service.nameAr }}</h3>
                      <span
                        class="md:hidden w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-xs font-extrabold"
                        [ngClass]="openServiceKey() === service.key ? 'bg-[#6AA6DA] text-[#000000]' : 'bg-[var(--surface-muted)] text-[var(--text-primary)]'"
                      >
                        {{ openServiceKey() === service.key ? '−' : '+' }}
                      </span>
                    </button>
                    <span
                      class="shrink-0 px-2.5 md:px-3 py-0.5 md:py-1 rounded-full text-[11px] md:text-xs font-bold"
                      [ngClass]="
                        service.isAvailable
                          ? 'bg-[#E1E5AC] text-[#000000]'
                          : 'bg-[var(--surface-mist)] text-[var(--text-muted)]'
                      "
                    >
                      {{ service.isAvailable ? 'متاح الآن' : 'قريباً' }}
                    </span>
                  </div>

                  <p
                    class="text-xs md:text-sm text-[var(--text-secondary)] leading-relaxed pt-1 md:pt-0 border-t md:border-t-0 border-[var(--border-color)]/50"
                    [ngClass]="openServiceKey() === service.key ? 'block' : 'hidden md:block'"
                  >
                    {{ service.descriptionAr }}
                  </p>
                </div>

                @if (service.isAvailable) {
                  <button
                    type="button"
                    (click)="startWithService(service.key)"
                    class="w-full py-2.5 md:py-3 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-xs md:text-sm font-bold cursor-pointer"
                  >
                    اختر وابدأ الآن
                  </button>
                } @else {
                  <button
                    type="button"
                    disabled
                    class="hidden md:block w-full py-3 rounded-full border border-[var(--border-color)] bg-[var(--surface-muted)] text-[var(--text-muted)] text-sm font-medium cursor-not-allowed"
                  >
                    سيتوفر قريباً
                  </button>
                }
              </div>
            }
          </div>
        </div>
      </section>

      <!-- ================= 3B. DETAILED VERTICAL FEATURES (#features) — Full on Desktop, Collapsible on Mobile ================= -->
      <section id="features" class="relative overflow-hidden py-12 sm:py-20 lg:py-24 bg-[var(--surface-mist)]/30 border-t border-[var(--border-color)]/70">
        <!-- Isolated Decorative Icons -->
        <div
          class="pointer-events-none select-none absolute inset-x-0 top-8 bottom-8 z-0 overflow-hidden"
          [ngClass]="session.theme() === 'dark' ? 'text-[#DBE3E9] opacity-[0.08]' : 'text-[#1E293B] opacity-[0.065]'"
          aria-hidden="true"
        >
          <!-- Layers -->
          <svg class="absolute top-[7%] right-[5%] w-10 h-10 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M12 2l9 5-9 5-9-5 9-5z" /><path d="M3 12l9 5 9-5" /><path d="M3 17l9 5 9-5" />
          </svg>
          <!-- Check Circle -->
          <svg class="absolute top-[8%] left-[6%] w-10 h-10 rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" /><path d="M8.5 12.5l2.5 2.5 4.5-5" />
          </svg>
          <!-- Star -->
          <svg class="absolute top-[48%] right-[2%] w-9 h-9 rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.9 6.6 19.8l1-6.1-4.4-4.3 6.1-.9L12 3z" />
          </svg>
          <!-- Grid -->
          <svg class="absolute top-[46%] left-[2.5%] w-10 h-10 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
          <!-- List -->
          <svg class="absolute bottom-[7%] right-[13%] w-9 h-9 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
          </svg>
          <!-- Sliders -->
          <svg class="absolute bottom-[7%] left-[13%] w-9 h-9 rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" />
          </svg>
        </div>

        <div class="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <div class="text-center max-w-2xl mx-auto space-y-3">
            <span class="inline-block px-3.5 py-1 rounded-full bg-[#E1E5AC] text-[#000000] text-xs font-bold">
              تفاصيل كل مجال
            </span>
            <h2 class="text-3xl sm:text-4xl font-bold">كل مجال له أدواته الخاصة بيه</h2>
            <p class="text-sm sm:text-base text-[var(--text-secondary)]">
              اضغط على أي مجال عشان تشوف أهم المميزات اللي بتساعدك تدير شغلك اليومي بسهولة ووضوح.
            </p>
          </div>

          <!-- Interactive Vertical Tabs -->
          <div class="flex flex-wrap items-center justify-center gap-2.5">
            @for (item of verticalDetails; track item.key) {
              <button
                type="button"
                (click)="selectVerticalTab(item.key)"
                class="px-4 py-2 rounded-full text-xs sm:text-sm font-bold border transition cursor-pointer flex items-center gap-2"
                [ngClass]="
                  selectedFeatureKey() === item.key
                    ? 'bg-[#6AA6DA] border-[#6AA6DA] text-[#000000] shadow-sm'
                    : 'bg-[var(--surface-card)]/90 border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
                "
              >
                <span>{{ item.labelAr }}</span>
                @if (item.isAvailable) {
                  <span class="w-2 h-2 rounded-full bg-[#16A34A]"></span>
                }
              </button>
            }
          </div>

          <!-- Active Vertical Showcase -->
          @if (activeFeatureDetail(); as detail) {
            <div class="rounded-3xl border border-[var(--border-color)] bg-[var(--surface-card)]/94 backdrop-blur-[2px] p-6 sm:p-10 shadow-sm space-y-8">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-6">
                <div class="space-y-2 max-w-2xl">
                  <div class="flex flex-wrap items-center gap-2.5">
                    <span
                      class="px-3 py-1 rounded-full text-xs font-bold"
                      [ngClass]="detail.isAvailable ? 'bg-[#E1E5AC] text-[#000000]' : 'bg-[var(--surface-mist)] text-[var(--text-muted)]'"
                    >
                      {{ detail.isAvailable ? 'متاح الآن للعمل فوراً' : 'قيد التجهيز — قريباً' }}
                    </span>
                  </div>
                  <h3 class="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">{{ detail.titleAr }}</h3>
                  <p class="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">{{ detail.summaryAr }}</p>
                </div>

                <div class="shrink-0">
                  @if (detail.isAvailable) {
                    <button
                      type="button"
                      (click)="startWithService(detail.key)"
                      class="px-7 py-3 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-sm font-bold shadow-sm transition cursor-pointer"
                    >
                      ابدأ بهذا المجال الآن
                    </button>
                  } @else {
                    <button
                      type="button"
                      disabled
                      class="px-7 py-3 rounded-full border border-[var(--border-color)] bg-[var(--surface-muted)] text-[var(--text-muted)] text-sm font-bold cursor-not-allowed"
                    >
                      سيتوفر قريباً
                    </button>
                  }
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                @for (h of detail.highlights; track h.title; let idx = $index) {
                  <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-muted)]/60 overflow-hidden">
                    <button
                      type="button"
                      (click)="toggleFeatureCard(idx)"
                      class="w-full p-4 sm:p-5 sm:pb-2 flex items-center justify-between gap-2.5 text-right cursor-pointer sm:cursor-default hover:bg-[var(--surface-muted)] sm:hover:bg-transparent transition"
                    >
                      <div class="flex items-center sm:flex-col sm:items-start gap-2.5 sm:gap-2 min-w-0">
                        <span
                          class="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-xl flex items-center justify-center font-extrabold text-xs sm:text-sm text-[#000000]"
                          [ngClass]="idx % 2 === 0 ? 'bg-[#6AA6DA]' : 'bg-[#E1E5AC]'"
                        >
                          {{ idx + 1 }}
                        </span>
                        <h4 class="font-bold text-sm sm:text-base text-[var(--text-primary)]">{{ h.title }}</h4>
                      </div>
                      <span
                        class="sm:hidden w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-extrabold"
                        [ngClass]="openFeatureCardIndex() === idx ? 'bg-[#6AA6DA] text-[#000000]' : 'bg-[var(--surface-card)] text-[var(--text-primary)]'"
                      >
                        {{ openFeatureCardIndex() === idx ? '−' : '+' }}
                      </span>
                    </button>
                    <div
                      class="px-4 pb-4 pt-1 sm:px-5 sm:pb-5 sm:pt-0 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t sm:border-t-0 border-[var(--border-color)]/50"
                      [ngClass]="openFeatureCardIndex() === idx ? 'block' : 'hidden sm:block'"
                    >
                      {{ h.desc }}
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </section>

      <!-- ================= 3C. HOW IT WORKS (#how-it-works) — Full on Desktop, Collapsible on Mobile ================= -->
      <section id="how-it-works" class="relative overflow-hidden py-12 sm:py-20 lg:py-24 bg-[var(--app-bg)] border-t border-[var(--border-color)]/70">
        <!-- Isolated Decorative Icons -->
        <div
          class="pointer-events-none select-none absolute inset-x-0 top-8 bottom-8 z-0 overflow-hidden"
          [ngClass]="session.theme() === 'dark' ? 'text-[#6AA6DA] opacity-[0.10]' : 'text-[#2B6CA3] opacity-[0.07]'"
          aria-hidden="true"
        >
          <!-- Compass -->
          <svg class="absolute top-[8%] right-[5%] w-10 h-10 -rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" /><path d="M16 8l-2 6-6 2 2-6 6-2z" />
          </svg>
          <!-- Flag -->
          <svg class="absolute top-[9%] left-[6%] w-10 h-10 rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M5 21V4h11l-2 4 2 4H5" />
          </svg>
          <!-- Rocket -->
          <svg class="absolute bottom-[8%] right-[12%] w-9 h-9 rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M5 13l4 4M12 3c4 1 7 4 8 8l-5 5-4-4 1-9z" /><path d="M5 19l3-1-2-2-1 3z" />
          </svg>
          <!-- Check Badge -->
          <svg class="absolute bottom-[8%] left-[12%] w-9 h-9 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M12 3l2.4 2.4 3.4-.3.9 3.3L21 10.7l-1.5 3.1.9 3.3-3.3.9L15.4 21 12 19.6 8.6 21l-1.7-3-3.3-.9.9-3.3L3 10.7l2.3-2.3.9-3.3 3.4.3L12 3z" /><path d="M9 12l2 2 4-4" />
          </svg>
        </div>

        <div class="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div class="text-center max-w-2xl mx-auto space-y-3">
            <span class="inline-block px-3.5 py-1 rounded-full bg-[var(--surface-mist)]/85 text-[var(--text-primary)] text-xs font-bold">
              خطوات البداية
            </span>
            <h2 class="text-3xl sm:text-4xl font-bold">إزاي تبدأ مع كاشير في 4 خطوات بسيطة؟</h2>
            <p class="text-sm sm:text-base text-[var(--text-secondary)]">
              من غير خطوات معقدة أو وقت ضائع — جهّز محلك وابدأ البيع في دقائق.
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            @for (st of howItWorks; track st.num; let idx = $index) {
              <div class="rounded-2xl sm:rounded-3xl border border-[var(--border-color)] bg-[var(--surface-card)]/94 backdrop-blur-[2px] shadow-sm overflow-hidden">
                <button
                  type="button"
                  (click)="toggleStep(idx)"
                  class="w-full p-4 sm:p-6 sm:pb-3 flex items-center justify-between gap-2.5 text-right cursor-pointer sm:cursor-default hover:bg-[var(--surface-muted)]/40 sm:hover:bg-transparent transition"
                >
                  <div class="flex items-center sm:flex-col sm:items-start gap-3 sm:gap-4 min-w-0">
                    <span
                      class="w-9 h-9 sm:w-12 sm:h-12 shrink-0 rounded-xl sm:rounded-2xl flex items-center justify-center font-extrabold text-sm sm:text-xl text-[#000000]"
                      [ngClass]="st.accent === 'cornflower' ? 'bg-[#6AA6DA]' : 'bg-[#E1E5AC]'"
                    >
                      {{ st.num }}
                    </span>
                    <h3 class="font-bold text-sm sm:text-lg text-[var(--text-primary)]">{{ st.title }}</h3>
                  </div>
                  <span
                    class="sm:hidden w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-extrabold"
                    [ngClass]="openStepIndex() === idx ? 'bg-[#6AA6DA] text-[#000000]' : 'bg-[var(--surface-muted)] text-[var(--text-primary)]'"
                  >
                    {{ openStepIndex() === idx ? '−' : '+' }}
                  </span>
                </button>
                <div
                  class="px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-0 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t sm:border-t-0 border-[var(--border-color)]/50"
                  [ngClass]="openStepIndex() === idx ? 'block' : 'hidden sm:block'"
                >
                  {{ st.desc }}
                </div>
              </div>
            }
          </div>

          <div class="text-center">
            <a
              routerLink="/register"
              class="inline-block px-8 py-3.5 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] text-sm sm:text-base font-bold shadow-sm transition"
            >
              ابدأ خطوتك الأولى الآن
            </a>
          </div>
        </div>
      </section>

      <!-- ================= 3D. FAQ (#faq) — Accordion ================= -->
      <section id="faq" class="relative overflow-hidden py-12 sm:py-20 lg:py-24 bg-[var(--surface-mist)]/25 border-t border-[var(--border-color)]/70">
        <!-- Isolated Decorative Icons -->
        <div
          class="pointer-events-none select-none absolute inset-x-0 top-8 bottom-8 z-0 overflow-hidden"
          [ngClass]="session.theme() === 'dark' ? 'text-[#E1E5AC] opacity-[0.09]' : 'text-[#334155] opacity-[0.065]'"
          aria-hidden="true"
        >
          <!-- Question Circle -->
          <svg class="absolute top-[9%] right-[5%] w-10 h-10 -rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 014.8.9c0 1.6-2.3 2.1-2.3 3.6" /><path d="M12 17h.01" />
          </svg>
          <!-- Chat Bubble -->
          <svg class="absolute top-[10%] left-[6%] w-10 h-10 rotate-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.8A8 8 0 1121 12z" />
          </svg>
          <!-- Lightbulb -->
          <svg class="absolute bottom-[8%] right-[8%] w-9 h-9 rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5V16h8v-2.5A6 6 0 0012 3z" />
          </svg>
          <!-- Book / Guide -->
          <svg class="absolute bottom-[8%] left-[8%] w-9 h-9 -rotate-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
            <path d="M4 5a2 2 0 012-2h6v17H6a2 2 0 01-2-2V5zM20 5a2 2 0 00-2-2h-6v17h6a2 2 0 002-2V5z" />
          </svg>
        </div>

        <div class="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 space-y-10">
          <div class="text-center space-y-3">
            <span class="inline-block px-3.5 py-1 rounded-full bg-[var(--surface-mist)]/85 text-[var(--text-primary)] text-xs font-bold">
              الأسئلة الشائعة
            </span>
            <h2 class="text-3xl sm:text-4xl font-bold">أسئلة بتدور في بالك؟</h2>
            <p class="text-sm sm:text-base text-[var(--text-secondary)]">
              إجابات سريعة وواضحة على أكتر الأسئلة اللي بيسألها أصحاب المحلات قبل ما يبدأوا.
            </p>
          </div>

          <div class="space-y-3">
            @for (item of faqItems; track item.q; let idx = $index) {
              <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)]/94 backdrop-blur-[2px] overflow-hidden shadow-sm">
                <button
                  type="button"
                  (click)="toggleFaq(idx)"
                  class="w-full px-6 py-4 flex items-center justify-between gap-4 text-right font-bold text-base text-[var(--text-primary)] hover:bg-[var(--surface-muted)]/50 transition cursor-pointer"
                >
                  <span>{{ item.q }}</span>
                  <span
                    class="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-extrabold transition"
                    [ngClass]="openFaqIndex() === idx ? 'bg-[#6AA6DA] text-[#000000]' : 'bg-[var(--surface-muted)] text-[var(--text-primary)]'"
                  >
                    {{ openFaqIndex() === idx ? '−' : '+' }}
                  </span>
                </button>
                @if (openFaqIndex() === idx) {
                  <div class="px-6 pb-5 pt-1 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-color)]/60">
                    {{ item.a }}
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </section>

      <!-- ================= 4. PLANS & PRICING (#plans) — Full on Desktop, Collapsible Features on Mobile ================= -->
      @if (plans().length > 0) {
        <section id="plans" class="relative overflow-hidden py-12 sm:py-20 lg:py-24 bg-[var(--surface-mist)]/25 border-t border-[var(--border-color)]/70">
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

                    <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">{{ plan.descriptionAr }}</p>

                    <div class="grid grid-cols-3 gap-2 text-center text-xs">
                      <div class="rounded-xl bg-[var(--surface-muted)] p-2">فروع<div class="font-bold text-sm mt-0.5">{{ plan.maxBranches }}</div></div>
                      <div class="rounded-xl bg-[var(--surface-muted)] p-2">مستخدمين<div class="font-bold text-sm mt-0.5">{{ plan.maxUsers }}</div></div>
                      <div class="rounded-xl bg-[var(--surface-muted)] p-2">أجهزة<div class="font-bold text-sm mt-0.5">{{ plan.maxDevices }}</div></div>
                    </div>

                    @if (plan.features.length > 0) {
                      <button
                        type="button"
                        (click)="togglePlanFeatures(plan.id)"
                        class="md:hidden w-full py-2 px-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]/60 flex items-center justify-between text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
                      >
                        <span>{{ isPlanExpanded(plan.id) ? 'إخفاء مميزات الباقة' : 'عرض مميزات الباقة (' + plan.features.length + ')' }}</span>
                        <span>{{ isPlanExpanded(plan.id) ? '−' : '+' }}</span>
                      </button>

                      <ul
                        class="space-y-2 text-xs md:text-sm text-[var(--text-secondary)] pt-1"
                        [ngClass]="isPlanExpanded(plan.id) ? 'block' : 'hidden md:block'"
                      >
                        @for (f of plan.features; track f) {
                          <li class="flex items-start gap-2">
                            <span class="font-bold" [ngClass]="session.theme() === 'dark' ? 'text-[#6AA6DA]' : 'text-[#2B6CA3]'">✓</span>
                            <span>{{ f }}</span>
                          </li>
                        }
                      </ul>
                    }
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
                    } @else if (lnk.url.startsWith('#')) {
                      <a [href]="lnk.url" (click)="scrollToSection($event, lnk.url.slice(1))" class="hover:text-[#6AA6DA] transition">{{ lnk.label }}</a>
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
  readonly activeSection = signal<'hero' | 'about' | 'services' | 'features' | 'how-it-works' | 'faq' | 'plans' | 'footer'>('hero');

  readonly aboutHighlights = ABOUT_HIGHLIGHTS;
  readonly verticalDetails = VERTICAL_FEATURE_DETAILS;
  readonly howItWorks = HOW_IT_WORKS_STEPS;
  readonly faqItems = FAQ_ITEMS;

  readonly drawerOpen = signal(false);
  readonly selectedFeatureKey = signal<string>('GeneralCashier');
  readonly openAboutIndex = signal<number | null>(null);
  readonly openServiceKey = signal<string | null>('GeneralCashier');
  readonly openFeatureCardIndex = signal<number | null>(null);
  readonly openStepIndex = signal<number | null>(null);
  readonly openFaqIndex = signal<number | null>(null);
  readonly expandedPlanIds = signal<string[]>([]);

  activeFeatureDetail(): VerticalFeatureDetail | undefined {
    return this.verticalDetails.find((v) => v.key === this.selectedFeatureKey()) ?? this.verticalDetails[0];
  }

  selectVerticalTab(key: string): void {
    this.selectedFeatureKey.set(key);
    this.openFeatureCardIndex.set(null);
  }

  toggleAbout(idx: number): void {
    this.openAboutIndex.set(this.openAboutIndex() === idx ? null : idx);
  }

  toggleServiceCard(key: string): void {
    this.openServiceKey.set(this.openServiceKey() === key ? null : key);
  }

  toggleFeatureCard(idx: number): void {
    this.openFeatureCardIndex.set(this.openFeatureCardIndex() === idx ? null : idx);
  }

  toggleStep(idx: number): void {
    this.openStepIndex.set(this.openStepIndex() === idx ? null : idx);
  }

  toggleFaq(idx: number): void {
    this.openFaqIndex.set(this.openFaqIndex() === idx ? null : idx);
  }

  isPlanExpanded(id: string): boolean {
    return this.expandedPlanIds().includes(id);
  }

  togglePlanFeatures(id: string): void {
    const current = this.expandedPlanIds();
    this.expandedPlanIds.set(
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  }

  scrollFromDrawer(event: Event, sectionId: string): void {
    this.drawerOpen.set(false);
    this.scrollToSection(event, sectionId);
  }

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

  private scrollRafId: number | null = null;
  private isProgrammaticScroll = false;

  @HostListener('window:wheel')
  @HostListener('window:touchstart')
  cancelAutoScroll(): void {
    if (this.scrollRafId !== null) {
      cancelAnimationFrame(this.scrollRafId);
      this.scrollRafId = null;
      this.isProgrammaticScroll = false;
    }
  }

  @HostListener('window:scroll')
  onScroll(): void {
    const y = window.scrollY;
    this.isScrolled.set(y > 40);

    if (this.isProgrammaticScroll) return;

    const nearBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 60;
    if (nearBottom) {
      this.activeSection.set('footer');
      return;
    }

    const probe = y + 140;
    const ids: Array<'footer' | 'plans' | 'faq' | 'how-it-works' | 'features' | 'services' | 'about' | 'hero'> = [
      'footer',
      'plans',
      'faq',
      'how-it-works',
      'features',
      'services',
      'about',
      'hero',
    ];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= probe) {
        this.activeSection.set(id);
        break;
      }
    }
  }

  scrollToSection(event: Event, sectionId: string): void {
    const el = document.getElementById(sectionId);
    if (!el) return;
    event.preventDefault();

    this.cancelAutoScroll();

    const validSections = ['hero', 'about', 'services', 'features', 'how-it-works', 'faq', 'plans', 'footer'] as const;
    if ((validSections as readonly string[]).includes(sectionId)) {
      this.activeSection.set(sectionId as (typeof validSections)[number]);
    }

    const header = document.querySelector('header nav');
    const navOffset = sectionId === 'hero'
      ? 0
      : Math.ceil((header?.getBoundingClientRect().bottom ?? 88) + 6);

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const rawTarget = sectionId === 'hero' ? 0 : el.getBoundingClientRect().top + window.scrollY - navOffset;
    const targetY = Math.min(maxScroll, Math.max(0, rawTarget));
    const startY = window.scrollY;
    const distance = targetY - startY;

    if (Math.abs(distance) < 2) {
      return;
    }

    const duration = Math.min(800, Math.max(480, Math.abs(distance) * 0.35));
    const startTime = performance.now();
    this.isProgrammaticScroll = true;

    const easeInOutCubic = (t: number): number =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const step = (now: number): void => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      window.scrollTo({ top: startY + distance * easeInOutCubic(progress), behavior: 'instant' as ScrollBehavior });
      if (progress < 1) {
        this.scrollRafId = requestAnimationFrame(step);
      } else {
        this.scrollRafId = null;
        this.isProgrammaticScroll = false;
        this.isScrolled.set(window.scrollY > 40);
      }
    };

    this.scrollRafId = requestAnimationFrame(step);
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
