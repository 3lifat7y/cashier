using System.Security.Claims;
using Microsoft.AspNetCore.Http;

namespace CashierPlatform.Core.Services;

public interface ICurrentTenantService
{
    Guid? UserId { get; }
    Guid? TenantId { get; }
    Guid? BranchId { get; }
    string? BusinessType { get; }
    string? Role { get; }
    bool IsAuthenticated { get; }
}

public class CurrentTenantService : ICurrentTenantService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentTenantService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    private ClaimsPrincipal? User => _httpContextAccessor.HttpContext?.User;

    public bool IsAuthenticated => User?.Identity?.IsAuthenticated == true;

    public Guid? UserId => ParseGuid(ClaimTypes.NameIdentifier) ?? ParseGuid("sub");

    public Guid? TenantId => ParseGuid("tenant_id");

    public Guid? BranchId => ParseGuid("branch_id");

    public string? BusinessType => User?.FindFirst("business_type")?.Value;

    public string? Role => User?.FindFirst(ClaimTypes.Role)?.Value;

    private Guid? ParseGuid(string claimType)
    {
        var value = User?.FindFirst(claimType)?.Value;
        return Guid.TryParse(value, out var id) ? id : null;
    }
}
