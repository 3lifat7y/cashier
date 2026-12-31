import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AdminApiService } from '../../core/services/admin-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';

@Component({
  selector: 'app-subscription-pending',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)] flex flex-col" dir="rtl">
      <!-- Cashier-branded Empty Header (no POS menus or data visible while pending) -->
      <header class="h-16 border-b border-[var(--border-color)] bg-[var(--surface-card)] px-4 sm:px-6 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span class="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center font-black">
            {{ (session.storeName() || 'C').charAt(0) }}
          </span>
          <div class="leading-tight">
            <div class="font-bold text-sm sm:text-base">{{ session.storeName() }}</div>
            <div class="text-xs text-[var(--text-muted)]">{{ session.user()?.fullName }} • بانتظار الموافقة</div>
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
            (click)="logout()"
            class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] text-[var(--status-danger)]"
          >
            تسجيل الخروج
          </button>
        </div>
      </header>

      <!-- Centered Empty Waiting State -->
      <main class="flex-1 flex items-center justify-center p-4">
        <div class="w-full max-w-lg rounded-3xl border border-[var(--border-color)] bg-[var(--surface-card)] p-8 text-center space-y-5">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-[var(--accent-pear)] text-[#000000] flex items-center justify-center text-3xl font-bold">
            ⏳
          </div>

          <div class="space-y-2">
            <h1 class="text-2xl font-bold">طلبك بانتظار الموافقة</h1>
            <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
              تم استلام إيصال الدفع لمتجر <strong>{{ session.storeName() }}</strong>
              @if (planName()) {
                <span> (باقة <strong>{{ planName() }}</strong>)</span>
              }
              . يتم الآن مراجعة الطلب من قِبل مدير المنصة، وسيُفتح الكاشير بالكامل فور الموافقة.
            </p>
          </div>

          @if (message()) {
            <div class="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
              {{ message() }}
            </div>
          }

          <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              (click)="checkStatus()"
              [disabled]="checking()"
              class="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-sm font-bold hover:opacity-90 disabled:opacity-60"
            >
              {{ checking() ? 'جاري التحقق...' : 'تحديث حالة الطلب' }}
            </button>
            <button
              type="button"
              (click)="logout()"
              class="px-5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm font-medium"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class SubscriptionPendingComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly router = inject(Router);
  readonly session = inject(PlatformSessionService);

  readonly checking = signal(false);
  readonly message = signal<string | null>(null);
  readonly planName = signal<string | null>(this.session.lastPaymentPlanName());

  ngOnInit(): void {
    this.session.applyDocumentTitle('بانتظار الموافقة');
    this.checkStatus(true);
  }

  checkStatus(silent = false): void {
    this.checking.set(true);
    if (!silent) this.message.set(null);
    this.adminApi.getMyAccessState().subscribe({
      next: (state) => {
        this.checking.set(false);
        this.planName.set(state.lastPaymentPlanName ?? state.currentPlanName ?? this.planName());
        this.session.updatePaymentState(
          state.lastPaymentStatus,
          state.lastPaymentNote,
          state.lastPaymentPlanName,
          state.hasActiveSubscription,
        );

        if (state.hasActiveSubscription) {
          this.router.navigateByUrl('/dashboard');
        } else if (state.lastPaymentStatus === 'Rejected') {
          this.router.navigateByUrl('/subscription-rejected');
        } else if (state.lastPaymentStatus === 'None') {
          this.router.navigateByUrl('/plans');
        } else if (!silent) {
          this.message.set('الطلب لا يزال قيد مراجعة الإدارة. حاول التحديث بعد قليل.');
        }
      },
      error: () => {
        this.checking.set(false);
        if (!silent) this.message.set('تعذّر التحقق من الحالة حالياً.');
      },
    });
  }

  logout(): void {
    this.session.clearSession();
    this.router.navigate(['/login']);
  }
}
