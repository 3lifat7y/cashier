using System.ComponentModel.DataAnnotations;

namespace CashierPlatform.Core.Contracts;

public sealed record RegisterTenantRequest(
    // Step 1: User info
    [Required, MinLength(2), MaxLength(150)] string FullName,
    [Required, MinLength(7), MaxLength(30)] string PhoneNumber,
    [Required, MinLength(6), MaxLength(100)] string Password,
    [EmailAddress, MaxLength(180)] string? Email,
    // Step 2: Business vertical / service
    [Required, MaxLength(60)] string BusinessType,
    // Step 3: Cashier / store info
    [Required, MinLength(2), MaxLength(150)] string StoreName,
    [MaxLength(30)] string? StorePhone,
    [MaxLength(300)] string? Address,
    [MaxLength(10)] string? Currency,
    [MaxLength(80)] string? TimeZoneId,
    [MaxLength(300)] string? ReceiptFooter);

public sealed record LoginRequest(
    [Required, MaxLength(30)] string PhoneNumber,
    [Required, MaxLength(100)] string Password);

public sealed record UpdateTenantProfileRequest(
    [Required, MinLength(2), MaxLength(150)] string StoreName,
    [MaxLength(30)] string? StorePhone,
    [MaxLength(300)] string? Address,
    [MaxLength(10)] string? Currency,
    [MaxLength(80)] string? TimeZoneId,
    [MaxLength(500)] string? LogoUrl,
    [MaxLength(300)] string? ReceiptFooter);

public sealed record RegisterSyncDeviceRequest(
    [Required, MinLength(2), MaxLength(120)] string DeviceName,
    [MaxLength(40)] string? Platform,
    Guid? BranchId);

public sealed record TenantSummaryDto(
    Guid Id,
    string StoreName,
    string Slug,
    string BusinessType,
    string RoutePrefix,
    string? StorePhone,
    string? Address,
    string Currency,
    string TimeZoneId,
    string? LogoUrl,
    string? ReceiptFooter,
    string PlanCode,
    IReadOnlyList<string> EnabledModules);

public sealed record UserSummaryDto(
    Guid Id,
    string FullName,
    string PhoneNumber,
    string? Email,
    string Role,
    Guid? DefaultBranchId);

public sealed record BranchSummaryDto(
    Guid Id,
    string Name,
    string Code,
    bool IsMainBranch);

public sealed record AuthResponse(
    string AccessToken,
    DateTime ExpiresAtUtc,
    UserSummaryDto User,
    TenantSummaryDto Tenant,
    BranchSummaryDto Branch,
    string RedirectRoute,
    bool HasActiveSubscription = false,
    string LastPaymentStatus = "None",
    string? LastPaymentNote = null,
    string? LastPaymentPlanName = null);

public sealed record TenantAccessStateDto(
    bool HasActiveSubscription,
    string RedirectRoute,
    string LastPaymentStatus,
    string? LastPaymentNote,
    string? LastPaymentPlanName,
    string? CurrentPlanName,
    string? SubscriptionStatus);

public sealed record SyncDeviceDto(
    Guid Id,
    string DeviceCode,
    string DeviceName,
    string Platform,
    Guid? BranchId,
    DateTime? LastSyncedAtUtc,
    long LastPulledVersion,
    bool IsActive);
