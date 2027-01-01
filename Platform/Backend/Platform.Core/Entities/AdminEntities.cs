namespace CashierPlatform.Core.Entities;

public static class SubscriptionStatuses
{
    public const string Trial = "Trial";
    public const string Active = "Active";
    public const string GracePeriod = "GracePeriod";
    public const string Expired = "Expired";
    public const string Suspended = "Suspended";

    public static readonly string[] All = [Trial, Active, GracePeriod, Expired, Suspended];
}

public static class PaymentFlowTypes
{
    public const string Automatic = "Automatic";
    public const string Manual = "Manual";

    public static readonly string[] All = [Automatic, Manual];
}

public static class PaymentStatuses
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";

    public static readonly string[] All = [Pending, Approved, Rejected];
}

public class SubscriptionPlan : BasePlatformEntity
{
    public string Code { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string DescriptionAr { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public string Currency { get; set; } = "EGP";
    public int DurationDays { get; set; } = 30;
    public string? TermsAr { get; set; }
    /// <summary>Newline- or JSON-separated features list.</summary>
    public string FeaturesJson { get; set; } = "[]";
    public int MaxBranches { get; set; } = 1;
    public int MaxUsers { get; set; } = 3;
    public int MaxDevices { get; set; } = 1;
    public bool AllowOfflineSync { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsHidden { get; set; }
    public bool IsTrialPlan { get; set; }
    public int SortOrder { get; set; }
}

public class TenantSubscription : BasePlatformEntity
{
    public Guid TenantId { get; set; }
    public Tenant Tenant { get; set; } = null!;
    public Guid PlanId { get; set; }
    public SubscriptionPlan Plan { get; set; } = null!;
    public string Status { get; set; } = SubscriptionStatuses.Trial;
    public DateTime StartsAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAtUtc { get; set; } = DateTime.UtcNow.AddDays(14);
    public DateTime? GraceEndsAtUtc { get; set; }
    public string? Notes { get; set; }
    public bool IsCurrent { get; set; } = true;
}

public class PaymentMethodConfig : BasePlatformEntity
{
    public string Code { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string FlowType { get; set; } = PaymentFlowTypes.Manual;
    public string? InstructionsAr { get; set; }
    public string? GatewayProvider { get; set; }
    public string? AccountInfo { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public class SubscriptionPayment : BasePlatformEntity
{
    public Guid TenantId { get; set; }
    public Tenant Tenant { get; set; } = null!;
    public Guid? SubscriptionId { get; set; }
    public TenantSubscription? Subscription { get; set; }
    public Guid PlanId { get; set; }
    public SubscriptionPlan Plan { get; set; } = null!;
    public Guid? PaymentMethodId { get; set; }
    public PaymentMethodConfig? PaymentMethod { get; set; }
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "EGP";
    public string FlowType { get; set; } = PaymentFlowTypes.Manual;
    public string Status { get; set; } = PaymentStatuses.Pending;
    public string? ReferenceNumber { get; set; }
    public string? ProofFileName { get; set; }
    public string? ProofStoragePath { get; set; }
    public string? CustomerNotes { get; set; }
    public string? AdminNotes { get; set; }
    public DateTime? ReviewedAtUtc { get; set; }
    public Guid? ReviewedByUserId { get; set; }
}

public class PlatformGeneralSetting : BasePlatformEntity
{
    public string Key { get; set; } = "default";
    public string PlatformName { get; set; } = "كاشير";
    public string HeroHeadlineAr { get; set; } = "كل تفاصيل محلك في مكان واحد مع كاشير";
    public string HeroSubtitleAr { get; set; } = "نظام سهل وسريع يساعدك تدير مبيعاتك ومخزونك وفواتيرك وعملاءك من أول دقيقة بكل بساطة ووضوح.";
    public string AboutTitleAr { get; set; } = "من نحن؟ ولماذا يختارنا أصحاب المحلات؟";
    public string AboutBodyAr { get; set; } = "منصة كاشير صُممت خصيصاً لتسهيل إدارة المحلات والأنشطة التجارية في يومها العادي. نساعدك تتابع البيع والأسعار والكميات والعملاء والموردين من شاشة واحدة واضحة وسريعة بدون أي تعقيد.";
    public string TermsAr { get; set; } = "تخضع الاشتراكات لشروط استخدام منصة كاشير وتُجدد حسب الباقة وطريقة الدفع المختارة.";
    public string PrivacyPolicyAr { get; set; } = "بيانات متجرك محفوظة بسرية تامة ولا يتم مشاركتها مع أي طرف ثالث.";
    public string? SupportPhone { get; set; }
    public string? WhatsappNumber { get; set; }
    public string? SupportEmail { get; set; }
    public string? AddressAr { get; set; }
    public string FooterLinksJson { get; set; } = "[]";
    public string CopyrightTextAr { get; set; } = "جميع الحقوق محفوظة لمنصة كاشير © 2027";
    public int DefaultTrialDays { get; set; } = 14;
    public int DefaultGracePeriodDays { get; set; } = 3;
}

public class BusinessTypeConfig : BasePlatformEntity
{
    public string Key { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string DescriptionAr { get; set; } = string.Empty;
    public string Icon { get; set; } = "store";
    public string RoutePrefix { get; set; } = "/cashier";
    public string FeaturesJson { get; set; } = "[]";
    public bool IsAvailable { get; set; }
    public int SortOrder { get; set; }
}
