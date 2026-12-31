import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AdminApiService } from '../../core/services/admin-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';

@Component({
  selector: 'app-subscription-rejected',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)] flex flex-col" dir="rtl">
      <header class="h-16 border-b border-[var(--border-color)] bg-[var(--surface-card)] px-4 sm:px-6 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span class="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center font-black">
            {{ (session.storeName() || 'C').charAt(0) }}
          </span>
          <div class="leading-tight">
            <div class="font-bold text-sm sm:text-base">{{ session.storeName() }}</div>
            <div class="text-xs text-[var(--text-muted)]">{{ session.user()?.fullName }}</div>
          </div>
        </div>
        <button
          type="button"
          (click)="logout()"
          class="px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] text-xs text-[var(--status-danger)]"
        >
          تسجيل الخروج
        </button>
      </header>

      <main class="flex-1 flex items-center justify-center p-4">
        <div class="w-full max-w-lg rounded-3xl border border-[#FCA5A5] bg-[var(--surface-card)] p-8 text-center space-y-5">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-[#FEE2E2] text-[#7F1D1D] flex items-center justify-center text-3xl font-bold">
            ✕
          </div>

          <div class="space-y-2">
            <h1 class="text-2xl font-bold text-[#7F1D1D]">تم رفض إيصالك</h1>
            <p class="text-sm text-[var(--text-secondary)] leading-relaxed">
              عذراً، لم تتم الموافقة على إيصال الدفع لمتجر <strong>{{ session.storeName() }}</strong>
              @if (planName()) {
                <span> (باقة <strong>{{ planName() }}</strong>)</span>
              }
              ، لذلك لا يمكن الدخول إلى الكاشير حالياً.
            </p>
          </div>

          @if (reason()) {
            <div class="rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] text-[#7F1D1D] px-4 py-3 text-xs font-semibold text-right">
              سبب الرفض: {{ reason() }}
            </div>
          }

          <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              routerLink="/plans"
              class="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] text-sm font-bold hover:opacity-90"
            >
              اختيار باقة وإعادة رفع الإيصال
            </a>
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
export class SubscriptionRejectedComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly router = inject(Router);
  readonly session = inject(PlatformSessionService);

  readonly reason = signal<string | null>(this.session.lastPaymentNote());
  readonly planName = signal<string | null>(this.session.lastPaymentPlanName());

  ngOnInit(): void {
    this.session.applyDocumentTitle('تم رفض الإيصال');
    this.adminApi.getMyAccessState().subscribe({
      next: (state) => {
        this.reason.set(state.lastPaymentNote ?? this.reason());
        this.planName.set(state.lastPaymentPlanName ?? this.planName());
        this.session.updatePaymentState(
          state.lastPaymentStatus,
          state.lastPaymentNote,
          state.lastPaymentPlanName,
          state.hasActiveSubscription,
        );
        if (state.hasActiveSubscription) {
          this.router.navigateByUrl('/dashboard');
        } else if (state.lastPaymentStatus === 'Pending') {
          this.router.navigateByUrl('/subscription-pending');
        }
      },
      error: () => {},
    });
  }

  logout(): void {
    this.session.clearSession();
    this.router.navigate(['/login']);
  }
}
