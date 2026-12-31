namespace PosSystem.Domain.Common;

/// <summary>
/// Base class for domain entities requiring audit timestamps and tracking.
/// </summary>
/// <typeparam name="TKey">Type of primary key.</typeparam>
public abstract class AuditableEntity<TKey> : BaseEntity<TKey>
{
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public int? CreatedByUserId { get; set; }

    public DateTime? LastModifiedAtUtc { get; set; }

    public int? LastModifiedByUserId { get; set; }

    public bool IsDeleted { get; set; } = false;

    public DateTime? DeletedAtUtc { get; set; }

    public int? DeletedByUserId { get; set; }

    /// <summary>
    /// Owning platform tenant ID for multi-tenant isolation. Nullable for legacy single-store records.
    /// </summary>
    public Guid? TenantId { get; set; }

    /// <summary>
    /// Client-safe globally unique identifier used for conflict-free offline SQLite synchronization.
    /// </summary>
    public Guid SyncId { get; set; } = Guid.NewGuid();

    public long SyncVersion { get; set; } = 1;

    public string? OriginDeviceId { get; set; }
}
