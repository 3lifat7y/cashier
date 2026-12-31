import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { StockAdjustmentModalComponent, StockAdjustmentTarget } from './stock-adjustment-modal.component';
import { InventoryService } from '../../core/services/inventory.service';
import { ToastService } from '../../core/services/toast.service';
import { ProductStockDto } from '../../core/models/inventory.models';

describe('StockAdjustmentModalComponent', () => {
  let component: StockAdjustmentModalComponent;
  let fixture: ComponentFixture<StockAdjustmentModalComponent>;
  let inventoryServiceSpy: jasmine.SpyObj<InventoryService>;
  let toastServiceSpy: jasmine.SpyObj<ToastService>;

  const sampleTarget: StockAdjustmentTarget = {
    productId: 10,
    productName: 'عطر اختبار',
    availableQuantity: 8,
    unitsPerCarton: 6
  };

  beforeEach(async () => {
    inventoryServiceSpy = jasmine.createSpyObj('InventoryService', ['adjustStockQuantity']);
    toastServiceSpy = jasmine.createSpyObj('ToastService', ['showSuccess', 'showError']);

    await TestBed.configureTestingModule({
      imports: [StockAdjustmentModalComponent],
      providers: [
        { provide: InventoryService, useValue: inventoryServiceSpy },
        { provide: ToastService, useValue: toastServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(StockAdjustmentModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('target', sampleTarget);
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();
  });

  it('should increase stock quantity and emit updated stock without touching financial data', () => {
    const updated: ProductStockDto = {
      productId: 10,
      productName: 'عطر اختبار',
      availableQuantity: 14,
      lastUpdatedUtc: '2026-12-19T10:00:00Z',
      unitsPerCarton: 6
    };
    inventoryServiceSpy.adjustStockQuantity.and.returnValue(of(updated));
    spyOn(component.adjusted, 'emit');
    spyOn(component.closed, 'emit');

    component.quantityInput.set('6');
    component.reason.set('بضاعة زيادة مدفوعة');
    expect(component.projectedQuantity()).toBe(14);
    expect(component.canSubmit()).toBeTrue();

    component.onSubmit();

    expect(inventoryServiceSpy.adjustStockQuantity).toHaveBeenCalledWith(10, {
      quantityChange: 6,
      reason: 'بضاعة زيادة مدفوعة'
    });
    expect(component.adjusted.emit).toHaveBeenCalledWith(updated);
    expect(component.closed.emit).toHaveBeenCalled();
    expect(toastServiceSpy.showSuccess).toHaveBeenCalled();
  });

  it('should block decreasing stock below zero', () => {
    component.mode.set('decrease');
    component.quantityInput.set('9');

    expect(component.projectedQuantity()).toBe(-1);
    expect(component.validationError()).toContain('لا يمكن تخفيض الرصيد لأقل من صفر');
    expect(component.canSubmit()).toBeFalse();
  });

  it('should allow valid decrease within available stock', () => {
    component.mode.set('decrease');
    component.quantityInput.set('3');

    expect(component.signedDelta()).toBe(-3);
    expect(component.projectedQuantity()).toBe(5);
    expect(component.canSubmit()).toBeTrue();
  });

  it('should reject non-integer or zero quantities', () => {
    component.quantityInput.set('0');
    expect(component.canSubmit()).toBeFalse();

    component.quantityInput.set('2.5');
    expect(component.canSubmit()).toBeFalse();
  });
});
