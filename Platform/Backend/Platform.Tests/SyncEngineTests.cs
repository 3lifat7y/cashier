using System.Text.Json;
using CashierPlatform.Api.Modules;
using CashierPlatform.Core.Constants;
using CashierPlatform.Core.Entities;
using CashierPlatform.Core.Persistence;
using CashierPlatform.Core.Sync;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Infrastructure.Persistence;
using PosSystem.Infrastructure.Persistence.Interceptors;

namespace CashierPlatform.Tests;

public class SyncEngineTests : IDisposable
{
    private readonly SqliteConnection _platformConn;
    private readonly SqliteConnection _posConn;
    private readonly PlatformDbContext _platformDb;
    private readonly ApplicationDbContext _posDb;
    private readonly GeneralCashierSyncService _syncService;

    public SyncEngineTests()
    {
        _platformConn = new SqliteConnection("DataSource=:memory:");
        _platformConn.Open();
        _platformDb = new PlatformDbContext(
            new DbContextOptionsBuilder<PlatformDbContext>().UseSqlite(_platformConn).Options);
        _platformDb.Database.EnsureCreated();

        _posConn = new SqliteConnection("DataSource=:memory:");
        _posConn.Open();
        var interceptor = new AuditableEntitySaveChangesInterceptor(new SystemUserService(), new SystemClock());
        _posDb = new ApplicationDbContext(
            new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_posConn).Options,
            interceptor);
        _posDb.Database.EnsureCreated();

        _syncService = new GeneralCashierSyncService(_posDb, _platformDb);
    }

    [Fact]
    public async Task PushAndPull_IsIdempotent_ResolvesFkBySyncId_AndIsolatesTenants()
    {
        var tenantA = new Tenant { StoreName = "Store A", Slug = "store-a", BusinessType = BusinessTypes.GeneralCashier };
        var tenantB = new Tenant { StoreName = "Store B", Slug = "store-b", BusinessType = BusinessTypes.GeneralCashier };
        _platformDb.Tenants.AddRange(tenantA, tenantB);
        await _platformDb.SaveChangesAsync();

        var catSyncId = Guid.NewGuid();
        var prodSyncId = Guid.NewGuid();
        var t1 = DateTime.UtcNow.AddMinutes(-5);

        var pushRequest = new SyncPushRequest("D01",
        [
            new SyncChangeDto(
                SyncEntityTypes.Product,
                prodSyncId,
                1,
                false,
                t1,
                JsonSerializer.SerializeToElement(new
                {
                    name = "لبن كامل الدسم",
                    categorySyncId = catSyncId,
                    supplierSyncId = (Guid?)null,
                    defaultPurchasePrice = 25m,
                    sellingPrice = 32m,
                    unitsPerCarton = 12,
                    cartonSellingPrice = 370m,
                    cartonPurchasePrice = 290m
                })),
            new SyncChangeDto(
                SyncEntityTypes.Category,
                catSyncId,
                1,
                false,
                t1,
                JsonSerializer.SerializeToElement(new { name = "ألبان", description = "منتجات طازجة" }))
        ]);

        // First push applies both (Category ordered before Product automatically)
        var first = await _syncService.PushAsync(tenantA.Id, pushRequest);
        first.Applied.Should().Be(2);
        first.Skipped.Should().Be(0);
        first.Conflicts.Should().BeEmpty();

        // Re-pushing exact same changes is idempotent
        var second = await _syncService.PushAsync(tenantA.Id, pushRequest);
        second.Applied.Should().Be(0);
        second.Skipped.Should().Be(2);

        // Tenant B cannot pull Tenant A data
        var pullB = await _syncService.PullAsync(tenantB.Id, null);
        pullB.Changes.Should().BeEmpty();

        // Tenant A pulls both Category & Product with resolved CategorySyncId
        var pullA = await _syncService.PullAsync(tenantA.Id, null);
        pullA.Changes.Should().HaveCount(2);
        pullA.Changes.Any(c => c.EntityType == SyncEntityTypes.Category && c.SyncId == catSyncId).Should().BeTrue();
        pullA.Changes.Any(c => c.EntityType == SyncEntityTypes.Product && c.SyncId == prodSyncId).Should().BeTrue();

        // Tenant B cannot overwrite Tenant A's SyncId (strict tenant mismatch conflict)
        var crossTenantAttempt = await _syncService.PushAsync(tenantB.Id, new SyncPushRequest("D01",
        [
            new SyncChangeDto(
                SyncEntityTypes.Category,
                catSyncId,
                2,
                false,
                DateTime.UtcNow,
                JsonSerializer.SerializeToElement(new { name = "اختراق", description = "غير مسموح" }))
        ]));
        crossTenantAttempt.Applied.Should().Be(0);
        crossTenantAttempt.Conflicts.Should().ContainSingle(c => c.Reason == "tenant_mismatch");

        // Older timestamp push triggers Last-Write-Wins conflict without overwriting
        var staleAttempt = await _syncService.PushAsync(tenantA.Id, new SyncPushRequest("D02",
        [
            new SyncChangeDto(
                SyncEntityTypes.Category,
                catSyncId,
                2,
                false,
                t1.AddMinutes(-30),
                JsonSerializer.SerializeToElement(new { name = "اسم قديم", description = (string?)null }))
        ]));
        staleAttempt.Conflicts.Should().ContainSingle(c => c.Reason == "server_newer_last_write_wins");

        // Soft delete propagates on Pull
        var deleteAttempt = await _syncService.PushAsync(tenantA.Id, new SyncPushRequest("D01",
        [
            new SyncChangeDto(
                SyncEntityTypes.Category,
                catSyncId,
                3,
                true,
                DateTime.UtcNow,
                JsonSerializer.SerializeToElement(new { name = "ألبان", description = "منتجات طازجة" }))
        ]));
        deleteAttempt.Applied.Should().Be(1);

        var afterDelete = await _syncService.PullAsync(tenantA.Id, t1);
        afterDelete.Changes.Should().Contain(c => c.SyncId == catSyncId && c.IsDeleted);
    }

    public void Dispose()
    {
        _posDb.Dispose();
        _posConn.Dispose();
        _platformDb.Dispose();
        _platformConn.Dispose();
    }

    private sealed class SystemUserService : ICurrentUserService
    {
        public int? UserId => null;
        public string? Username => "sync-test";
        public string? Role => "Admin";
        public bool IsAuthenticated => true;
    }

    private sealed class SystemClock : IDateTimeProvider
    {
        public DateTime UtcNow => DateTime.UtcNow;
    }
}
