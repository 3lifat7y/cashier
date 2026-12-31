import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PlatformApiService } from '../../core/services/platform-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';

@Component({
  selector: 'app-cashier-shell',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]">
      <!-- Dynamic Store Header -->
      <header class="sticky top-0 z-20 border-b border-[var(--border-color)] bg-[var(--surface-card)]">
        <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center font-bold text-lg">
              {{ storeInitial() }}
            </span>
            <div class="leading-tight">
              <div class="font-bold text-base">{{ session.storeName() }}</div>
              <div class="text-xs text-[var(--text-muted)]">
                {{ session.branch()?.name || 'الفرع الرئيسي' }} • مشغّل عبر منصة cashier
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 text-xs">
            <span class="px-2.5 py-1 rounded-full border border-[var(--status-success)] text-[var(--status-success)]">
              ● متصل
            </span>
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

      <div class="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <!-- Sidebar populated from enabled tenant modules -->
        <aside class="lg:col-span-3 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-3 space-y-1 text-xs h-fit">
          <div class="px-3 py-2 text-[var(--text-muted)] font-semibold">أقسام {{ session.storeName() }}</div>
          @for (item of navItems(); track item.key) {
            <div
              class="px-3 py-2.5 rounded-xl flex items-center justify-between"
              [class.bg-[var(--accent)]]="item.key === 'Dashboard'"
              [class.text-[var(--accent-text)]]="item.key === 'Dashboard'"
              [class.font-bold]="item.key === 'Dashboard'"
              [class.text-[var(--text-secondary)]]="item.key !== 'Dashboard'"
            >
              <span>{{ item.label }}</span>
            </div>
          }
        </aside>

        <!-- Content -->
        <main class="lg:col-span-9 space-y-5">
          <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-6 space-y-2">
            <h1 class="text-xl font-bold">مرحباً {{ session.user()?.fullName }} في {{ session.storeName() }}</h1>
            <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
              تم ربط حسابك بالمتجر بنجاح (<code class="text-[var(--accent)]">{{ session.tenant()?.id }}</code>).
              اسم الكاشير <strong>{{ session.storeName() }}</strong> ظاهر الآن تلقائياً في عنوان الصفحة، الهيدر، السايدبار، وترويسة الفواتير.
              في <strong>المرحلة 4</strong> سيتم تحميل شاشات موديول <code>GeneralCashier</code> الكاملة مباشرةً داخل هذا المسار (<code>/cashier</code>).
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <!-- Update Store Name Form -->
            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-4">
              <h2 class="font-bold text-sm">تحديث اسم الكاشير وهوية المتجر</h2>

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

            <!-- Live Receipt Preview -->
            <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 space-y-3">
              <h2 class="font-bold text-sm">معاينة ترويسة الفاتورة المطبوعة</h2>
              <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-5 text-center font-mono text-xs space-y-2">
                <div class="text-base font-bold">{{ profileForm.controls.storeName.value || session.storeName() }}</div>
                <div class="text-[var(--text-secondary)]">{{ profileForm.controls.address.value || '—' }}</div>
                <div class="text-[var(--text-secondary)]">{{ profileForm.controls.storePhone.value || '—' }}</div>
                <div class="border-t border-dashed border-[var(--border-color)] pt-2 flex justify-between">
                  <span>فاتورة: INV-MAIN-0001</span>
                  <span>{{ session.tenant()?.currency || 'EGP' }}</span>
                </div>
                <div class="border-t border-dashed border-[var(--border-color)] pt-2 text-[var(--text-muted)]">
                  {{ profileForm.controls.receiptFooter.value || 'شكراً لزيارتكم' }}
                </div>
              </div>
              <a routerLink="/" class="inline-block text-xs text-[var(--accent)] hover:underline">← العودة لصفحة منصة cashier</a>
            </div>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class CashierShellComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PlatformApiService);
  private readonly router = inject(Router);
  readonly session = inject(PlatformSessionService);

  readonly saving = signal(false);
  readonly statusMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly storeInitial = computed(() => (this.session.storeName() || 'C').trim().charAt(0));

  private readonly moduleLabels: Record<string, string> = {
    Dashboard: 'لوحة التحكم',
    Sales: 'نقطة البيع والمبيعات',
    Products: 'المنتجات والباركود',
    Categories: 'التصنيفات',
    Inventory: 'المخزون',
    Purchases: 'المشتريات',
    Suppliers: 'الموردين',
    Customers: 'العملاء',
    Settings: 'الإعدادات والصلاحيات',
  };

  readonly navItems = computed(() => {
    const keys = this.session.tenant()?.enabledModules ?? Object.keys(this.moduleLabels);
    return keys.map((key) => ({ key, label: this.moduleLabels[key] ?? key }));
  });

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

  logout(): void {
    this.session.clearSession();
    this.router.navigate(['/login']);
  }
}
