import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PlatformSessionService } from './core/services/platform-session.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    @if (session.showApprovalBanner()) {
      <div
        class="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-auto sm:bottom-5 sm:left-5 z-50 max-w-md rounded-2xl border border-[#86EFAC] bg-[#DCFCE7] text-[#14532D] px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-xs font-semibold"
        role="status"
      >
        <span>
          ✓ تم قبول إيصالك وتفعيل
          @if (session.lastPaymentPlanName()) {
            باقة <strong>{{ session.lastPaymentPlanName() }}</strong>
          } @else {
            اشتراكك
          }
          بنجاح!
        </span>
        <button
          type="button"
          (click)="session.dismissApprovalBanner()"
          class="px-2 py-1 rounded-lg bg-[#14532D] text-white text-[11px]"
        >
          حسناً
        </button>
      </div>
    }
    <router-outlet />
  `,
})
export class AppComponent {
  readonly session = inject(PlatformSessionService);
}
