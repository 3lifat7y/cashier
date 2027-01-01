using System.Security.Claims;
using CashierPlatform.Core.Constants;
using CashierPlatform.Core.Entities;
using CashierPlatform.Core.Services;
using Microsoft.EntityFrameworkCore;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Infrastructure.Persistence;

namespace CashierPlatform.Api.Modules;

/// <summary>
/// Provisions tenant-scoped GeneralCashier module data (owner AppUser + section claims)
/// so users onboarded on the Cashier platform enter the POS immediately with one unified JWT.
/// </summary>
public class GeneralCashierTenantProvisioner : ITenantModuleProvisioner
{
    private readonly ApplicationDbContext _posDb;

    public GeneralCashierTenantProvisioner(ApplicationDbContext posDb)
    {
        _posDb = posDb;
    }

    public string BusinessType => BusinessTypes.GeneralCashier;

    public async Task<IReadOnlyList<Claim>> ProvisionTenantAsync(
        Tenant tenant,
        Branch mainBranch,
        PlatformUser owner,
        CancellationToken cancellationToken = default)
    {
        var appUser = await EnsureModuleUserAsync(tenant, owner, cancellationToken);
        return BuildModuleClaims(appUser);
    }

    public async Task<IReadOnlyList<Claim>> GetUserClaimsAsync(
        Tenant tenant,
        PlatformUser user,
        CancellationToken cancellationToken = default)
    {
        var appUser = await EnsureModuleUserAsync(tenant, user, cancellationToken);
        return BuildModuleClaims(appUser);
    }

    private async Task<AppUser> EnsureModuleUserAsync(
        Tenant tenant,
        PlatformUser user,
        CancellationToken cancellationToken)
    {
        var normalizedPhone = AppUser.NormalizePhoneNumber(user.PhoneNumber);
        var existing = await _posDb.AppUsers
            .IgnoreQueryFilters()
            .Include(u => u.SectionPermissions)
            .FirstOrDefaultAsync(
                u => u.TenantId == tenant.Id && u.PhoneNumber == normalizedPhone,
                cancellationToken)
            ?? await _posDb.AppUsers
                .IgnoreQueryFilters()
                .Include(u => u.SectionPermissions)
                .FirstOrDefaultAsync(
                    u => u.PhoneNumber == normalizedPhone,
                    cancellationToken);

        if (existing is not null)
        {
            existing.TenantId = tenant.Id;
            if (existing.IsDeleted)
            {
                existing.IsDeleted = false;
                existing.DeletedAtUtc = null;
            }
            existing.Activate();
            existing.UpdateProfile(user.FullName, normalizedPhone);
            existing.SetPasswordHash(user.PasswordHash);
            await _posDb.SaveChangesAsync(cancellationToken);
            return existing;
        }

        var role = user.Role is PlatformRoles.TenantOwner or PlatformRoles.TenantAdmin or PlatformRoles.SuperAdmin
            ? Roles.Admin
            : Roles.User;

        var username = $"{normalizedPhone}-{tenant.Id.ToString("N")[..6]}";
        var appUser = new AppUser(username, normalizedPhone, user.FullName, user.PasswordHash, role)
        {
            TenantId = tenant.Id
        };

        _posDb.AppUsers.Add(appUser);
        await _posDb.SaveChangesAsync(cancellationToken);
        return appUser;
    }

    private static IReadOnlyList<Claim> BuildModuleClaims(AppUser appUser)
    {
        var claims = new List<Claim>
        {
            new("gc_user_id", appUser.Id.ToString()),
            new("gc_role", appUser.Role)
        };

        var sections = appUser.Role == Roles.Admin
            ? Sections.All
            : appUser.SectionPermissions.Select(p => p.SectionKey).ToArray();

        foreach (var section in sections)
        {
            claims.Add(new Claim("section", section));
        }

        return claims;
    }
}
