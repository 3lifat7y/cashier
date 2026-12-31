using System.Text.Json;
using CashierPlatform.Core.Persistence;
using CashierPlatform.Core.Sync;
using Microsoft.EntityFrameworkCore;
using PosSystem.Domain.Entities;
using PosSystem.Infrastructure.Persistence;

namespace CashierPlatform.Api.Modules;

/// <summary>
/// Tenant-isolated, idempotent Push/Pull sync engine for GeneralCashier master data
/// (Categories, Suppliers, Customers, Products). Uses client-safe SyncId GUIDs,
/// resolves foreign keys via SyncId across offline/cloud databases, and applies
/// Last-Write-Wins conflict resolution using UTC timestamps.
/// </summary>
public class GeneralCashierSyncService : ISyncEngine
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true
    };

    private readonly ApplicationDbContext _posDb;
    private readonly PlatformDbContext _platformDb;

    public GeneralCashierSyncService(ApplicationDbContext posDb, PlatformDbContext platformDb)
    {
        _posDb = posDb;
        _platformDb = platformDb;
    }

    public async Task<SyncPushResponse> PushAsync(Guid tenantId, SyncPushRequest request, CancellationToken cancellationToken = default)
    {
        var deviceCode = string.IsNullOrWhiteSpace(request.DeviceCode) ? "UNKNOWN" : request.DeviceCode.Trim().ToUpperInvariant();
        var applied = 0;
        var skipped = 0;
        var conflicts = new List<SyncConflictDto>();

        // Apply parent master records before Products so CategorySyncId/SupplierSyncId resolve cleanly.
        var ordered = request.Changes
            .OrderBy(c => EntityOrder(c.EntityType))
            .ThenBy(c => c.UpdatedAtUtc)
            .ToList();

        foreach (var change in ordered)
        {
            if (change.SyncId == Guid.Empty)
            {
                skipped++;
                continue;
            }

            var incomingTs = NormalizeUtc(change.UpdatedAtUtc);

            switch (change.EntityType)
            {
                case SyncEntityTypes.Category:
                    await ApplyCategoryAsync(tenantId, deviceCode, change, incomingTs, conflicts, () => applied++, () => skipped++, cancellationToken);
                    break;
                case SyncEntityTypes.Supplier:
                    await ApplySupplierAsync(tenantId, deviceCode, change, incomingTs, conflicts, () => applied++, () => skipped++, cancellationToken);
                    break;
                case SyncEntityTypes.Customer:
                    await ApplyCustomerAsync(tenantId, deviceCode, change, incomingTs, conflicts, () => applied++, () => skipped++, cancellationToken);
                    break;
                case SyncEntityTypes.Product:
                    await ApplyProductAsync(tenantId, deviceCode, change, incomingTs, conflicts, () => applied++, () => skipped++, cancellationToken);
                    break;
                default:
                    skipped++;
                    break;
            }
        }

        var now = DateTime.UtcNow;
        var device = await _platformDb.SyncDevices
            .FirstOrDefaultAsync(d => d.TenantId == tenantId && d.DeviceCode == deviceCode, cancellationToken);

        if (device is not null)
        {
            device.LastSyncedAtUtc = now;
            await _platformDb.SaveChangesAsync(cancellationToken);
        }

        return new SyncPushResponse(tenantId, deviceCode, applied, skipped, conflicts, now);
    }

    public async Task<SyncPullResponse> PullAsync(Guid tenantId, DateTime? sinceUtc, CancellationToken cancellationToken = default)
    {
        var since = sinceUtc.HasValue ? NormalizeUtc(sinceUtc.Value) : (DateTime?)null;
        var changes = new List<SyncChangeDto>();

        var categories = await _posDb.Categories
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId && (!since.HasValue || (c.LastModifiedAtUtc ?? c.CreatedAtUtc) > since.Value))
            .ToListAsync(cancellationToken);

        foreach (var c in categories)
        {
            changes.Add(new SyncChangeDto(
                SyncEntityTypes.Category,
                c.SyncId,
                c.SyncVersion,
                c.IsDeleted,
                NormalizeUtc(c.LastModifiedAtUtc ?? c.CreatedAtUtc),
                JsonSerializer.SerializeToElement(new CategorySyncPayload(c.Name, c.Description), JsonOptions)));
        }

        var suppliers = await _posDb.Suppliers
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(s => s.TenantId == tenantId && (!since.HasValue || (s.LastModifiedAtUtc ?? s.CreatedAtUtc) > since.Value))
            .ToListAsync(cancellationToken);

        foreach (var s in suppliers)
        {
            changes.Add(new SyncChangeDto(
                SyncEntityTypes.Supplier,
                s.SyncId,
                s.SyncVersion,
                s.IsDeleted,
                NormalizeUtc(s.LastModifiedAtUtc ?? s.CreatedAtUtc),
                JsonSerializer.SerializeToElement(new SupplierSyncPayload(s.Name, s.ContactPerson, s.PhoneNumber, s.Address), JsonOptions)));
        }

        var customers = await _posDb.Customers
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId && (!since.HasValue || (c.LastModifiedAtUtc ?? c.CreatedAtUtc) > since.Value))
            .ToListAsync(cancellationToken);

        foreach (var c in customers)
        {
            changes.Add(new SyncChangeDto(
                SyncEntityTypes.Customer,
                c.SyncId,
                c.SyncVersion,
                c.IsDeleted,
                NormalizeUtc(c.LastModifiedAtUtc ?? c.CreatedAtUtc),
                JsonSerializer.SerializeToElement(new CustomerSyncPayload(c.Name, c.PhoneNumber, c.OutstandingBalance), JsonOptions)));
        }

        var products = await _posDb.Products
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Supplier)
            .Where(p => p.TenantId == tenantId && (!since.HasValue || (p.LastModifiedAtUtc ?? p.CreatedAtUtc) > since.Value))
            .ToListAsync(cancellationToken);

        foreach (var p in products)
        {
            changes.Add(new SyncChangeDto(
                SyncEntityTypes.Product,
                p.SyncId,
                p.SyncVersion,
                p.IsDeleted,
                NormalizeUtc(p.LastModifiedAtUtc ?? p.CreatedAtUtc),
                JsonSerializer.SerializeToElement(new ProductSyncPayload(
                    p.Name,
                    p.Category?.SyncId,
                    p.Supplier?.SyncId,
                    p.DefaultPurchasePrice,
                    p.SellingPrice,
                    p.UnitsPerCarton,
                    p.CartonSellingPrice,
                    p.CartonPurchasePrice), JsonOptions)));
        }

        var orderedChanges = changes
            .OrderBy(c => EntityOrder(c.EntityType))
            .ThenBy(c => c.UpdatedAtUtc)
            .ToList();

        return new SyncPullResponse(tenantId, since, DateTime.UtcNow, orderedChanges);
    }

    private async Task ApplyCategoryAsync(
        Guid tenantId,
        string deviceCode,
        SyncChangeDto change,
        DateTime incomingTs,
        List<SyncConflictDto> conflicts,
        Action onApplied,
        Action onSkipped,
        CancellationToken cancellationToken)
    {
        var payload = change.Payload.Deserialize<CategorySyncPayload>(JsonOptions);
        if (payload is null || string.IsNullOrWhiteSpace(payload.Name))
        {
            onSkipped();
            return;
        }

        var existing = await _posDb.Categories
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(c => c.SyncId == change.SyncId, cancellationToken);

        if (existing is not null && existing.TenantId != tenantId)
        {
            conflicts.Add(new SyncConflictDto(change.EntityType, change.SyncId, "tenant_mismatch", DateTime.UtcNow, incomingTs));
            return;
        }

        if (existing is null)
        {
            var entity = new Category(payload.Name, payload.Description)
            {
                TenantId = tenantId,
                SyncId = change.SyncId,
                OriginDeviceId = deviceCode,
                IsDeleted = change.IsDeleted,
                DeletedAtUtc = change.IsDeleted ? incomingTs : null,
                CreatedAtUtc = incomingTs,
                LastModifiedAtUtc = incomingTs
            };
            _posDb.Categories.Add(entity);
            await _posDb.SaveChangesAsync(cancellationToken);
            onApplied();
            return;
        }

        var serverTs = NormalizeUtc(existing.LastModifiedAtUtc ?? existing.CreatedAtUtc);
        if (incomingTs < serverTs)
        {
            conflicts.Add(new SyncConflictDto(change.EntityType, change.SyncId, "server_newer_last_write_wins", serverTs, incomingTs));
            return;
        }

        if (existing.Name == payload.Name.Trim() && existing.Description == payload.Description?.Trim() && existing.IsDeleted == change.IsDeleted)
        {
            onSkipped();
            return;
        }

        existing.UpdateDetails(payload.Name, payload.Description);
        existing.IsDeleted = change.IsDeleted;
        existing.DeletedAtUtc = change.IsDeleted ? incomingTs : null;
        existing.OriginDeviceId = deviceCode;
        await _posDb.SaveChangesAsync(cancellationToken);
        onApplied();
    }

    private async Task ApplySupplierAsync(
        Guid tenantId,
        string deviceCode,
        SyncChangeDto change,
        DateTime incomingTs,
        List<SyncConflictDto> conflicts,
        Action onApplied,
        Action onSkipped,
        CancellationToken cancellationToken)
    {
        var payload = change.Payload.Deserialize<SupplierSyncPayload>(JsonOptions);
        if (payload is null || string.IsNullOrWhiteSpace(payload.Name))
        {
            onSkipped();
            return;
        }

        var existing = await _posDb.Suppliers
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(s => s.SyncId == change.SyncId, cancellationToken);

        if (existing is not null && existing.TenantId != tenantId)
        {
            conflicts.Add(new SyncConflictDto(change.EntityType, change.SyncId, "tenant_mismatch", DateTime.UtcNow, incomingTs));
            return;
        }

        if (existing is null)
        {
            var entity = new Supplier(payload.Name, payload.ContactPerson, payload.PhoneNumber, payload.Address)
            {
                TenantId = tenantId,
                SyncId = change.SyncId,
                OriginDeviceId = deviceCode,
                IsDeleted = change.IsDeleted,
                DeletedAtUtc = change.IsDeleted ? incomingTs : null,
                CreatedAtUtc = incomingTs,
                LastModifiedAtUtc = incomingTs
            };
            _posDb.Suppliers.Add(entity);
            await _posDb.SaveChangesAsync(cancellationToken);
            onApplied();
            return;
        }

        var serverTs = NormalizeUtc(existing.LastModifiedAtUtc ?? existing.CreatedAtUtc);
        if (incomingTs < serverTs)
        {
            conflicts.Add(new SyncConflictDto(change.EntityType, change.SyncId, "server_newer_last_write_wins", serverTs, incomingTs));
            return;
        }

        if (existing.Name == payload.Name.Trim()
            && existing.ContactPerson == payload.ContactPerson?.Trim()
            && existing.PhoneNumber == payload.PhoneNumber?.Trim()
            && existing.Address == payload.Address?.Trim()
            && existing.IsDeleted == change.IsDeleted)
        {
            onSkipped();
            return;
        }

        existing.UpdateDetails(payload.Name, payload.ContactPerson, payload.PhoneNumber, payload.Address);
        existing.IsDeleted = change.IsDeleted;
        existing.DeletedAtUtc = change.IsDeleted ? incomingTs : null;
        existing.OriginDeviceId = deviceCode;
        await _posDb.SaveChangesAsync(cancellationToken);
        onApplied();
    }

    private async Task ApplyCustomerAsync(
        Guid tenantId,
        string deviceCode,
        SyncChangeDto change,
        DateTime incomingTs,
        List<SyncConflictDto> conflicts,
        Action onApplied,
        Action onSkipped,
        CancellationToken cancellationToken)
    {
        var payload = change.Payload.Deserialize<CustomerSyncPayload>(JsonOptions);
        if (payload is null || string.IsNullOrWhiteSpace(payload.Name) || string.IsNullOrWhiteSpace(payload.PhoneNumber))
        {
            onSkipped();
            return;
        }

        var existing = await _posDb.Customers
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(c => c.SyncId == change.SyncId, cancellationToken);

        if (existing is not null && existing.TenantId != tenantId)
        {
            conflicts.Add(new SyncConflictDto(change.EntityType, change.SyncId, "tenant_mismatch", DateTime.UtcNow, incomingTs));
            return;
        }

        if (existing is null)
        {
            var entity = new Customer(payload.Name, payload.PhoneNumber, payload.OutstandingBalance)
            {
                TenantId = tenantId,
                SyncId = change.SyncId,
                OriginDeviceId = deviceCode,
                IsDeleted = change.IsDeleted,
                DeletedAtUtc = change.IsDeleted ? incomingTs : null,
                CreatedAtUtc = incomingTs,
                LastModifiedAtUtc = incomingTs
            };
            _posDb.Customers.Add(entity);
            await _posDb.SaveChangesAsync(cancellationToken);
            onApplied();
            return;
        }

        var serverTs = NormalizeUtc(existing.LastModifiedAtUtc ?? existing.CreatedAtUtc);
        if (incomingTs < serverTs)
        {
            conflicts.Add(new SyncConflictDto(change.EntityType, change.SyncId, "server_newer_last_write_wins", serverTs, incomingTs));
            return;
        }

        if (existing.Name == payload.Name.Trim() && existing.PhoneNumber == payload.PhoneNumber.Trim() && existing.IsDeleted == change.IsDeleted)
        {
            onSkipped();
            return;
        }

        existing.UpdateDetails(payload.Name, payload.PhoneNumber);
        existing.IsDeleted = change.IsDeleted;
        existing.DeletedAtUtc = change.IsDeleted ? incomingTs : null;
        existing.OriginDeviceId = deviceCode;
        await _posDb.SaveChangesAsync(cancellationToken);
        onApplied();
    }

    private async Task ApplyProductAsync(
        Guid tenantId,
        string deviceCode,
        SyncChangeDto change,
        DateTime incomingTs,
        List<SyncConflictDto> conflicts,
        Action onApplied,
        Action onSkipped,
        CancellationToken cancellationToken)
    {
        var payload = change.Payload.Deserialize<ProductSyncPayload>(JsonOptions);
        if (payload is null || string.IsNullOrWhiteSpace(payload.Name))
        {
            onSkipped();
            return;
        }

        int? categoryId = null;
        if (payload.CategorySyncId.HasValue)
        {
            categoryId = await _posDb.Categories
                .IgnoreQueryFilters()
                .Where(c => c.TenantId == tenantId && c.SyncId == payload.CategorySyncId.Value)
                .Select(c => (int?)c.Id)
                .FirstOrDefaultAsync(cancellationToken);
        }

        int? supplierId = null;
        if (payload.SupplierSyncId.HasValue)
        {
            supplierId = await _posDb.Suppliers
                .IgnoreQueryFilters()
                .Where(s => s.TenantId == tenantId && s.SyncId == payload.SupplierSyncId.Value)
                .Select(s => (int?)s.Id)
                .FirstOrDefaultAsync(cancellationToken);
        }

        var existing = await _posDb.Products
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(p => p.SyncId == change.SyncId, cancellationToken);

        if (existing is not null && existing.TenantId != tenantId)
        {
            conflicts.Add(new SyncConflictDto(change.EntityType, change.SyncId, "tenant_mismatch", DateTime.UtcNow, incomingTs));
            return;
        }

        if (existing is null)
        {
            var entity = new Product(
                payload.Name,
                categoryId,
                supplierId,
                payload.DefaultPurchasePrice,
                payload.SellingPrice,
                payload.UnitsPerCarton,
                payload.CartonSellingPrice,
                payload.CartonPurchasePrice)
            {
                TenantId = tenantId,
                SyncId = change.SyncId,
                OriginDeviceId = deviceCode,
                IsDeleted = change.IsDeleted,
                DeletedAtUtc = change.IsDeleted ? incomingTs : null,
                CreatedAtUtc = incomingTs,
                LastModifiedAtUtc = incomingTs
            };
            _posDb.Products.Add(entity);
            await _posDb.SaveChangesAsync(cancellationToken);
            onApplied();
            return;
        }

        var serverTs = NormalizeUtc(existing.LastModifiedAtUtc ?? existing.CreatedAtUtc);
        if (incomingTs < serverTs)
        {
            conflicts.Add(new SyncConflictDto(change.EntityType, change.SyncId, "server_newer_last_write_wins", serverTs, incomingTs));
            return;
        }

        if (existing.Name == payload.Name.Trim()
            && existing.CategoryId == categoryId
            && existing.SupplierId == supplierId
            && existing.DefaultPurchasePrice == payload.DefaultPurchasePrice
            && existing.SellingPrice == payload.SellingPrice
            && existing.UnitsPerCarton == payload.UnitsPerCarton
            && existing.CartonSellingPrice == payload.CartonSellingPrice
            && existing.CartonPurchasePrice == payload.CartonPurchasePrice
            && existing.IsDeleted == change.IsDeleted)
        {
            onSkipped();
            return;
        }

        existing.UpdateDetails(
            payload.Name,
            categoryId,
            supplierId,
            payload.DefaultPurchasePrice,
            payload.SellingPrice,
            payload.UnitsPerCarton,
            payload.CartonSellingPrice,
            payload.CartonPurchasePrice);
        existing.IsDeleted = change.IsDeleted;
        existing.DeletedAtUtc = change.IsDeleted ? incomingTs : null;
        existing.OriginDeviceId = deviceCode;
        await _posDb.SaveChangesAsync(cancellationToken);
        onApplied();
    }

    private static int EntityOrder(string entityType) => entityType switch
    {
        SyncEntityTypes.Category => 1,
        SyncEntityTypes.Supplier => 2,
        SyncEntityTypes.Customer => 3,
        SyncEntityTypes.Product => 4,
        _ => 99
    };

    private static DateTime NormalizeUtc(DateTime dt) =>
        dt.Kind == DateTimeKind.Utc ? dt : DateTime.SpecifyKind(dt, DateTimeKind.Utc);

    private sealed record CategorySyncPayload(string Name, string? Description);
    private sealed record SupplierSyncPayload(string Name, string? ContactPerson, string? PhoneNumber, string? Address);
    private sealed record CustomerSyncPayload(string Name, string PhoneNumber, decimal OutstandingBalance);
    private sealed record ProductSyncPayload(
        string Name,
        Guid? CategorySyncId,
        Guid? SupplierSyncId,
        decimal DefaultPurchasePrice,
        decimal SellingPrice,
        int? UnitsPerCarton,
        decimal? CartonSellingPrice,
        decimal? CartonPurchasePrice);
}
