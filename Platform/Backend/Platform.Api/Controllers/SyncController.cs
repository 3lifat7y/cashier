using CashierPlatform.Core.Options;
using CashierPlatform.Core.Persistence;
using CashierPlatform.Core.Services;
using CashierPlatform.Core.Sync;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace CashierPlatform.Api.Controllers;

[ApiController]
[Route("api/platform/sync")]
[Authorize]
public class SyncController : ControllerBase
{
    private readonly ISyncEngine _syncEngine;
    private readonly ICurrentTenantService _currentTenant;
    private readonly PlatformDbContext _platformDb;
    private readonly PlatformOptions _platformOptions;

    public SyncController(
        ISyncEngine syncEngine,
        ICurrentTenantService currentTenant,
        PlatformDbContext platformDb,
        IOptions<PlatformOptions> platformOptions)
    {
        _syncEngine = syncEngine;
        _currentTenant = currentTenant;
        _platformDb = platformDb;
        _platformOptions = platformOptions.Value;
    }

    [HttpGet("status")]
    [ProducesResponseType(typeof(SyncStatusResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetStatus(CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue)
        {
            return Unauthorized();
        }

        var devicesCount = await _platformDb.SyncDevices
            .CountAsync(d => d.TenantId == _currentTenant.TenantId.Value, cancellationToken);

        return Ok(new SyncStatusResponse(
            _currentTenant.TenantId.Value,
            _platformOptions.RunMode,
            _platformOptions.DatabaseProvider,
            devicesCount,
            SyncEntityTypes.All.Length,
            DateTime.UtcNow));
    }

    [HttpPost("push")]
    [ProducesResponseType(typeof(SyncPushResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Push([FromBody] SyncPushRequest request, CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue)
        {
            return Unauthorized();
        }

        var result = await _syncEngine.PushAsync(_currentTenant.TenantId.Value, request, cancellationToken);
        return Ok(result);
    }

    [HttpGet("pull")]
    [ProducesResponseType(typeof(SyncPullResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Pull([FromQuery] DateTime? sinceUtc, CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue)
        {
            return Unauthorized();
        }

        var result = await _syncEngine.PullAsync(_currentTenant.TenantId.Value, sinceUtc, cancellationToken);
        return Ok(result);
    }
}
