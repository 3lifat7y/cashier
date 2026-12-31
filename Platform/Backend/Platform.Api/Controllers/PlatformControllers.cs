using CashierPlatform.Core.Constants;
using CashierPlatform.Core.Contracts;
using CashierPlatform.Core.Options;
using CashierPlatform.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace CashierPlatform.Api.Controllers;

[ApiController]
[Route("api/platform/services")]
public class PlatformServicesController : ControllerBase
{
    private readonly IPlatformAdminService _adminService;

    public PlatformServicesController(IPlatformAdminService adminService)
    {
        _adminService = adminService;
    }

    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType(typeof(IReadOnlyList<ServiceDefinition>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetServices(CancellationToken cancellationToken)
    {
        var types = await _adminService.GetBusinessTypesAsync(cancellationToken);
        if (types.Count == 0)
        {
            return Ok(ServiceCatalog.All);
        }

        var result = types.Select(t => new ServiceDefinition(
            t.Key, t.NameAr, t.NameEn, t.DescriptionAr, t.Icon, t.RoutePrefix, t.IsAvailable, t.Features)).ToList();
        return Ok(result);
    }
}

[ApiController]
[Route("api/platform/auth")]
public class PlatformAuthController : ControllerBase
{
    private readonly IPlatformAuthService _authService;

    public PlatformAuthController(IPlatformAuthService authService)
    {
        _authService = authService;
    }

    /// <summary>
    /// 3-step onboarding registration: user info -> business type -> store/cashier info.
    /// </summary>
    [HttpPost("register")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> Register([FromBody] RegisterTenantRequest request, CancellationToken cancellationToken)
    {
        var response = await _authService.RegisterAsync(request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, response);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        var response = await _authService.LoginAsync(request, cancellationToken);
        return Ok(response);
    }
}

[ApiController]
[Route("api/platform/tenants")]
[Authorize]
public class TenantsController : ControllerBase
{
    private readonly IPlatformAuthService _authService;
    private readonly ICurrentTenantService _currentTenant;

    public TenantsController(IPlatformAuthService authService, ICurrentTenantService currentTenant)
    {
        _authService = authService;
        _currentTenant = currentTenant;
    }

    [HttpGet("me")]
    [ProducesResponseType(typeof(TenantSummaryDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyTenant(CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue)
        {
            return Unauthorized();
        }

        var tenant = await _authService.GetTenantSummaryAsync(_currentTenant.TenantId.Value, cancellationToken);
        return Ok(tenant);
    }

    [HttpPut("me")]
    [ProducesResponseType(typeof(TenantSummaryDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateMyTenant([FromBody] UpdateTenantProfileRequest request, CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue)
        {
            return Unauthorized();
        }

        var tenant = await _authService.UpdateTenantProfileAsync(_currentTenant.TenantId.Value, request, cancellationToken);
        return Ok(tenant);
    }
}

[ApiController]
[Route("api/platform/sync-devices")]
[Authorize]
public class SyncDevicesController : ControllerBase
{
    private readonly IPlatformAuthService _authService;
    private readonly ICurrentTenantService _currentTenant;

    public SyncDevicesController(IPlatformAuthService authService, ICurrentTenantService currentTenant)
    {
        _authService = authService;
        _currentTenant = currentTenant;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<SyncDeviceDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDevices(CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue)
        {
            return Unauthorized();
        }

        var devices = await _authService.GetSyncDevicesAsync(_currentTenant.TenantId.Value, cancellationToken);
        return Ok(devices);
    }

    [HttpPost]
    [ProducesResponseType(typeof(SyncDeviceDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> RegisterDevice([FromBody] RegisterSyncDeviceRequest request, CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue)
        {
            return Unauthorized();
        }

        var device = await _authService.RegisterSyncDeviceAsync(_currentTenant.TenantId.Value, request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, device);
    }
}

[ApiController]
[Route("api/platform/health")]
public class HealthController : ControllerBase
{
    private readonly PlatformOptions _platformOptions;

    public HealthController(IOptions<PlatformOptions> platformOptions)
    {
        _platformOptions = platformOptions.Value;
    }

    [HttpGet]
    [AllowAnonymous]
    public IActionResult GetHealth() => Ok(new
    {
        platform = _platformOptions.Name,
        runMode = _platformOptions.RunMode,
        status = "Healthy",
        timestampUtc = DateTime.UtcNow
    });
}
