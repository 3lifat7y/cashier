using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace CashierPlatform.Core.Sync;

public static class SyncEntityTypes
{
    public const string Category = "Category";
    public const string Supplier = "Supplier";
    public const string Customer = "Customer";
    public const string Product = "Product";

    public static readonly string[] All = [Category, Supplier, Customer, Product];
}

public sealed record SyncChangeDto(
    [Required] string EntityType,
    Guid SyncId,
    long SyncVersion,
    bool IsDeleted,
    DateTime UpdatedAtUtc,
    JsonElement Payload);

public sealed record SyncPushRequest(
    [Required, MaxLength(20)] string DeviceCode,
    [Required] IReadOnlyList<SyncChangeDto> Changes);

public sealed record SyncConflictDto(
    string EntityType,
    Guid SyncId,
    string Reason,
    DateTime ServerUpdatedAtUtc,
    DateTime IncomingUpdatedAtUtc);

public sealed record SyncPushResponse(
    Guid TenantId,
    string DeviceCode,
    int Applied,
    int Skipped,
    IReadOnlyList<SyncConflictDto> Conflicts,
    DateTime ServerTimestampUtc);

public sealed record SyncPullResponse(
    Guid TenantId,
    DateTime? SinceUtc,
    DateTime ServerTimestampUtc,
    IReadOnlyList<SyncChangeDto> Changes);

public sealed record SyncStatusResponse(
    Guid TenantId,
    string RunMode,
    string DatabaseProvider,
    int RegisteredDevicesCount,
    int PendingChangesSupportedEntities,
    DateTime ServerTimestampUtc);

public interface ISyncEngine
{
    Task<SyncPushResponse> PushAsync(Guid tenantId, SyncPushRequest request, CancellationToken cancellationToken = default);
    Task<SyncPullResponse> PullAsync(Guid tenantId, DateTime? sinceUtc, CancellationToken cancellationToken = default);
}
