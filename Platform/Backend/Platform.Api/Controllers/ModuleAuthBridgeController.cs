using System.Security.Claims;
using CashierPlatform.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PosSystem.Domain.Constants;

namespace CashierPlatform.Api.Controllers;

/// <summary>
/// Compatibility endpoint bridging GeneralCashier module /api/v1/auth/me calls
/// to the unified Cashier Platform JWT session.
/// </summary>
[ApiController]
[Route("api/v1/auth")]
[Authorize]
public class ModuleAuthBridgeController : ControllerBase
{
    private readonly ICurrentTenantService _currentTenant;

    public ModuleAuthBridgeController(ICurrentTenantService currentTenant)
    {
        _currentTenant = currentTenant;
    }

    [HttpGet("me")]
    public IActionResult GetCurrentOperator()
    {
        var gcUserIdRaw = User.FindFirst("gc_user_id")?.Value;
        var userId = int.TryParse(gcUserIdRaw, out var parsedId) ? parsedId : 0;
        var role = User.FindFirst("gc_role")?.Value
            ?? (User.IsInRole("TenantOwner") || User.IsInRole("TenantAdmin") || User.IsInRole("SuperAdmin")
                ? Roles.Admin
                : Roles.User);

        var sections = role == Roles.Admin
            ? Sections.All.ToArray()
            : User.FindAll("section").Select(c => c.Value).Distinct().ToArray();

        return Ok(new
        {
            userId,
            username = User.FindFirst(ClaimTypes.MobilePhone)?.Value ?? string.Empty,
            fullName = User.FindFirst(ClaimTypes.Name)?.Value ?? string.Empty,
            phoneNumber = User.FindFirst(ClaimTypes.MobilePhone)?.Value ?? string.Empty,
            role,
            assignedSections = sections,
            tenantId = _currentTenant.TenantId,
            storeName = User.FindFirst("store_name")?.Value ?? "cashier",
            businessType = _currentTenant.BusinessType ?? "GeneralCashier"
        });
    }
}
