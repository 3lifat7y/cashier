import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  AdminApiService,
  AdminOverview,
  AdminUserCard,
  AdminUserListItem,
  BusinessTypeConfig,
  GeneralSettings,
  PaymentMethodConfig,
  SubscriptionPayment,
  SubscriptionPlan,
} from '../../core/services/admin-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';

type AdminTab = 'dashboard' | 'requests' | 'users' | 'plans' | 'payments' | 'settings';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]" dir="rtl">
      <!-- Top Header -->
      <header class="sticky top-0 z-30 border-b border-[var(--border-color)] bg-[var(--surface-card)]">
        <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center font-black text-lg">
              C
            </span>
            <div class="leading-tight">
              <div class="font-bold text-base">لوحة مدير المنصة — cashier</div>
              <div class="text-xs text-[var(--text-muted)]">إدارة العملاء، الباقات، الاشتراكات، طرق الدفع والإعدادات</div>
            </div>
          </div>

          <div class="flex items-center gap-2 text-xs">
            <a routerLink="/" class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] hover:bg-[var(--surface-hover)]">
              الصفحة الرئيسية
            </a>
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
              خروج
            </button>
          </div>
        </div>

        <!-- Tabs Bar -->
        <div class="max-w-7xl mx-auto px-4 flex items-center gap-1.5 overflow-x-auto pb-2.5 text-xs">
          @for (tab of tabs; track tab.key) {
            <button
              type="button"
              (click)="switchTab(tab.key)"
              class="whitespace-nowrap px-4 py-2 rounded-xl font-semibold border transition"
              [class.bg-[var(--accent)]]="activeTab() === tab.key"
              [class.text-[var(--accent-text)]]="activeTab() === tab.key"
              [class.border-[var(--accent)]]="activeTab() === tab.key"
              [class.bg-[var(--surface-muted)]]="activeTab() !== tab.key"
              [class.text-[var(--text-secondary)]]="activeTab() !== tab.key"
              [class.border-[var(--border-color)]]="activeTab() !== tab.key"
            >
              {{ tab.label }}
              @if (tab.key === 'requests' && (overview()?.pendingPaymentsCount ?? 0) > 0) {
                <span class="mr-1.5 px-1.5 py-0.5 rounded-full bg-[var(--accent-pear)] text-[#000000] text-[11px] font-bold">
                  {{ overview()?.pendingPaymentsCount }}
                </span>
              }
            </button>
          }
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-4 py-6 space-y-6">
        @if (notice()) {
          <div class="rounded-xl border border-[var(--accent)] bg-[var(--accent-pear)]/60 text-[#000000] px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
            <span>{{ notice() }}</span>
            <button type="button" (click)="notice.set(null)" class="text-xs underline">إغلاق</button>
          </div>
        }

        @if (error()) {
          <div class="rounded-xl border border-[var(--status-danger)] bg-[#FEE2E2] text-[#7F1D1D] px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
            <span>{{ error() }}</span>
            <button type="button" (click)="error.set(null)" class="text-xs underline">إغلاق</button>
          </div>
        }

        <!-- ================= 1. DASHBOARD ================= -->
        @if (activeTab() === 'dashboard' && overview(); as ov) {
          <section class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-1">
              <div class="text-xs text-[var(--text-muted)]">إجمالي العملاء</div>
              <div class="text-3xl font-black">{{ ov.totalUsers }}</div>
              <div class="text-xs text-[var(--text-secondary)]">{{ ov.totalStores }} متجر مسجل</div>
            </div>

            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-1">
              <div class="text-xs text-[var(--text-muted)]">الاشتراكات الفعالة</div>
              <div class="text-3xl font-black text-[var(--status-success)]">{{ ov.activeSubscriptions }}</div>
              <div class="text-xs text-[var(--text-secondary)]">تجربة: {{ ov.trialSubscriptions }} • سماح: {{ ov.gracePeriodSubscriptions }}</div>
            </div>

            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-1">
              <div class="text-xs text-[var(--text-muted)]">المنتهية والموقوفة</div>
              <div class="text-3xl font-black text-[var(--status-danger)]">{{ ov.expiredSubscriptions + ov.suspendedSubscriptions }}</div>
              <div class="text-xs text-[var(--text-secondary)]">منتهية: {{ ov.expiredSubscriptions }} • موقوفة: {{ ov.suspendedSubscriptions }}</div>
            </div>

            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--accent-pear)] text-[#000000] p-5 space-y-1">
              <div class="text-xs font-semibold">إجمالي الإيرادات</div>
              <div class="text-3xl font-black">{{ ov.totalRevenue | number:'1.0-2' }} <span class="text-xs font-bold">{{ ov.currency }}</span></div>
              <div class="text-xs">هذا الشهر: {{ ov.monthlyRevenue | number:'1.0-2' }} {{ ov.currency }}</div>
            </div>
          </section>

          <section class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 flex items-center justify-between gap-4">
              <div>
                <div class="font-bold text-sm">طلبات الدفع اليدوي المعلّقة</div>
                <div class="text-xs text-[var(--text-muted)] mt-1">تحويلات تحتاج مراجعة والموافقة أو الرفض</div>
              </div>
              <button
                type="button"
                (click)="switchTab('requests')"
                class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold"
              >
                طلبات الاشتراك ({{ ov.pendingPaymentsCount }})
              </button>
            </div>

            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 flex items-center justify-between gap-4">
              <div>
                <div class="font-bold text-sm">إدارة العملاء وكروت الاشتراك</div>
                <div class="text-xs text-[var(--text-muted)] mt-1">بحث، إضافة، تعديل، تغيير أو تمديد الباقة أو الإيقاف</div>
              </div>
              <button
                type="button"
                (click)="switchTab('users')"
                class="px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs font-bold"
              >
                فتح قائمة العملاء
              </button>
            </div>
          </section>
        }

        <!-- ================= 2. USERS + 3. USER CARD ================= -->
        @if (activeTab() === 'users') {
          <section class="space-y-4">
            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-4 flex flex-wrap items-center justify-between gap-3">
              <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <input
                  type="text"
                  [(ngModel)]="userSearch"
                  (keyup.enter)="loadUsers()"
                  placeholder="بحث بالاسم أو الهاتف أو اسم المتجر..."
                  class="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs"
                />
                <select
                  [(ngModel)]="userStatusFilter"
                  (change)="loadUsers()"
                  class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs"
                >
                  <option value="">كل الحالات</option>
                  <option value="Trial">تجريبي</option>
                  <option value="Active">فعال</option>
                  <option value="GracePeriod">فترة سماح</option>
                  <option value="Expired">منتهي</option>
                  <option value="Suspended">موقوف</option>
                </select>
                <button
                  type="button"
                  (click)="loadUsers()"
                  class="px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs font-semibold"
                >
                  بحث
                </button>
              </div>
              <button
                type="button"
                (click)="openNewUserModal()"
                class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold"
              >
                + إضافة مستخدم / متجر
              </button>
            </div>

            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] overflow-x-auto">
              <table class="w-full text-xs text-right min-w-[760px]">
                <thead>
                  <tr class="border-b border-[var(--border-color)] bg-[var(--surface-mist)]">
                    <th class="p-3">المستخدم / المتجر</th>
                    <th class="p-3">الهاتف</th>
                    <th class="p-3">الصلاحية</th>
                    <th class="p-3">النشاط</th>
                    <th class="p-3">الباقة والحالة</th>
                    <th class="p-3">تاريخ الانتهاء</th>
                    <th class="p-3">الأجهزة</th>
                    <th class="p-3">المدفوع</th>
                    <th class="p-3">إجراءات</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[var(--border-color)]">
                  @for (u of users(); track u.userId) {
                    <tr class="hover:bg-[var(--surface-muted)]/60">
                      <td class="p-3">
                        <div class="font-bold">{{ u.storeName }}</div>
                        <div class="text-[var(--text-muted)]">{{ u.fullName }}</div>
                      </td>
                      <td class="p-3 font-mono">{{ u.phoneNumber }}</td>
                      <td class="p-3">{{ u.role }}</td>
                      <td class="p-3">{{ u.businessType }}</td>
                      <td class="p-3">
                        <div class="font-semibold">{{ u.planNameAr || '—' }}</div>
                        <span class="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold" [ngClass]="statusBadgeClass(u.subscriptionStatus)">
                          {{ statusLabel(u.subscriptionStatus) }}
                        </span>
                      </td>
                      <td class="p-3 font-mono">{{ u.expiresAtUtc ? (u.expiresAtUtc | date:'yyyy-MM-dd') : '—' }}</td>
                      <td class="p-3">{{ u.devicesCount }}</td>
                      <td class="p-3 font-mono font-semibold">{{ u.totalPaid | number:'1.0-2' }}</td>
                      <td class="p-3">
                        <div class="flex items-center gap-1.5">
                          <button
                            type="button"
                            (click)="openUserCard(u.userId)"
                            class="px-2.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] font-bold"
                          >
                            الكارت
                          </button>
                          <button
                            type="button"
                            (click)="openEditUserModal(u)"
                            class="px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)]"
                          >
                            تعديل
                          </button>
                          <button
                            type="button"
                            (click)="deleteUser(u)"
                            class="px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[#FEE2E2] text-[#7F1D1D]"
                          >
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="9" class="p-8 text-center text-[var(--text-muted)]">لا يوجد مستخدمون مطابقون للبحث.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        <!-- ================= 4. PLANS ================= -->
        @if (activeTab() === 'plans') {
          <section class="space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="font-bold text-lg">الباقات والأسعار والحدود</h2>
              <button
                type="button"
                (click)="openPlanModal(null)"
                class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold"
              >
                + إضافة باقة جديدة
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              @for (p of plans(); track p.id) {
                <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 flex flex-col justify-between gap-4" [class.opacity-60]="p.isHidden || !p.isActive">
                  <div class="space-y-2.5">
                    <div class="flex items-start justify-between gap-2">
                      <div>
                        <div class="font-bold text-base">{{ p.nameAr }}</div>
                        <div class="text-[11px] font-mono text-[var(--text-muted)]">{{ p.code }}</div>
                      </div>
                      <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold" [class.bg-[var(--accent-pear)]]="!p.isHidden && p.isActive" [class.text-[#000000]]="!p.isHidden && p.isActive" [class.bg-[var(--surface-mist)]]="p.isHidden || !p.isActive">
                        {{ p.isHidden ? 'مخفية' : (p.isActive ? 'ظاهرة' : 'موقوفة') }}
                      </span>
                    </div>

                    <div class="text-2xl font-black">
                      {{ p.price | number:'1.0-2' }} <span class="text-xs font-semibold">{{ p.currency }}</span>
                      <span class="text-xs font-normal text-[var(--text-muted)]">/ {{ p.durationDays }} يوم</span>
                    </div>

                    <p class="text-xs text-[var(--text-secondary)]">{{ p.descriptionAr }}</p>

                    <div class="grid grid-cols-3 gap-1.5 text-[11px] text-center">
                      <div class="rounded-lg bg-[var(--surface-muted)] p-1.5">فروع: <strong>{{ p.maxBranches }}</strong></div>
                      <div class="rounded-lg bg-[var(--surface-muted)] p-1.5">مستخدمين: <strong>{{ p.maxUsers }}</strong></div>
                      <div class="rounded-lg bg-[var(--surface-muted)] p-1.5">أجهزة: <strong>{{ p.maxDevices }}</strong></div>
                    </div>

                    <ul class="space-y-1 text-xs text-[var(--text-secondary)]">
                      @for (f of p.features; track f) {
                        <li>✓ {{ f }}</li>
                      }
                    </ul>

                    @if (p.termsAr) {
                      <div class="text-[11px] text-[var(--text-muted)] border-t border-[var(--border-color)] pt-2">
                        الشروط: {{ p.termsAr }}
                      </div>
                    }
                  </div>

                  <div class="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      (click)="openPlanModal(p)"
                      class="flex-1 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] font-semibold"
                    >
                      تعديل
                    </button>
                    <button
                      type="button"
                      (click)="togglePlanVisibility(p)"
                      class="flex-1 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold"
                    >
                      {{ p.isHidden ? 'إظهار' : 'إخفاء' }}
                    </button>
                  </div>
                </div>
              }
            </div>
          </section>
        }

        <!-- ================= 5A. SUBSCRIPTION REQUESTS (طلبات الاشتراك) ================= -->
        @if (activeTab() === 'requests') {
          <section class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="font-bold text-lg">طلبات الاشتراك ومراجعة الإيصالات</h2>
                <p class="text-xs text-[var(--text-muted)]">قبول الإيصال يفعّل الباقة مباشرةً للعميل، والرفض يمنعه من الدخول مع عرض سبب الرفض</p>
              </div>
              <select [(ngModel)]="paymentFilter" (change)="loadPayments()" class="px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] text-xs">
                <option value="Pending">معلّق</option>
                <option value="Approved">مقبول</option>
                <option value="Rejected">مرفوض</option>
                <option value="">الكل</option>
              </select>
            </div>

            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] overflow-x-auto">
              <table class="w-full text-xs text-right min-w-[760px]">
                <thead>
                  <tr class="border-b border-[var(--border-color)] bg-[var(--surface-mist)]">
                    <th class="p-3">المتجر</th>
                    <th class="p-3">الباقة</th>
                    <th class="p-3">المبلغ</th>
                    <th class="p-3">الطريقة / المرجع</th>
                    <th class="p-3">الإيصال</th>
                    <th class="p-3">الحالة</th>
                    <th class="p-3">ملاحظات / قرار</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[var(--border-color)]">
                  @for (pay of payments(); track pay.id) {
                    <tr>
                      <td class="p-3 font-bold">{{ pay.storeName }}</td>
                      <td class="p-3">{{ pay.planNameAr }}</td>
                      <td class="p-3 font-mono font-bold">{{ pay.amount | number:'1.0-2' }} {{ pay.currency }}</td>
                      <td class="p-3">
                        <div>{{ pay.paymentMethodNameAr || pay.flowType }}</div>
                        @if (pay.referenceNumber) {
                          <div class="font-mono text-[var(--text-muted)]">{{ pay.referenceNumber }}</div>
                        }
                      </td>
                      <td class="p-3">
                        @if (pay.hasProof) {
                          <button type="button" (click)="openProof(pay.id)" class="text-[#2B6CA3] underline font-semibold">
                            عرض {{ pay.proofFileName || 'الإيصال' }}
                          </button>
                        } @else {
                          <span class="text-[var(--text-muted)]">بدون ملف</span>
                        }
                      </td>
                      <td class="p-3">
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold" [class.bg-[var(--accent-pear)]]="pay.status === 'Pending'" [class.text-[#000000]]="pay.status === 'Pending'" [class.bg-[#DCFCE7]]="pay.status === 'Approved'" [class.text-[#14532D]]="pay.status === 'Approved'" [class.bg-[#FEE2E2]]="pay.status === 'Rejected'" [class.text-[#7F1D1D]]="pay.status === 'Rejected'">
                          {{ pay.status === 'Pending' ? 'بانتظار الموافقة' : (pay.status === 'Approved' ? 'مقبول' : 'مرفوض') }}
                        </span>
                      </td>
                      <td class="p-3">
                        @if (pay.status === 'Pending') {
                          <div class="flex items-center gap-1.5">
                            <button type="button" (click)="reviewPayment(pay, true)" class="px-2.5 py-1.5 rounded-lg bg-[#16A34A] text-white font-bold">
                              قبول وتفعيل
                            </button>
                            <button type="button" (click)="openRejectModal(pay)" class="px-2.5 py-1.5 rounded-lg bg-[#FEE2E2] text-[#7F1D1D] font-bold">
                              رفض
                            </button>
                          </div>
                        } @else {
                          <div class="text-[var(--text-muted)]">{{ pay.adminNotes || (pay.reviewedAtUtc | date:'yyyy-MM-dd') }}</div>
                        }
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="7" class="p-8 text-center text-[var(--text-muted)]">لا توجد طلبات اشتراك حالياً.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        <!-- ================= 5B. PAYMENT METHODS ================= -->
        @if (activeTab() === 'payments') {
          <section class="space-y-6">
            <!-- Payment Methods -->
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <h2 class="font-bold text-lg">طرق الدفع (تلقائي / يدوي)</h2>
                <button
                  type="button"
                  (click)="openPaymentMethodModal(null)"
                  class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-xs font-bold"
                >
                  + إضافة طريقة دفع
                </button>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                @for (m of paymentMethods(); track m.id) {
                  <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-4 space-y-2.5 text-xs">
                    <div class="flex items-center justify-between gap-2">
                      <div>
                        <span class="font-bold text-sm">{{ m.nameAr }}</span>
                        <span class="mr-2 px-2 py-0.5 rounded-full text-[11px] font-semibold" [class.bg-[var(--accent-pear)]]="m.flowType === 'Manual'" [class.text-[#000000]]="m.flowType === 'Manual'" [class.bg-[var(--accent)]]="m.flowType === 'Automatic'">
                          {{ m.flowType === 'Manual' ? 'يدوي (رفع إثبات)' : 'تلقائي (بوابة دفع)' }}
                        </span>
                      </div>
                      <span class="font-mono text-[var(--text-muted)]">ترتيب: {{ m.sortOrder }}</span>
                    </div>
                    @if (m.instructionsAr) {
                      <p class="text-[var(--text-secondary)] leading-relaxed">{{ m.instructionsAr }}</p>
                    }
                    @if (m.accountInfo || m.gatewayProvider) {
                      <div class="rounded-lg bg-[var(--surface-muted)] px-3 py-1.5 font-mono">
                        {{ m.flowType === 'Manual' ? ('الحساب/الرقم: ' + m.accountInfo) : ('البوابة: ' + m.gatewayProvider) }}
                      </div>
                    }
                    <div class="flex items-center gap-2 pt-1">
                      <button type="button" (click)="openPaymentMethodModal(m)" class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] font-semibold">
                        تعديل
                      </button>
                      <button type="button" (click)="toggleMethodActive(m)" class="px-3 py-1.5 rounded-lg font-bold" [class.bg-[var(--accent)]]="!m.isActive" [class.text-[var(--accent-text)]]="!m.isActive" [class.bg-[#FEE2E2]]="m.isActive" [class.text-[#7F1D1D]]="m.isActive">
                        {{ m.isActive ? 'إيقاف' : 'تفعيل' }}
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Payment Proofs Queue -->
            <div class="space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h2 class="font-bold text-lg">مراجعة طلبات الدفع والتحويلات اليدوية</h2>
                <select [(ngModel)]="paymentFilter" (change)="loadPayments()" class="px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] text-xs">
                  <option value="">الكل</option>
                  <option value="Pending">معلّق</option>
                  <option value="Approved">مقبول</option>
                  <option value="Rejected">مرفوض</option>
                </select>
              </div>

              <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] overflow-x-auto">
                <table class="w-full text-xs text-right min-w-[720px]">
                  <thead>
                    <tr class="border-b border-[var(--border-color)] bg-[var(--surface-mist)]">
                      <th class="p-3">المتجر</th>
                      <th class="p-3">الباقة</th>
                      <th class="p-3">المبلغ</th>
                      <th class="p-3">الطريقة / المرجع</th>
                      <th class="p-3">الإثبات</th>
                      <th class="p-3">الحالة</th>
                      <th class="p-3">مراجعة</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[var(--border-color)]">
                    @for (pay of payments(); track pay.id) {
                      <tr>
                        <td class="p-3 font-bold">{{ pay.storeName }}</td>
                        <td class="p-3">{{ pay.planNameAr }}</td>
                        <td class="p-3 font-mono font-bold">{{ pay.amount | number:'1.0-2' }} {{ pay.currency }}</td>
                        <td class="p-3">
                          <div>{{ pay.paymentMethodNameAr || pay.flowType }}</div>
                          @if (pay.referenceNumber) {
                            <div class="font-mono text-[var(--text-muted)]">{{ pay.referenceNumber }}</div>
                          }
                        </td>
                        <td class="p-3">
                          @if (pay.hasProof) {
                            <button type="button" (click)="openProof(pay.id)" class="text-[#2B6CA3] underline font-semibold">
                              عرض {{ pay.proofFileName || 'الإيصال' }}
                            </button>
                          } @else {
                            <span class="text-[var(--text-muted)]">—</span>
                          }
                        </td>
                        <td class="p-3">
                          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold" [class.bg-[var(--accent-pear)]]="pay.status === 'Pending'" [class.text-[#000000]]="pay.status === 'Pending'" [class.bg-[#DCFCE7]]="pay.status === 'Approved'" [class.text-[#14532D]]="pay.status === 'Approved'" [class.bg-[#FEE2E2]]="pay.status === 'Rejected'" [class.text-[#7F1D1D]]="pay.status === 'Rejected'">
                            {{ pay.status === 'Pending' ? 'معلّق' : (pay.status === 'Approved' ? 'مقبول' : 'مرفوض') }}
                          </span>
                        </td>
                        <td class="p-3">
                          @if (pay.status === 'Pending') {
                            <div class="flex items-center gap-1.5">
                              <button type="button" (click)="reviewPayment(pay, true)" class="px-2.5 py-1.5 rounded-lg bg-[#16A34A] text-white font-bold">
                                موافقة وتفعيل
                              </button>
                              <button type="button" (click)="reviewPayment(pay, false)" class="px-2.5 py-1.5 rounded-lg bg-[#FEE2E2] text-[#7F1D1D] font-bold">
                                رفض
                              </button>
                            </div>
                          } @else {
                            <span class="text-[var(--text-muted)]">{{ pay.reviewedAtUtc ? (pay.reviewedAtUtc | date:'yyyy-MM-dd') : 'تم' }}</span>
                          }
                        </td>
                      </tr>
                    } @empty {
                      <tr><td colspan="7" class="p-8 text-center text-[var(--text-muted)]">لا توجد مدفوعات حالياً.</td></tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        }

        <!-- ================= 7. GENERAL SETTINGS & BUSINESS TYPES ================= -->
        @if (activeTab() === 'settings' && settings(); as st) {
          <section class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-4">
              <h2 class="font-bold text-base">الإعدادات العامة ودورة الاشتراك</h2>
              <div class="grid grid-cols-2 gap-3 text-xs">
                <label class="space-y-1">
                  <span class="text-[var(--text-secondary)]">مدة التجربة المجانية (أيام)</span>
                  <input type="number" [(ngModel)]="st.defaultTrialDays" min="1" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                </label>
                <label class="space-y-1">
                  <span class="text-[var(--text-secondary)]">مدة فترة السماح (أيام)</span>
                  <input type="number" [(ngModel)]="st.defaultGracePeriodDays" min="0" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                </label>
                <label class="space-y-1 col-span-2">
                  <span class="text-[var(--text-secondary)]">اسم المنصة</span>
                  <input type="text" [(ngModel)]="st.platformName" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                </label>
                <label class="space-y-1 col-span-2">
                  <span class="text-[var(--text-secondary)]">العنوان الرئيسي في الهوم بيج</span>
                  <input type="text" [(ngModel)]="st.heroHeadlineAr" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                </label>
                <label class="space-y-1 col-span-2">
                  <span class="text-[var(--text-secondary)]">الوصف الفرعي</span>
                  <textarea rows="2" [(ngModel)]="st.heroSubtitleAr" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]"></textarea>
                </label>
                <label class="space-y-1 col-span-2">
                  <span class="text-[var(--text-secondary)]">عنوان قسم «من نحن»</span>
                  <input type="text" [(ngModel)]="st.aboutTitleAr" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                </label>
                <label class="space-y-1 col-span-2">
                  <span class="text-[var(--text-secondary)]">نص قسم «من نحن وماذا نقدم»</span>
                  <textarea rows="3" [(ngModel)]="st.aboutBodyAr" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]"></textarea>
                </label>
                <label class="space-y-1 col-span-2">
                  <span class="text-[var(--text-secondary)]">الشروط والأحكام</span>
                  <textarea rows="3" [(ngModel)]="st.termsAr" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]"></textarea>
                </label>
                <label class="space-y-1 col-span-2">
                  <span class="text-[var(--text-secondary)]">سياسة الخصوصية</span>
                  <textarea rows="2" [(ngModel)]="st.privacyPolicyAr" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]"></textarea>
                </label>
                <label class="space-y-1">
                  <span class="text-[var(--text-secondary)]">هاتف التواصل</span>
                  <input type="text" [(ngModel)]="st.supportPhone" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                </label>
                <label class="space-y-1">
                  <span class="text-[var(--text-secondary)]">رقم واتساب</span>
                  <input type="text" [(ngModel)]="st.whatsappNumber" placeholder="201000000000" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                </label>
                <label class="space-y-1">
                  <span class="text-[var(--text-secondary)]">بريد الدعم</span>
                  <input type="email" [(ngModel)]="st.supportEmail" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                </label>
                <label class="space-y-1">
                  <span class="text-[var(--text-secondary)]">العنوان في الفوتر</span>
                  <input type="text" [(ngModel)]="st.addressAr" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                </label>
                <label class="space-y-1 col-span-2">
                  <span class="text-[var(--text-secondary)]">نص حقوق الملكية (الفوتر)</span>
                  <input type="text" [(ngModel)]="st.copyrightTextAr" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                </label>
                <div class="col-span-2 space-y-2 pt-2 border-t border-[var(--border-color)]">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-[var(--text-primary)]">روابط الفوتر والصفحات</span>
                    <button type="button" (click)="addFooterLink()" class="px-2.5 py-1 rounded-lg bg-[var(--surface-mist)] font-bold">+ إضافة رابط</button>
                  </div>
                  @for (lnk of (st.footerLinks || []); track $index) {
                    <div class="grid grid-cols-12 gap-2 items-center">
                      <input type="text" [(ngModel)]="lnk.label" placeholder="العنوان" class="col-span-5 px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)]" />
                      <input type="text" [(ngModel)]="lnk.url" placeholder="/login أو #about" class="col-span-5 px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] font-mono" />
                      <button type="button" (click)="removeFooterLink($index)" class="col-span-2 py-1.5 rounded-lg bg-[#FEE2E2] text-[#7F1D1D] font-bold">حذف</button>
                    </div>
                  }
                </div>
              </div>
              <button type="button" (click)="saveSettings()" class="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold text-xs">
                حفظ الإعدادات العامة
              </button>
            </div>

            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-3">
              <h2 class="font-bold text-base">أنواع الأنشطة ومميزات كل نوع</h2>
              <div class="space-y-3">
                @for (bt of businessTypes(); track bt.id) {
                  <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-3.5 space-y-2 text-xs">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-bold">{{ bt.nameAr }} <span class="font-mono text-[var(--text-muted)]">({{ bt.key }})</span></span>
                      <label class="flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" [(ngModel)]="bt.isAvailable" />
                        <span>متاح للعملاء</span>
                      </label>
                    </div>
                    <input type="text" [(ngModel)]="bt.descriptionAr" class="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-card)]" />
                    <div class="flex justify-end">
                      <button type="button" (click)="saveBusinessType(bt)" class="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] font-bold">
                        حفظ النشاط
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>
          </section>
        }
      </main>

      <!-- ================= FULL USER CARD MODAL ================= -->
      @if (selectedCard(); as card) {
        <div class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-6" (click)="selectedCard.set(null)">
          <div class="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 sm:p-6 space-y-5" (click)="$event.stopPropagation()">
            <div class="flex items-start justify-between gap-3 border-b border-[var(--border-color)] pb-4">
              <div>
                <h3 class="text-xl font-bold">{{ card.storeName }}</h3>
                <div class="text-xs text-[var(--text-muted)] mt-0.5">
                  المالك: {{ card.fullName }} • {{ card.phoneNumber }} • النشاط: {{ card.businessType }} • الصلاحية: {{ card.role }}
                </div>
              </div>
              <button type="button" (click)="selectedCard.set(null)" class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs">
                إغلاق
              </button>
            </div>

            <!-- Subscription & Quick Lifecycle Controls -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4 space-y-2">
                <div class="font-bold text-sm">الاشتراك الحالي</div>
                @if (card.currentSubscription; as sub) {
                  <div>الباقة: <strong>{{ sub.planNameAr }}</strong></div>
                  <div>الحالة: <span class="px-2 py-0.5 rounded-full font-semibold" [ngClass]="statusBadgeClass(sub.status)">{{ statusLabel(sub.status) }}</span></div>
                  <div>البداية: <span class="font-mono">{{ sub.startsAtUtc | date:'yyyy-MM-dd' }}</span></div>
                  <div>الانتهاء: <span class="font-mono">{{ sub.expiresAtUtc | date:'yyyy-MM-dd' }}</span> (متبقي {{ sub.daysRemaining }} يوم)</div>
                  @if (sub.graceEndsAtUtc) {
                    <div>نهاية فترة السماح: <span class="font-mono">{{ sub.graceEndsAtUtc | date:'yyyy-MM-dd' }}</span></div>
                  }
                  <div class="pt-1 text-[var(--text-muted)]">الحدود: {{ sub.maxBranches }} فرع • {{ sub.maxUsers }} مستخدم • {{ sub.maxDevices }} جهاز • أوفلاين: {{ sub.allowOfflineSync ? 'نعم' : 'لا' }}</div>
                } @else {
                  <div class="text-[var(--text-muted)]">لا يوجد اشتراك حالي.</div>
                }
              </div>

              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4 space-y-2.5">
                <div class="font-bold text-sm">تغيير / تمديد / إيقاف الباقة</div>
                <select [(ngModel)]="subActionPlanId" class="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface-card)]">
                  @for (p of plans(); track p.id) {
                    <option [ngValue]="p.id">{{ p.nameAr }} — {{ p.price }} {{ p.currency }} ({{ p.durationDays }} يوم)</option>
                  }
                </select>
                <div class="grid grid-cols-2 gap-2">
                  <select [(ngModel)]="subActionType" class="px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface-card)]">
                    <option value="Activate">تفعيل</option>
                    <option value="Renew">تجديد / تمديد</option>
                    <option value="Trial">تجربة مجانية</option>
                    <option value="GracePeriod">فترة سماح</option>
                    <option value="Suspend">إيقاف</option>
                    <option value="Expire">إنهاء</option>
                  </select>
                  <input type="number" [(ngModel)]="subActionDays" placeholder="أيام (اختياري)" class="px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface-card)]" />
                </div>
                <input type="number" [(ngModel)]="subActionAmount" placeholder="المبلغ المدفوع (اختياري)" class="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface-card)]" />
                <button type="button" (click)="applySubscriptionAction(card)" class="w-full py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold">
                  تنفيذ الإجراء على الاشتراك
                </button>
              </div>
            </div>

            <!-- Devices & Payments -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div class="rounded-xl border border-[var(--border-color)] p-4 space-y-2">
                <div class="font-bold text-sm">الأجهزة المسجّلة ({{ card.devices.length }})</div>
                @for (d of card.devices; track d.id) {
                  <div class="rounded-lg bg-[var(--surface-muted)] px-3 py-2 flex items-center justify-between">
                    <div>
                      <span class="font-bold">{{ d.deviceName }}</span>
                      <span class="font-mono text-[var(--text-muted)] mr-1">({{ d.deviceCode }})</span>
                    </div>
                    <span class="text-[var(--text-muted)]">{{ d.lastSyncedAtUtc ? (d.lastSyncedAtUtc | date:'MM-dd HH:mm') : 'لم يزامن بعد' }}</span>
                  </div>
                } @empty {
                  <div class="text-[var(--text-muted)]">لا توجد أجهزة مسجّلة.</div>
                }
              </div>

              <div class="rounded-xl border border-[var(--border-color)] p-4 space-y-2">
                <div class="font-bold text-sm">سجل المدفوعات ({{ card.payments.length }})</div>
                @for (pay of card.payments; track pay.id) {
                  <div class="rounded-lg bg-[var(--surface-muted)] px-3 py-2 flex items-center justify-between">
                    <div>
                      <span class="font-bold">{{ pay.planNameAr }}</span>
                      <span class="font-mono mr-1">{{ pay.amount }} {{ pay.currency }}</span>
                    </div>
                    <span class="text-[11px] font-semibold">{{ pay.status }}</span>
                  </div>
                } @empty {
                  <div class="text-[var(--text-muted)]">لا توجد مدفوعات مسجلة.</div>
                }
              </div>
            </div>
          </div>
        </div>
      }

      <!-- ================= CREATE / EDIT USER MODAL ================= -->
      @if (userModalOpen()) {
        <div class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" (click)="userModalOpen.set(false)">
          <div class="w-full max-w-lg rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-4 text-xs" (click)="$event.stopPropagation()">
            <h3 class="font-bold text-base">{{ editingUserId() ? 'تعديل مستخدم وصلاحياته' : 'إضافة مستخدم ومتجر جديد' }}</h3>
            <div class="grid grid-cols-2 gap-3">
              <input type="text" [(ngModel)]="userForm.fullName" placeholder="الاسم الكامل *" class="col-span-2 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="tel" [(ngModel)]="userForm.phoneNumber" placeholder="رقم الهاتف *" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="email" [(ngModel)]="userForm.email" placeholder="البريد الإلكتروني" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="text" [(ngModel)]="userForm.storeName" placeholder="اسم المتجر *" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <select [(ngModel)]="userForm.role" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]">
                <option value="TenantOwner">مالك متجر (TenantOwner)</option>
                <option value="TenantAdmin">مشرف متجر (TenantAdmin)</option>
                <option value="Cashier">كاشير (Cashier)</option>
                <option value="SuperAdmin">مدير منصة (SuperAdmin)</option>
              </select>
              <input type="password" [(ngModel)]="userForm.password" [placeholder]="editingUserId() ? 'كلمة مرور جديدة (اختياري)' : 'كلمة المرور *'" class="col-span-2 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              @if (editingUserId()) {
                <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="userForm.isActive" /> المستخدم فعّال</label>
                <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="userForm.isTenantActive" /> المتجر فعّال</label>
              }
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="userModalOpen.set(false)" class="px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]">إلغاء</button>
              <button type="button" (click)="saveUser()" class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold">حفظ</button>
            </div>
          </div>
        </div>
      }

      <!-- ================= PLAN MODAL ================= -->
      @if (planModalOpen()) {
        <div class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" (click)="planModalOpen.set(false)">
          <div class="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-3 text-xs" (click)="$event.stopPropagation()">
            <h3 class="font-bold text-base">{{ editingPlanId() ? 'تعديل باقة' : 'إضافة باقة جديدة' }}</h3>
            <div class="grid grid-cols-2 gap-3">
              <input type="text" [(ngModel)]="planForm.code" placeholder="كود الباقة (Pro)" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="text" [(ngModel)]="planForm.nameAr" placeholder="اسم الباقة *" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="number" [(ngModel)]="planForm.price" placeholder="السعر" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="text" [(ngModel)]="planForm.currency" placeholder="العملة (EGP)" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="number" [(ngModel)]="planForm.durationDays" placeholder="المدة بالأيام" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="number" [(ngModel)]="planForm.sortOrder" placeholder="الترتيب" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="number" [(ngModel)]="planForm.maxBranches" placeholder="حد الفروع" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="number" [(ngModel)]="planForm.maxUsers" placeholder="حد المستخدمين" class="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <input type="number" [(ngModel)]="planForm.maxDevices" placeholder="حد الأجهزة" class="col-span-2 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <textarea rows="2" [(ngModel)]="planForm.descriptionAr" placeholder="وصف الباقة" class="col-span-2 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]"></textarea>
              <textarea rows="3" [(ngModel)]="planForm.featuresText" placeholder="المميزات (ميزة في كل سطر)" class="col-span-2 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]"></textarea>
              <input type="text" [(ngModel)]="planForm.termsAr" placeholder="الشروط" class="col-span-2 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="planForm.allowOfflineSync" /> دعم أوفلاين + مزامنة</label>
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="planForm.isTrialPlan" /> باقة تجريبية</label>
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="planForm.isActive" /> مفعّلة</label>
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="planForm.isHidden" /> مخفية</label>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="planModalOpen.set(false)" class="px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]">إلغاء</button>
              <button type="button" (click)="savePlan()" class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold">حفظ الباقة</button>
            </div>
          </div>
        </div>
      }

      <!-- ================= PAYMENT METHOD MODAL ================= -->
      @if (methodModalOpen()) {
        <div class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" (click)="methodModalOpen.set(false)">
          <div class="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-3 text-xs" (click)="$event.stopPropagation()">
            <h3 class="font-bold text-base">{{ editingMethodId() ? 'تعديل طريقة دفع' : 'إضافة طريقة دفع جديدة' }}</h3>
            <input type="text" [(ngModel)]="methodForm.code" placeholder="كود الطريقة (instapay)" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
            <input type="text" [(ngModel)]="methodForm.nameAr" placeholder="الاسم *" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
            <select [(ngModel)]="methodForm.flowType" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]">
              <option value="Manual">يدوي (العميل يرفع إثبات التحويل والأدمن يراجع)</option>
              <option value="Automatic">تلقائي (بوابة دفع)</option>
            </select>
            <input type="text" [(ngModel)]="methodForm.accountInfo" placeholder="رقم/حساب التحويل (للطريقة اليدوية)" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
            <input type="text" [(ngModel)]="methodForm.gatewayProvider" placeholder="مزوّد البوابة (مثلاً Paymob)" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
            <textarea rows="2" [(ngModel)]="methodForm.instructionsAr" placeholder="تعليمات الدفع للعميل" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]"></textarea>
            <div class="flex items-center justify-between gap-2">
              <input type="number" [(ngModel)]="methodForm.sortOrder" placeholder="الترتيب" class="w-28 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]" />
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="methodForm.isActive" /> مفعّلة</label>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="methodModalOpen.set(false)" class="px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]">إلغاء</button>
              <button type="button" (click)="savePaymentMethod()" class="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold">حفظ</button>
            </div>
          </div>
        </div>
      }

      <!-- ================= REJECT RECEIPT MODAL ================= -->
      @if (rejectingPayment(); as rp) {
        <div class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" (click)="rejectingPayment.set(null)">
          <div class="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-3 text-xs" (click)="$event.stopPropagation()">
            <h3 class="font-bold text-base text-[#7F1D1D]">رفض إيصال «{{ rp.storeName }}»</h3>
            <p class="text-[var(--text-secondary)]">اكتب سبب الرفض ليظهر للعميل عند تسجيل الدخول:</p>
            <textarea rows="3" [(ngModel)]="rejectReason" placeholder="مثال: صورة الإيصال غير واضحة أو المبلغ غير مطابق" class="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]"></textarea>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="rejectingPayment.set(null)" class="px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)]">إلغاء</button>
              <button type="button" (click)="confirmReject()" class="px-4 py-2 rounded-xl bg-[#DC2626] text-white font-bold">تأكيد الرفض</button>
            </div>
          </div>
        </div>
      }

      <!-- ================= PROOF PREVIEW MODAL ================= -->
      @if (proofPreviewUrl(); as pUrl) {
        <div class="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" (click)="closeProofPreview()">
          <div class="w-full max-w-3xl max-h-[90vh] overflow-auto rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-4 space-y-3" (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between">
              <span class="font-bold text-sm">معاينة إيصال التحويل</span>
              <button type="button" (click)="closeProofPreview()" class="px-3 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs">إغلاق</button>
            </div>
            @if (proofIsPdf()) {
              <iframe [src]="pUrl" class="w-full h-[70vh] rounded-xl border border-[var(--border-color)]"></iframe>
            } @else {
              <img [src]="pUrl" alt="إيصال التحويل" class="max-w-full max-h-[75vh] mx-auto rounded-xl border border-[var(--border-color)]" />
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly router = inject(Router);
  readonly session = inject(PlatformSessionService);

  readonly tabs: Array<{ key: AdminTab; label: string }> = [
    { key: 'dashboard', label: 'لوحة التحكم' },
    { key: 'requests', label: 'طلبات الاشتراك' },
    { key: 'users', label: 'المستخدمين والمتاجر' },
    { key: 'plans', label: 'الباقات والأسعار' },
    { key: 'payments', label: 'طرق الدفع' },
    { key: 'settings', label: 'الإعدادات العامة' },
  ];

  readonly activeTab = signal<AdminTab>('dashboard');
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly overview = signal<AdminOverview | null>(null);
  readonly users = signal<AdminUserListItem[]>([]);
  readonly plans = signal<SubscriptionPlan[]>([]);
  readonly paymentMethods = signal<PaymentMethodConfig[]>([]);
  readonly payments = signal<SubscriptionPayment[]>([]);
  readonly settings = signal<GeneralSettings | null>(null);
  readonly businessTypes = signal<BusinessTypeConfig[]>([]);
  readonly selectedCard = signal<AdminUserCard | null>(null);

  userSearch = '';
  userStatusFilter = '';
  paymentFilter = 'Pending';

  subActionPlanId = '';
  subActionType = 'Activate';
  subActionDays: number | null = null;
  subActionAmount: number | null = null;

  readonly userModalOpen = signal(false);
  readonly editingUserId = signal<string | null>(null);
  userForm = { fullName: '', phoneNumber: '', email: '', storeName: '', role: 'TenantOwner', password: '', isActive: true, isTenantActive: true, businessType: 'GeneralCashier' };

  readonly planModalOpen = signal(false);
  readonly editingPlanId = signal<string | null>(null);
  planForm = { code: '', nameAr: '', descriptionAr: '', price: 0, currency: 'EGP', durationDays: 30, termsAr: '', featuresText: '', maxBranches: 1, maxUsers: 3, maxDevices: 1, allowOfflineSync: false, isActive: true, isHidden: false, isTrialPlan: false, sortOrder: 1 };

  readonly methodModalOpen = signal(false);
  readonly editingMethodId = signal<string | null>(null);
  methodForm = { code: '', nameAr: '', flowType: 'Manual' as 'Manual' | 'Automatic', instructionsAr: '', gatewayProvider: '', accountInfo: '', sortOrder: 1, isActive: true };

  readonly rejectingPayment = signal<SubscriptionPayment | null>(null);
  rejectReason = '';
  readonly proofPreviewUrl = signal<string | null>(null);
  readonly proofIsPdf = signal(false);

  ngOnInit(): void {
    this.session.applyDocumentTitle('إدارة المنصة');
    this.loadOverview();
    this.loadPlans();
  }

  switchTab(tab: AdminTab): void {
    this.activeTab.set(tab);
    this.error.set(null);
    if (tab === 'dashboard') this.loadOverview();
    if (tab === 'requests') this.loadPayments();
    if (tab === 'users') { this.loadUsers(); this.loadPlans(); }
    if (tab === 'plans') this.loadPlans();
    if (tab === 'payments') { this.loadPaymentMethods(); this.loadPayments(); }
    if (tab === 'settings') { this.loadSettings(); this.loadBusinessTypes(); }
  }

  loadOverview(): void {
    this.api.getOverview().subscribe({ next: (d) => this.overview.set(d), error: (e) => this.showErr(e) });
  }

  loadUsers(): void {
    this.api.getUsers(this.userSearch, this.userStatusFilter).subscribe({ next: (d) => this.users.set(d), error: (e) => this.showErr(e) });
  }

  loadPlans(): void {
    this.api.getAllPlans().subscribe({
      next: (d) => {
        this.plans.set(d);
        if (!this.subActionPlanId && d.length) this.subActionPlanId = d[0].id;
      },
      error: (e) => this.showErr(e),
    });
  }

  loadPaymentMethods(): void {
    this.api.getAllPaymentMethods().subscribe({ next: (d) => this.paymentMethods.set(d), error: (e) => this.showErr(e) });
  }

  loadPayments(): void {
    this.api.getPayments(this.paymentFilter).subscribe({ next: (d) => this.payments.set(d), error: (e) => this.showErr(e) });
  }

  loadSettings(): void {
    this.api.getSettings().subscribe({ next: (d) => this.settings.set(d), error: (e) => this.showErr(e) });
  }

  loadBusinessTypes(): void {
    this.api.getBusinessTypes().subscribe({ next: (d) => this.businessTypes.set(d), error: (e) => this.showErr(e) });
  }

  openUserCard(userId: string): void {
    this.api.getUserCard(userId).subscribe({
      next: (card) => {
        this.selectedCard.set(card);
        this.subActionPlanId = card.currentSubscription?.planId ?? this.plans()[0]?.id ?? '';
        this.subActionDays = null;
        this.subActionAmount = null;
      },
      error: (e) => this.showErr(e),
    });
  }

  applySubscriptionAction(card: AdminUserCard): void {
    this.api.manageSubscription(card.tenantId, {
      planId: this.subActionPlanId,
      action: this.subActionType,
      durationDays: this.subActionDays,
      amountPaid: this.subActionAmount,
      notes: 'إجراء من كارت المستخدم',
    }).subscribe({
      next: () => {
        this.notice.set('تم تحديث حالة الاشتراك بنجاح.');
        this.openUserCard(card.userId);
        this.loadUsers();
        this.loadOverview();
      },
      error: (e) => this.showErr(e),
    });
  }

  openNewUserModal(): void {
    this.editingUserId.set(null);
    this.userForm = { fullName: '', phoneNumber: '', email: '', storeName: '', role: 'TenantOwner', password: '', isActive: true, isTenantActive: true, businessType: 'GeneralCashier' };
    this.userModalOpen.set(true);
  }

  openEditUserModal(u: AdminUserListItem): void {
    this.editingUserId.set(u.userId);
    this.userForm = { fullName: u.fullName, phoneNumber: u.phoneNumber, email: u.email ?? '', storeName: u.storeName, role: u.role, password: '', isActive: u.isUserActive, isTenantActive: u.isTenantActive, businessType: u.businessType };
    this.userModalOpen.set(true);
  }

  saveUser(): void {
    const id = this.editingUserId();
    const obs = id
      ? this.api.updateUser(id, { ...this.userForm, newPassword: this.userForm.password || null })
      : this.api.createUser({ ...this.userForm });

    obs.subscribe({
      next: () => {
        this.userModalOpen.set(false);
        this.notice.set(id ? 'تم تعديل بيانات المستخدم.' : 'تم إنشاء المستخدم والمتجر بنجاح.');
        this.loadUsers();
        this.loadOverview();
      },
      error: (e) => this.showErr(e),
    });
  }

  deleteUser(u: AdminUserListItem): void {
    if (!confirm(`هل تريد حذف "${u.storeName}" (${u.fullName})؟`)) return;
    this.api.deleteUser(u.userId).subscribe({
      next: () => {
        this.notice.set('تم حذف المستخدم.');
        this.loadUsers();
        this.loadOverview();
      },
      error: (e) => this.showErr(e),
    });
  }

  openPlanModal(p: SubscriptionPlan | null): void {
    this.editingPlanId.set(p?.id ?? null);
    this.planForm = p
      ? { code: p.code, nameAr: p.nameAr, descriptionAr: p.descriptionAr, price: p.price, currency: p.currency, durationDays: p.durationDays, termsAr: p.termsAr ?? '', featuresText: p.features.join('\n'), maxBranches: p.maxBranches, maxUsers: p.maxUsers, maxDevices: p.maxDevices, allowOfflineSync: p.allowOfflineSync, isActive: p.isActive, isHidden: p.isHidden, isTrialPlan: p.isTrialPlan, sortOrder: p.sortOrder }
      : { code: '', nameAr: '', descriptionAr: '', price: 0, currency: 'EGP', durationDays: 30, termsAr: '', featuresText: '', maxBranches: 1, maxUsers: 3, maxDevices: 1, allowOfflineSync: false, isActive: true, isHidden: false, isTrialPlan: false, sortOrder: this.plans().length + 1 };
    this.planModalOpen.set(true);
  }

  savePlan(): void {
    const payload = {
      ...this.planForm,
      features: this.planForm.featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    const id = this.editingPlanId();
    const obs = id ? this.api.updatePlan(id, payload) : this.api.createPlan(payload);
    obs.subscribe({
      next: () => {
        this.planModalOpen.set(false);
        this.notice.set('تم حفظ الباقة بنجاح.');
        this.loadPlans();
      },
      error: (e) => this.showErr(e),
    });
  }

  togglePlanVisibility(p: SubscriptionPlan): void {
    this.api.updatePlan(p.id, { ...p, isHidden: !p.isHidden }).subscribe({
      next: () => { this.notice.set('تم تحديث ظهور الباقة.'); this.loadPlans(); },
      error: (e) => this.showErr(e),
    });
  }

  openPaymentMethodModal(m: PaymentMethodConfig | null): void {
    this.editingMethodId.set(m?.id ?? null);
    this.methodForm = m
      ? { code: m.code, nameAr: m.nameAr, flowType: m.flowType, instructionsAr: m.instructionsAr ?? '', gatewayProvider: m.gatewayProvider ?? '', accountInfo: m.accountInfo ?? '', sortOrder: m.sortOrder, isActive: m.isActive }
      : { code: '', nameAr: '', flowType: 'Manual', instructionsAr: '', gatewayProvider: '', accountInfo: '', sortOrder: this.paymentMethods().length + 1, isActive: true };
    this.methodModalOpen.set(true);
  }

  savePaymentMethod(): void {
    const id = this.editingMethodId();
    const obs = id ? this.api.updatePaymentMethod(id, this.methodForm) : this.api.createPaymentMethod(this.methodForm);
    obs.subscribe({
      next: () => { this.methodModalOpen.set(false); this.notice.set('تم حفظ طريقة الدفع.'); this.loadPaymentMethods(); },
      error: (e) => this.showErr(e),
    });
  }

  toggleMethodActive(m: PaymentMethodConfig): void {
    this.api.updatePaymentMethod(m.id, { ...m, isActive: !m.isActive }).subscribe({
      next: () => { this.notice.set('تم تحديث حالة طريقة الدفع.'); this.loadPaymentMethods(); },
      error: (e) => this.showErr(e),
    });
  }

  reviewPayment(pay: SubscriptionPayment, approve: boolean, customNote?: string): void {
    const note = customNote ?? (approve ? 'تمت الموافقة من لوحة الأدمن' : 'تم رفض الإيصال من لوحة الأدمن');
    this.api.reviewPayment(pay.id, approve, note).subscribe({
      next: () => {
        this.notice.set(approve ? 'تم قبول الإيصال وتفعيل/تجديد الاشتراك.' : 'تم رفض الإيصال وإرسال السبب للعميل.');
        this.loadPayments();
        this.loadOverview();
      },
      error: (e) => this.showErr(e),
    });
  }

  openRejectModal(pay: SubscriptionPayment): void {
    this.rejectReason = '';
    this.rejectingPayment.set(pay);
  }

  confirmReject(): void {
    const pay = this.rejectingPayment();
    if (!pay) return;
    this.rejectingPayment.set(null);
    this.reviewPayment(pay, false, this.rejectReason.trim() || 'لم تتم الموافقة على الإيصال المرفوع.');
  }

  openProof(paymentId: string): void {
    this.api.downloadProofBlob(paymentId).subscribe({
      next: (blob) => {
        this.closeProofPreview();
        this.proofIsPdf.set(blob.type === 'application/pdf');
        this.proofPreviewUrl.set(URL.createObjectURL(blob));
      },
      error: () => this.error.set('تعذّر تحميل ملف الإيصال.'),
    });
  }

  closeProofPreview(): void {
    const cur = this.proofPreviewUrl();
    if (cur) URL.revokeObjectURL(cur);
    this.proofPreviewUrl.set(null);
  }

  saveSettings(): void {
    const s = this.settings();
    if (!s) return;
    this.api.updateSettings(s).subscribe({
      next: (updated) => { this.settings.set(updated); this.notice.set('تم حفظ الإعدادات العامة بنجاح.'); },
      error: (e) => this.showErr(e),
    });
  }

  addFooterLink(): void {
    const s = this.settings();
    if (!s) return;
    const links = [...(s.footerLinks ?? []), { label: '', url: '' }];
    this.settings.set({ ...s, footerLinks: links });
  }

  removeFooterLink(index: number): void {
    const s = this.settings();
    if (!s) return;
    const links = (s.footerLinks ?? []).filter((_, i) => i !== index);
    this.settings.set({ ...s, footerLinks: links });
  }

  saveBusinessType(bt: BusinessTypeConfig): void {
    this.api.updateBusinessType(bt.id, {
      nameAr: bt.nameAr,
      nameEn: bt.nameEn,
      descriptionAr: bt.descriptionAr,
      features: bt.features,
      isAvailable: bt.isAvailable,
      sortOrder: bt.sortOrder,
    }).subscribe({
      next: () => { this.notice.set(`تم تحديث نشاط "${bt.nameAr}".`); },
      error: (e) => this.showErr(e),
    });
  }

  statusLabel(status?: string | null): string {
    switch (status) {
      case 'Active': return 'فعال';
      case 'Trial': return 'تجريبي';
      case 'GracePeriod': return 'فترة سماح';
      case 'Expired': return 'منتهي';
      case 'Suspended': return 'موقوف';
      default: return '—';
    }
  }

  statusBadgeClass(status?: string | null): string {
    switch (status) {
      case 'Active': return 'bg-[#DCFCE7] text-[#14532D]';
      case 'Trial': return 'bg-[var(--accent-pear)] text-[#000000]';
      case 'GracePeriod': return 'bg-[var(--accent)] text-[#000000]';
      case 'Expired':
      case 'Suspended': return 'bg-[#FEE2E2] text-[#7F1D1D]';
      default: return 'bg-[var(--surface-mist)] text-[var(--text-secondary)]';
    }
  }

  logout(): void {
    this.session.clearSession();
    this.router.navigate(['/login']);
  }

  private showErr(err: { error?: { detail?: string } }): void {
    this.error.set(err?.error?.detail ?? 'حدث خطأ أثناء تنفيذ العملية.');
  }
}
