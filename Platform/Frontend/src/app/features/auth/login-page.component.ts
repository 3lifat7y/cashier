import { Component, OnInit, inject, signal } from '@angular/core';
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
    <div
      class="min-h-screen min-h-[100svh] bg-[var(--app-bg)] text-[var(--text-primary)] flex flex-col justify-center px-4 sm:px-6 py-8 sm:py-12"
      dir="rtl"
    >
      <div class="w-full max-w-xl mx-auto space-y-5">
        <!-- Top Actions: Back to Home + Dark Mode Toggle -->
        <div class="flex items-center gap-3">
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
          class="rounded-3xl border border-[var(--border-color)] bg-[var(--surface-card)] p-8 sm:p-10 md:p-12 space-y-7 shadow-sm"
        >
          <!-- Arabic Brand Heading -->
          <div class="text-center space-y-2.5">
            <a routerLink="/" class="inline-block text-4xl sm:text-5xl font-extrabold text-[var(--text-primary)] select-none">
              كاشير
            </a>
            <h1 class="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">مرحباً بعودتك</h1>
            <p class="text-sm sm:text-base text-[var(--text-secondary)]">
              سجّل دخولك برقم الهاتف لفتح الكاشير الخاص بمتجرك
            </p>
          </div>

          @if (errorMessage()) {
            <div
              class="rounded-2xl border border-[var(--status-danger)] bg-[var(--status-danger)]/10 px-4 py-3 text-sm font-medium text-[var(--status-danger)]"
            >
              {{ errorMessage() }}
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
            <div class="space-y-2">
              <label class="block text-sm font-semibold text-[var(--text-primary)]">رقم الهاتف</label>
              <input
                type="tel"
                formControlName="phoneNumber"
                placeholder="01012345678"
                dir="ltr"
                class="w-full px-4 py-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] text-base text-right text-[var(--text-primary)] focus:outline-none focus:border-[#6AA6DA] transition"
              />
            </div>

            <div class="space-y-2">
              <label class="block text-sm font-semibold text-[var(--text-primary)]">كلمة المرور</label>
              <div class="relative">
                <input
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  placeholder="••••••••"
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

            <button
              type="submit"
              [disabled]="loading()"
              class="w-full py-3.5 rounded-full bg-[#6AA6DA] hover:bg-[#4C8DC6] text-[#000000] font-bold text-base shadow-sm disabled:opacity-60 transition cursor-pointer mt-2"
            >
              {{ loading() ? 'جاري تسجيل الدخول...' : 'دخول إلى الكاشير' }}
            </button>
          </form>

          <div class="pt-5 border-t border-[var(--border-color)] flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
            <span>معندكش حساب؟</span>
            <a
              routerLink="/register"
              class="font-bold hover:underline"
              [ngClass]="session.theme() === 'dark' ? 'text-[#6AA6DA]' : 'text-[#2B6CA3]'"
            >
              إنشاء حساب جديد
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LoginPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PlatformApiService);
  readonly session = inject(PlatformSessionService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal(false);

  readonly form = this.fb.nonNullable.group({
    phoneNumber: ['', [Validators.required, Validators.minLength(7)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  ngOnInit(): void {
    this.session.applyDocumentTitle('كاشير');
  }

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
