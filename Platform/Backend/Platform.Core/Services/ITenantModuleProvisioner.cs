using System.Security.Claims;
using CashierPlatform.Core.Entities;

namespace CashierPlatform.Core.Services;

/// <summary>
/// Extension hook implemented by business vertical modules (GeneralCashier, Perfumes, Restaurant, etc.)
/// to provision tenant-scoped module data and contribute module claims to the unified platform JWT.
/// </summary>
public interface ITenantModuleProvisioner
{
    string BusinessType { get; }

    Task<IReadOnlyList<Claim>> ProvisionTenantAsync(
        Tenant tenant,
        Branch mainBranch,
        PlatformUser owner,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Claim>> GetUserClaimsAsync(
        Tenant tenant,
        PlatformUser user,
        CancellationToken cancellationToken = default);
}
