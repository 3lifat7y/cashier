using CashierPlatform.Core.Constants;
using CashierPlatform.Core.Contracts;
using CashierPlatform.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CashierPlatform.Api.Controllers;

[ApiController]
[Route("api/platform")]
public class PlatformCatalogController : ControllerBase
{
    private readonly IPlatformAdminService _adminService;
    private readonly ICurrentTenantService _currentTenant;
    private readonly IWebHostEnvironment _environment;

    private static readonly string[] AllowedProofExtensions = [".png", ".jpg", ".jpeg", ".webp", ".pdf"];

    public PlatformCatalogController(
        IPlatformAdminService adminService,
        ICurrentTenantService currentTenant,
        IWebHostEnvironment environment)
    {
        _adminService = adminService;
        _currentTenant = currentTenant;
        _environment = environment;
    }

    [HttpGet("plans")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPlans(CancellationToken cancellationToken) =>
        Ok(await _adminService.GetPublicPlansAsync(cancellationToken));

    [HttpGet("payment-methods")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPaymentMethods(CancellationToken cancellationToken) =>
        Ok(await _adminService.GetPublicPaymentMethodsAsync(cancellationToken));

    [HttpGet("settings/public")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPublicSettings(CancellationToken cancellationToken) =>
        Ok(await _adminService.GetGeneralSettingsAsync(cancellationToken));

    [HttpGet("business-types")]
    [AllowAnonymous]
    public async Task<IActionResult> GetBusinessTypes(CancellationToken cancellationToken) =>
        Ok(await _adminService.GetBusinessTypesAsync(cancellationToken));

    [HttpGet("tenants/me/subscription")]
    [Authorize]
    public async Task<IActionResult> GetMySubscription(CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue) return Unauthorized();
        var sub = await _adminService.GetCurrentTenantSubscriptionAsync(_currentTenant.TenantId.Value, cancellationToken);
        return Ok(sub);
    }

    [HttpGet("tenants/me/access-state")]
    [Authorize]
    public async Task<IActionResult> GetMyAccessState(CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue) return Unauthorized();
        var state = await _adminService.GetTenantAccessStateAsync(_currentTenant.TenantId.Value, cancellationToken);
        return Ok(state);
    }

    [HttpPost("tenants/me/subscribe/trial")]
    [Authorize]
    public async Task<IActionResult> ActivateTrial([FromBody] ActivateTrialRequest? request, CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue) return Unauthorized();
        var sub = await _adminService.ActivateTrialAsync(_currentTenant.TenantId.Value, request?.PlanId, cancellationToken);
        return Ok(sub);
    }

    [HttpGet("tenants/me/payments")]
    [Authorize]
    public async Task<IActionResult> GetMyPayments(CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue) return Unauthorized();
        return Ok(await _adminService.GetTenantPaymentsAsync(_currentTenant.TenantId.Value, cancellationToken));
    }

    [HttpPost("tenants/me/payments/manual")]
    [Authorize]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> SubmitManualPayment(
        [FromForm] Guid planId,
        [FromForm] Guid paymentMethodId,
        [FromForm] string? referenceNumber,
        [FromForm] string? customerNotes,
        IFormFile? proofFile,
        CancellationToken cancellationToken)
    {
        if (!_currentTenant.TenantId.HasValue) return Unauthorized();

        string? storedPath = null;
        string? originalFileName = null;

        if (proofFile is { Length: > 0 })
        {
            var ext = Path.GetExtension(proofFile.FileName).ToLowerInvariant();
            if (!AllowedProofExtensions.Contains(ext))
            {
                return BadRequest(new { detail = "صيغة الملف غير مدعومة. المسموح: PNG, JPG, WEBP, PDF." });
            }

            var proofsDir = Path.Combine(_environment.ContentRootPath, "App_Data", "payment-proofs");
            Directory.CreateDirectory(proofsDir);
            var safeName = $"{Guid.NewGuid():N}{ext}";
            storedPath = Path.Combine(proofsDir, safeName);
            originalFileName = Path.GetFileName(proofFile.FileName);

            await using var stream = System.IO.File.Create(storedPath);
            await proofFile.CopyToAsync(stream, cancellationToken);
        }

        var result = await _adminService.SubmitManualPaymentAsync(
            _currentTenant.TenantId.Value,
            new SubmitManualPaymentDto(planId, paymentMethodId, referenceNumber, customerNotes, originalFileName, storedPath),
            cancellationToken);

        return StatusCode(StatusCodes.Status201Created, result);
    }
}

[ApiController]
[Route("api/platform/admin")]
[Authorize(Roles = PlatformRoles.SuperAdmin)]
public class AdminController : ControllerBase
{
    private readonly IPlatformAdminService _adminService;
    private readonly ICurrentTenantService _currentTenant;

    public AdminController(IPlatformAdminService adminService, ICurrentTenantService currentTenant)
    {
        _adminService = adminService;
        _currentTenant = currentTenant;
    }

    [HttpGet("overview")]
    public async Task<IActionResult> GetOverview(CancellationToken cancellationToken) =>
        Ok(await _adminService.GetOverviewAsync(cancellationToken));

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] string? businessType,
        CancellationToken cancellationToken) =>
        Ok(await _adminService.GetUsersAsync(search, status, businessType, cancellationToken));

    [HttpGet("users/{userId:guid}")]
    public async Task<IActionResult> GetUserCard(Guid userId, CancellationToken cancellationToken) =>
        Ok(await _adminService.GetUserCardAsync(userId, cancellationToken));

    [HttpPost("users")]
    public async Task<IActionResult> CreateUser([FromBody] AdminCreateUserRequest request, CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created, await _adminService.CreateUserAsync(request, cancellationToken));

    [HttpPut("users/{userId:guid}")]
    public async Task<IActionResult> UpdateUser(Guid userId, [FromBody] AdminUpdateUserRequest request, CancellationToken cancellationToken) =>
        Ok(await _adminService.UpdateUserAsync(userId, request, cancellationToken));

    [HttpDelete("users/{userId:guid}")]
    public async Task<IActionResult> DeleteUser(Guid userId, CancellationToken cancellationToken)
    {
        await _adminService.DeleteUserAsync(userId, cancellationToken);
        return NoContent();
    }

    [HttpPost("tenants/{tenantId:guid}/subscription")]
    public async Task<IActionResult> ManageSubscription(Guid tenantId, [FromBody] ChangeSubscriptionRequest request, CancellationToken cancellationToken) =>
        Ok(await _adminService.ManageSubscriptionAsync(tenantId, request, cancellationToken));

    [HttpGet("plans")]
    public async Task<IActionResult> GetAllPlans(CancellationToken cancellationToken) =>
        Ok(await _adminService.GetAllPlansAsync(cancellationToken));

    [HttpPost("plans")]
    public async Task<IActionResult> CreatePlan([FromBody] UpsertPlanRequest request, CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created, await _adminService.CreatePlanAsync(request, cancellationToken));

    [HttpPut("plans/{planId:guid}")]
    public async Task<IActionResult> UpdatePlan(Guid planId, [FromBody] UpsertPlanRequest request, CancellationToken cancellationToken) =>
        Ok(await _adminService.UpdatePlanAsync(planId, request, cancellationToken));

    [HttpGet("payment-methods")]
    public async Task<IActionResult> GetAllPaymentMethods(CancellationToken cancellationToken) =>
        Ok(await _adminService.GetAllPaymentMethodsAsync(cancellationToken));

    [HttpPost("payment-methods")]
    public async Task<IActionResult> CreatePaymentMethod([FromBody] UpsertPaymentMethodRequest request, CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created, await _adminService.CreatePaymentMethodAsync(request, cancellationToken));

    [HttpPut("payment-methods/{methodId:guid}")]
    public async Task<IActionResult> UpdatePaymentMethod(Guid methodId, [FromBody] UpsertPaymentMethodRequest request, CancellationToken cancellationToken) =>
        Ok(await _adminService.UpdatePaymentMethodAsync(methodId, request, cancellationToken));

    [HttpGet("payments")]
    public async Task<IActionResult> GetPayments([FromQuery] string? status, CancellationToken cancellationToken) =>
        Ok(await _adminService.GetPaymentsAsync(status, cancellationToken));

    [HttpPost("payments/{paymentId:guid}/review")]
    public async Task<IActionResult> ReviewPayment(Guid paymentId, [FromBody] ReviewPaymentRequest request, CancellationToken cancellationToken)
    {
        if (!_currentTenant.UserId.HasValue) return Unauthorized();
        return Ok(await _adminService.ReviewPaymentAsync(paymentId, _currentTenant.UserId.Value, request, cancellationToken));
    }

    [HttpGet("payments/{paymentId:guid}/proof")]
    public async Task<IActionResult> GetPaymentProof(Guid paymentId, CancellationToken cancellationToken)
    {
        var file = await _adminService.GetPaymentProofFileAsync(paymentId, cancellationToken);
        if (file is null) return NotFound();

        var ext = Path.GetExtension(file.Value.FileName).ToLowerInvariant();
        var contentType = ext switch
        {
            ".png" => "image/png",
            ".jpg" or ".jpeg" => "image/jpeg",
            ".webp" => "image/webp",
            ".pdf" => "application/pdf",
            _ => "application/octet-stream"
        };

        return PhysicalFile(file.Value.Path, contentType, file.Value.FileName);
    }

    [HttpGet("settings")]
    public async Task<IActionResult> GetSettings(CancellationToken cancellationToken) =>
        Ok(await _adminService.GetGeneralSettingsAsync(cancellationToken));

    [HttpPut("settings")]
    public async Task<IActionResult> UpdateSettings([FromBody] GeneralSettingsDto dto, CancellationToken cancellationToken) =>
        Ok(await _adminService.UpdateGeneralSettingsAsync(dto, cancellationToken));

    [HttpGet("business-types")]
    public async Task<IActionResult> GetBusinessTypes(CancellationToken cancellationToken) =>
        Ok(await _adminService.GetBusinessTypesAsync(cancellationToken));

    [HttpPut("business-types/{id:guid}")]
    public async Task<IActionResult> UpdateBusinessType(Guid id, [FromBody] UpdateBusinessTypeRequest request, CancellationToken cancellationToken) =>
        Ok(await _adminService.UpdateBusinessTypeAsync(id, request, cancellationToken));
}
