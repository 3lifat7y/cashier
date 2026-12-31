using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using PosSystem.Application.Common.Interfaces;

namespace PosSystem.Infrastructure.Services;

/// <summary>
/// Resolves the authenticated user details from the current HTTP context claims.
/// </summary>
public class CurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentUserService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public int? UserId
    {
        get
        {
            var user = _httpContextAccessor.HttpContext?.User;
            var moduleUserClaim = user?.FindFirst("gc_user_id")?.Value;
            if (int.TryParse(moduleUserClaim, out var gcId))
            {
                return gcId;
            }

            var userIdClaim = user?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(userIdClaim, out var id) ? id : null;
        }
    }

    public string? Username => _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.Name)?.Value;

    public string? Role
    {
        get
        {
            var role = _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.Role)?.Value;
            // Platform owners & admins automatically map to Admin within their tenant's module.
            if (role is "TenantOwner" or "TenantAdmin" or "SuperAdmin")
            {
                return "Admin";
            }

            return role;
        }
    }

    public bool IsAuthenticated => _httpContextAccessor.HttpContext?.User?.Identity?.IsAuthenticated ?? false;

    public Guid? TenantId => ParseGuidClaim("tenant_id");

    public Guid? BranchId => ParseGuidClaim("branch_id");

    public string? StoreName => _httpContextAccessor.HttpContext?.User?.FindFirst("store_name")?.Value;

    public string? BusinessType => _httpContextAccessor.HttpContext?.User?.FindFirst("business_type")?.Value;

    private Guid? ParseGuidClaim(string claimType)
    {
        var value = _httpContextAccessor.HttpContext?.User?.FindFirst(claimType)?.Value;
        return Guid.TryParse(value, out var id) ? id : null;
    }
}
