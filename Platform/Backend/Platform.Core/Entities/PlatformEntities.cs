namespace CashierPlatform.Core.Entities;

/// <summary>
/// Base entity for platform records using client-safe Guid keys and sync metadata
/// so offline SQLite clients and cloud SQL Server can synchronize without ID collisions.
/// </summary>
public abstract class BasePlatformEntity
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime? LastModifiedAtUtc { get; set; }

    public bool IsDeleted { get; set; }

    public DateTime? DeletedAtUtc { get; set; }

    public string? OriginDeviceId { get; set; }

    public long SyncVersion { get; set; } = 1;
}

public class Tenant : BasePlatformEntity
{
    public string StoreName { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string BusinessType { get; set; } = Constants.BusinessTypes.GeneralCashier;

    public string? StorePhone { get; set; }

    public string? Address { get; set; }

    public string Currency { get; set; } = "EGP";

    public string TimeZoneId { get; set; } = "Africa/Cairo";

    public string? LogoUrl { get; set; }

    public string? ReceiptFooter { get; set; }

    public bool IsActive { get; set; } = true;

    public string PlanCode { get; set; } = "Starter";

    public ICollection<Branch> Branches { get; set; } = [];

    public ICollection<PlatformUser> Users { get; set; } = [];

    public ICollection<TenantModule> Modules { get; set; } = [];

    public ICollection<SyncDevice> SyncDevices { get; set; } = [];
}

public class Branch : BasePlatformEntity
{
    public Guid TenantId { get; set; }

    public Tenant Tenant { get; set; } = null!;

    public string Name { get; set; } = string.Empty;

    public string Code { get; set; } = "MAIN";

    public string? Phone { get; set; }

    public string? Address { get; set; }

    public bool IsMainBranch { get; set; }

    public bool IsActive { get; set; } = true;
}

public class PlatformUser : BasePlatformEntity
{
    public Guid TenantId { get; set; }

    public Tenant Tenant { get; set; } = null!;

    public Guid? DefaultBranchId { get; set; }

    public Branch? DefaultBranch { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string PhoneNumber { get; set; } = string.Empty;

    public string? Email { get; set; }

    public string PasswordHash { get; set; } = string.Empty;

    public string Role { get; set; } = Constants.PlatformRoles.TenantOwner;

    public bool IsActive { get; set; } = true;

    public DateTime? LastLoginAtUtc { get; set; }
}

public class TenantModule : BasePlatformEntity
{
    public Guid TenantId { get; set; }

    public Tenant Tenant { get; set; } = null!;

    public string ModuleKey { get; set; } = string.Empty;

    public bool IsEnabled { get; set; } = true;
}

public class SyncDevice : BasePlatformEntity
{
    public Guid TenantId { get; set; }

    public Tenant Tenant { get; set; } = null!;

    public Guid? BranchId { get; set; }

    public Branch? Branch { get; set; }

    /// <summary>
    /// Short unique code per device (e.g. D01, D02) used to prefix offline invoice numbers.
    /// </summary>
    public string DeviceCode { get; set; } = "D01";

    public string DeviceName { get; set; } = string.Empty;

    public string Platform { get; set; } = "Desktop";

    public DateTime? LastSyncedAtUtc { get; set; }

    public long LastPulledVersion { get; set; }

    public bool IsActive { get; set; } = true;
}
