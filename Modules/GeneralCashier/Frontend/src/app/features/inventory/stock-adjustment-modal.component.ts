import {
  Component,
  ChangeDetectionStrategy,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InventoryService } from '../../core/services/inventory.service';
import { ToastService } from '../../core/services/toast.service';
import { ProductStockDto } from '../../core/models/inventory.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ButtonComponent } from '../../shared/components/button/button.component';

export interface StockAdjustmentTarget {
  productId: number;
  productName: string;
  availableQuantity: number;
  unitsPerCarton?: number | null;
}

/**
 * Manual Stock Quantity Adjustment Modal
 * Adjusts physical piece count directly WITHOUT modifying purchase prices or financial records.
 */
@Component({
  selector: 'app-stock-adjustment-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen()"
      title="تعديل عدد قطع المخزون"
      size="sm"
      [closeOnBackdrop]="!isSubmitting()"
      (closed)="onClose()"
    >
      @if (target(); as item) {
        <div class="space-y-4 text-right" dir="rtl">
          <!-- No financial impact badge -->
          <div class="p-3 rounded-xl bg-[#14532D]/30 border border-[#22C55E]/40 text-[#BBF7D0] text-xs flex items-start gap-2">
            <svg class="w-4 h-4 text-[#4ADE80] flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>
              التعديل على <strong>عدد القطع فقط</strong> — لن يتغير سعر الشراء أو أي فواتير أو حسابات مالية.
            </span>
          </div>

          <!-- Product summary -->
          <div class="p-3.5 rounded-xl bg-[#1C1426] border border-[#453157] space-y-1">
            <p class="text-xs text-[#B9AFC2]">اسم المنتج:</p>
            <p class="text-sm font-bold text-[#F4EFF8]">{{ item.productName }}</p>
            @if (item.unitsPerCarton && item.unitsPerCarton >= 2) {
              <p class="text-[11px] text-[#D99B32] font-mono">
                الكرتونة = {{ item.unitsPerCarton }} قطعة
              </p>
            }
          </div>

          <!-- Mode toggle -->
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              id="stock-adjust-mode-increase"
              (click)="mode.set('increase')"
              [ngClass]="mode() === 'increase'
                ? 'bg-[#16A34A] text-white border-[#22C55E] font-bold shadow-sm'
                : 'bg-[#1C1426] text-[#B9AFC2] border-[#453157] hover:text-[#F4EFF8]'"
              class="min-h-[42px] px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer"
            >
              + زيادة عدد القطع
            </button>
            <button
              type="button"
              id="stock-adjust-mode-decrease"
              (click)="mode.set('decrease')"
              [ngClass]="mode() === 'decrease'
                ? 'bg-[#DC2626] text-white border-[#EF4444] font-bold shadow-sm'
                : 'bg-[#1C1426] text-[#B9AFC2] border-[#453157] hover:text-[#F4EFF8]'"
              class="min-h-[42px] px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer"
            >
              - تخفيض عدد القطع
            </button>
          </div>

          <!-- Quantity input -->
          <div class="space-y-1.5">
            <label for="stock-adjust-qty-input" class="block text-xs font-medium text-[#B9AFC2]">
              {{ mode() === 'increase' ? 'عدد القطع المراد إضافتها' : 'عدد القطع المراد خصمها' }}
              <span class="text-[#EF4444]">*</span>
            </label>
            <input
              id="stock-adjust-qty-input"
              type="number"
              min="1"
              step="1"
              [ngModel]="quantityInput()"
              (ngModelChange)="quantityInput.set($event !== null && $event !== undefined ? String($event) : '')"
              (input)="quantityInput.set($any($event.target).value)"
              placeholder="مثال: 6"
              class="w-full min-h-[44px] rounded-xl bg-[#1C1426] border border-[#453157] text-[#F4EFF8] px-3.5 py-2 text-base font-bold font-mono focus:outline-none focus:ring-2 focus:ring-[#F2BE45]"
            />
          </div>

          <!-- Live preview -->
          <div class="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[#1C1426] border border-[#453157] text-center">
            <div>
              <span class="block text-[10px] text-[#B9AFC2]">الرصيد الحالي</span>
              <strong dir="ltr" class="font-mono text-sm font-bold text-[#F4EFF8]">{{ item.availableQuantity }}</strong>
            </div>
            <div class="border-x border-[#453157]/60">
              <span class="block text-[10px] text-[#B9AFC2]">التعديل</span>
              <strong
                dir="ltr"
                class="font-mono text-sm font-bold"
                [ngClass]="mode() === 'increase' ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'"
              >
                {{ signedDelta() > 0 ? '+' + signedDelta() : signedDelta() }}
              </strong>
            </div>
            <div>
              <span class="block text-[10px] text-[#B9AFC2]">الرصيد الجديد</span>
              <strong
                dir="ltr"
                class="font-mono text-sm font-black"
                [ngClass]="projectedQuantity() < 0 ? 'text-[#EF4444]' : 'text-[#F2BE45]'"
              >
                {{ projectedQuantity() }}
              </strong>
            </div>
          </div>

          <!-- Validation error -->
          @if (validationError()) {
            <div class="p-3 rounded-xl bg-[#7F1D1D]/40 border border-[#EF4444]/60 text-[#FCA5A5] text-xs">
              {{ validationError() }}
            </div>
          }

          <!-- Optional reason -->
          <div class="space-y-1.5">
            <label for="stock-adjust-reason-input" class="block text-xs font-medium text-[#B9AFC2]">
              ملاحظة / سبب التعديل <span class="text-[10px] text-[#8E829B]">(اختياري)</span>
            </label>
            <input
              id="stock-adjust-reason-input"
              type="text"
              maxlength="250"
              [ngModel]="reason()"
              (ngModelChange)="reason.set($event)"
              placeholder="مثال: بضاعة زيادة مدفوعة ولم تُسجّل بالفاتورة"
              class="w-full min-h-[40px] rounded-xl bg-[#1C1426] border border-[#453157] text-[#F4EFF8] placeholder-[#8E829B] px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#F2BE45]"
            />
          </div>

          @if (serverError()) {
            <div class="p-3 rounded-xl bg-[#7F1D1D]/40 border border-[#EF4444] text-[#FCA5A5] text-xs">
              {{ serverError() }}
            </div>
          }
        </div>
      }

      <div modal-footer class="flex items-center justify-end gap-2.5 w-full">
        <app-button
          variant="secondary"
          size="md"
          [disabled]="isSubmitting()"
          (btnClick)="onClose()"
        >
          إلغاء
        </app-button>
        <app-button
          id="stock-adjust-submit-btn"
          [variant]="mode() === 'increase' ? 'success' : 'danger'"
          size="md"
          [loading]="isSubmitting()"
          [disabled]="!canSubmit() || isSubmitting()"
          (btnClick)="onSubmit()"
        >
          حفظ تعديل الكمية
        </app-button>
      </div>
    </app-modal>
  `
})
export class StockAdjustmentModalComponent {
  private readonly inventoryService = inject(InventoryService);
  private readonly toastService = inject(ToastService);

  readonly isOpen = input<boolean>(false);
  readonly target = input<StockAdjustmentTarget | null>(null);

  readonly closed = output<void>();
  readonly adjusted = output<ProductStockDto>();

  readonly mode = signal<'increase' | 'decrease'>('increase');
  readonly quantityInput = signal<string>('');
  readonly reason = signal<string>('');
  readonly isSubmitting = signal<boolean>(false);
  readonly serverError = signal<string | null>(null);

  readonly String = String;

  readonly parsedAmount = computed(() => {
    const raw = this.quantityInput().trim();
    if (!raw) return 0;
    const num = Number(raw);
    if (!Number.isInteger(num) || num <= 0) return -1;
    return num;
  });

  readonly signedDelta = computed(() => {
    const amt = this.parsedAmount();
    if (amt <= 0) return 0;
    return this.mode() === 'increase' ? amt : -amt;
  });

  readonly projectedQuantity = computed(() => {
    const current = this.target()?.availableQuantity ?? 0;
    return current + this.signedDelta();
  });

  readonly validationError = computed(() => {
    const raw = this.quantityInput().trim();
    if (!raw) return null;
    if (this.parsedAmount() < 0) {
      return 'يرجى إدخال عدد صحيح أكبر من صفر.';
    }
    if (this.mode() === 'decrease' && this.projectedQuantity() < 0) {
      return 'لا يمكن تخفيض الرصيد لأقل من صفر.';
    }
    return null;
  });

  readonly canSubmit = computed(() => {
    return !!this.target() && this.parsedAmount() > 0 && !this.validationError();
  });

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.mode.set('increase');
        this.quantityInput.set('');
        this.reason.set('');
        this.serverError.set(null);
      }
    });
  }

  onClose(): void {
    if (this.isSubmitting()) return;
    this.closed.emit();
  }

  onSubmit(): void {
    const item = this.target();
    if (!item || !this.canSubmit() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.serverError.set(null);

    const delta = this.signedDelta();
    const trimmedReason = this.reason().trim();

    this.inventoryService
      .adjustStockQuantity(item.productId, {
        quantityChange: delta,
        reason: trimmedReason || null
      })
      .subscribe({
        next: (updated) => {
          this.isSubmitting.set(false);
          const sign = delta > 0 ? `+${delta}` : `${delta}`;
          this.toastService.showSuccess(
            `تم تعديل رصيد "${updated.productName}" (${sign}) ليصبح ${updated.availableQuantity} قطعة بدون تغيير الحسابات.`
          );
          this.adjusted.emit(updated);
          this.closed.emit();
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.serverError.set(err?.parsedError?.detail || 'تعذر تعديل كمية المخزون، يرجى المحاولة مرة أخرى.');
        }
      });
  }
}
