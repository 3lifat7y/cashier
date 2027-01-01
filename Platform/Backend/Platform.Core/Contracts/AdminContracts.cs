using System.ComponentModel.DataAnnotations;

namespace CashierPlatform.Core.Contracts;

public sealed record AdminDashboardOverviewDto(
    int TotalUsers,
    int TotalStores,
    int ActiveSubscriptions,
    int TrialSubscriptions,
    int GracePeriodSubscriptions,
    int ExpiredSubscriptions,
    int SuspendedSubscriptions,
    int PendingPaymentsCount,
    decimal TotalRevenue,
    decimal MonthlyRevenue,
    string Currency);

public sealed record SubscriptionPlanDto(
    Guid Id,
    string Code,
    string NameAr,
    string DescriptionAr,
    decimal Price,
    string Currency,
    int DurationDays,
    string? TermsAr,
    IReadOnlyList<string> Features,
    int MaxBranches,
    int MaxUsers,
    int MaxDevices,
    bool AllowOfflineSync,
    bool IsActive,
    bool IsHidden,
    bool IsTrialPlan,
    int SortOrder);

public sealed record UpsertPlanRequest(
    [Required, MaxLength(50)] string Code,
    [Required, MinLength(2), MaxLength(120)] string NameAr,
    [MaxLength(500)] string? DescriptionAr,
    [Range(0, 1000000)] decimal Price,
    [Required, MaxLength(10)] string Currency,
    [Range(1, 3650)] int DurationDays,
    [MaxLength(2000)] string? TermsAr,
    IReadOnlyList<string>? Features,
    [Range(1, 1000)] int MaxBranches,
    [Range(1, 10000)] int MaxUsers,
    [Range(1, 10000)] int MaxDevices,
    bool AllowOfflineSync,
    bool IsActive,
    bool IsHidden,
    bool IsTrialPlan,
    int SortOrder);

public sealed record PaymentMethodDto(
    Guid Id,
    string Code,
    string NameAr,
    string FlowType,
    string? InstructionsAr,
    string? GatewayProvider,
    string? AccountInfo,
    int SortOrder,
    bool IsActive);

public sealed record UpsertPaymentMethodRequest(
    [Required, MaxLength(50)] string Code,
    [Required, MinLength(2), MaxLength(120)] string NameAr,
    [Required, MaxLength(20)] string FlowType,
    [MaxLength(2000)] string? InstructionsAr,
    [MaxLength(80)] string? GatewayProvider,
    [MaxLength(300)] string? AccountInfo,
    int SortOrder,
    bool IsActive);

public sealed record TenantSubscriptionDto(
    Guid Id,
    Guid TenantId,
    Guid PlanId,
    string PlanCode,
    string PlanNameAr,
    string Status,
    DateTime StartsAtUtc,
    DateTime ExpiresAtUtc,
    DateTime? GraceEndsAtUtc,
    int DaysRemaining,
    int MaxBranches,
    int MaxUsers,
    int MaxDevices,
    bool AllowOfflineSync,
    string? Notes);

public sealed record SubscriptionPaymentDto(
    Guid Id,
    Guid TenantId,
    string StoreName,
    Guid PlanId,
    string PlanNameAr,
    Guid? PaymentMethodId,
    string? PaymentMethodNameAr,
    decimal Amount,
    string Currency,
    string FlowType,
    string Status,
    string? ReferenceNumber,
    string? ProofFileName,
    bool HasProof,
    string? CustomerNotes,
    string? AdminNotes,
    DateTime CreatedAtUtc,
    DateTime? ReviewedAtUtc);

public sealed record AdminUserListItemDto(
    Guid UserId,
    Guid TenantId,
    string FullName,
    string PhoneNumber,
    string? Email,
    string Role,
    bool IsUserActive,
    string StoreName,
    string BusinessType,
    bool IsTenantActive,
    string? PlanNameAr,
    string? SubscriptionStatus,
    DateTime? ExpiresAtUtc,
    int DevicesCount,
    decimal TotalPaid);

public sealed record AdminUserCardDto(
    Guid UserId,
    Guid TenantId,
    string FullName,
    string PhoneNumber,
    string? Email,
    string Role,
    bool IsUserActive,
    DateTime CreatedAtUtc,
    DateTime? LastLoginAtUtc,
    string StoreName,
    string BusinessType,
    string? StorePhone,
    string? Address,
    string Currency,
    bool IsTenantActive,
    TenantSubscriptionDto? CurrentSubscription,
    IReadOnlyList<SyncDeviceDto> Devices,
    IReadOnlyList<SubscriptionPaymentDto> Payments);

public sealed record AdminCreateUserRequest(
    [Required, MinLength(2), MaxLength(150)] string FullName,
    [Required, MinLength(7), MaxLength(30)] string PhoneNumber,
    [Required, MinLength(6), MaxLength(100)] string Password,
    [EmailAddress, MaxLength(180)] string? Email,
    [Required, MaxLength(40)] string Role,
    [Required, MinLength(2), MaxLength(150)] string StoreName,
    [Required, MaxLength(60)] string BusinessType,
    [MaxLength(30)] string? StorePhone,
    [MaxLength(300)] string? Address,
    Guid? PlanId);

public sealed record AdminUpdateUserRequest(
    [Required, MinLength(2), MaxLength(150)] string FullName,
    [Required, MinLength(7), MaxLength(30)] string PhoneNumber,
    [EmailAddress, MaxLength(180)] string? Email,
    [Required, MaxLength(40)] string Role,
    bool IsActive,
    [Required, MinLength(2), MaxLength(150)] string StoreName,
    [Required, MaxLength(60)] string BusinessType,
    [MaxLength(30)] string? StorePhone,
    [MaxLength(300)] string? Address,
    bool IsTenantActive,
    [MinLength(6), MaxLength(100)] string? NewPassword);

public sealed record ChangeSubscriptionRequest(
    [Required] Guid PlanId,
    [Required] string Action, // Trial, Activate, Renew, GracePeriod, Suspend, Expire
    int? DurationDays,
    decimal? AmountPaid,
    string? ReferenceNumber,
    string? Notes);

public sealed record ReviewPaymentRequest(
    bool Approve,
    string? AdminNotes);

public sealed record FooterLinkDto(
    string Label,
    string Url);

public sealed record GeneralSettingsDto(
    string PlatformName,
    string HeroHeadlineAr,
    string HeroSubtitleAr,
    string TermsAr,
    string PrivacyPolicyAr,
    string? SupportPhone,
    string? SupportEmail,
    int DefaultTrialDays,
    int DefaultGracePeriodDays,
    string AboutTitleAr = "من نحن؟ ولماذا يختارنا أصحاب المحلات؟",
    string AboutBodyAr = "منصة كاشير صُممت خصيصاً لتسهيل إدارة المحلات والأنشطة التجارية في يومها العادي. نساعدك تتابع البيع والأسعار والكميات والعملاء والموردين من شاشة واحدة واضحة وسريعة بدون أي تعقيد.",
    string? WhatsappNumber = null,
    string? AddressAr = null,
    IReadOnlyList<FooterLinkDto>? FooterLinks = null,
    string CopyrightTextAr = "جميع الحقوق محفوظة لمنصة كاشير © 2027");

public sealed record BusinessTypeConfigDto(
    Guid Id,
    string Key,
    string NameAr,
    string NameEn,
    string DescriptionAr,
    string Icon,
    string RoutePrefix,
    IReadOnlyList<string> Features,
    bool IsAvailable,
    int SortOrder);

public sealed record UpdateBusinessTypeRequest(
    [Required, MinLength(2), MaxLength(120)] string NameAr,
    [MaxLength(120)] string? NameEn,
    [MaxLength(500)] string? DescriptionAr,
    IReadOnlyList<string>? Features,
    bool IsAvailable,
    int SortOrder);

public sealed record SubmitManualPaymentDto(
    Guid PlanId,
    Guid PaymentMethodId,
    string? ReferenceNumber,
    string? CustomerNotes,
    string? ProofFileName,
    string? ProofStoragePath);

public sealed record ActivateTrialRequest(Guid? PlanId);
