import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PlatformApiService } from '../../core/services/platform-api.service';
import { PlatformSessionService } from '../../core/services/platform-session.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)] flex items-center justify-center p-4">
      <div class="w-full max-w-md space-y-5">
        <div class="text-center space-y-2">
          <a routerLink="/" class="inline-flex items-center gap-2.5">
            <span class="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center font-bold text-xl">
              C
            </span>
            <span class="font-bold text-2xl tracking-tight">cashier</span>
          </a>
          <p class="text-xs text-[var(--text-secondary)]">سجّل دخولك برقم الهاتف لفتح الكاشير الخاص بمتجرك</p>
        </div>

        <div class="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] p-6 space-y-5">
          @if (errorMessage()) {
            <div class="rounded-xl border border-[var(--status-danger)] bg-[var(--status-danger)]/10 px-3.5 py-2.5 text-xs text-[var(--status-danger)]">
              {{ errorMessage() }}
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
            <div class="space-y-1.5">
              <label class="block text-xs font-medium text-[var(--text-secondary)]">رقم الهاتف</label>
              <input
                type="tel"
                formControlName="phoneNumber"
                placeholder="01012345678"
                class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-medium text-[var(--text-secondary)]">كلمة المرور</label>
              <input
                type="password"
                formControlName="password"
                placeholder="••••••••"
                class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <button
              type="submit"
              [disabled]="loading()"
              class="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold text-sm hover:opacity-90 disabled:opacity-60 transition"
            >
              {{ loading() ? 'جاري تسجيل الدخول...' : 'دخول إلى الكاشير' }}
            </button>
          </form>

          <div class="pt-4 border-t border-[var(--border-color)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>معندكش حساب؟</span>
            <a routerLink="/register" class="font-bold text-[var(--accent)] hover:underline">إنشاء حساب جديد</a>
          </div>
        </div>

        <div class="text-center">
          <a routerLink="/" class="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]">← العودة للصفحة الرئيسية</a>
        </div>
      </div>
    </div>
  `,
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PlatformApiService);
  private readonly session = inject(PlatformSessionService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    phoneNumber: ['', [Validators.required, Validators.minLength(7)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  submit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.errorMessage.set('من فضلك أدخل رقم هاتف صحيح وكلمة مرور.');
      return;
    }

    this.loading.set(true);
    this.api.login(this.form.getRawValue()).subscribe({
      next: (res) => {
        this.session.saveSession(res);
        this.loading.set(false);
        this.router.navigateByUrl(res.redirectRoute || '/cashier');
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'رقم الهاتف أو كلمة المرور غير صحيحة.');
      },
    });
  }
}
