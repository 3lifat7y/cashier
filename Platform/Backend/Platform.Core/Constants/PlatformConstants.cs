namespace CashierPlatform.Core.Constants;

public static class PlatformRoles
{
    public const string SuperAdmin = "SuperAdmin";
    public const string TenantOwner = "TenantOwner";
    public const string TenantAdmin = "TenantAdmin";
    public const string Cashier = "Cashier";
    public const string Staff = "Staff";

    public static readonly string[] All = [SuperAdmin, TenantOwner, TenantAdmin, Cashier, Staff];
}

public static class BusinessTypes
{
    public const string GeneralCashier = "GeneralCashier";
    public const string Perfumes = "Perfumes";
    public const string Apparel = "Apparel";
    public const string Restaurant = "Restaurant";
    public const string Pharmacy = "Pharmacy";

    public static readonly string[] All = [GeneralCashier, Perfumes, Apparel, Restaurant, Pharmacy];
}

public static class RunModes
{
    public const string Cloud = "Cloud";
    public const string OfflineClient = "OfflineClient";
}

public sealed record ServiceDefinition(
    string Key,
    string NameAr,
    string NameEn,
    string DescriptionAr,
    string Icon,
    string RoutePrefix,
    bool IsAvailable,
    IReadOnlyList<string> DefaultModules);

public static class ServiceCatalog
{
    public static readonly IReadOnlyList<ServiceDefinition> All =
    [
        new(
            Key: BusinessTypes.GeneralCashier,
            NameAr: "السوبر ماركت والكاشير العام",
            NameEn: "Supermarket & General Cashier",
            DescriptionAr: "نقطة بيع سريعة، باركود، مخزون، مشتريات، عملاء، آجل، مرتجعات وطباعة فواتير.",
            Icon: "store",
            RoutePrefix: "/cashier",
            IsAvailable: true,
            DefaultModules: ["Dashboard", "Sales", "Products", "Categories", "Inventory", "Purchases", "Suppliers", "Customers", "Settings"]),
        new(
            Key: BusinessTypes.Perfumes,
            NameAr: "العطور ومستحضرات التجميل",
            NameEn: "Perfumes & Cosmetics",
            DescriptionAr: "إدارة تركيبات العطور وأحجام الملي والبراندات فوق نظام الكاشير العام.",
            Icon: "sparkles",
            RoutePrefix: "/perfumes",
            IsAvailable: false,
            DefaultModules: ["Dashboard", "Sales", "Products", "Categories", "Inventory", "Purchases", "Suppliers", "Customers", "Settings"]),
        new(
            Key: BusinessTypes.Apparel,
            NameAr: "محلات الملابس والأحذية",
            NameEn: "Apparel & Footwear",
            DescriptionAr: "متغيرات المقاس واللون والموديل مع باركود لكل قطعة واستبدال سهل.",
            Icon: "shirt",
            RoutePrefix: "/apparel",
            IsAvailable: false,
            DefaultModules: ["Dashboard", "Sales", "Products", "Categories", "Inventory", "Purchases", "Suppliers", "Customers", "Settings"]),
        new(
            Key: BusinessTypes.Restaurant,
            NameAr: "المطاعم والكافيهات",
            NameEn: "Restaurants & Cafes",
            DescriptionAr: "طاولات وصالة، تيك أواي ودليفري، شاشة مطبخ (KDS)، وإضافات الوجبات.",
            Icon: "utensils",
            RoutePrefix: "/restaurant",
            IsAvailable: false,
            DefaultModules: ["Dashboard", "Sales", "Products", "Categories", "Inventory", "Purchases", "Suppliers", "Customers", "Settings"]),
        new(
            Key: BusinessTypes.Pharmacy,
            NameAr: "الصيدليات",
            NameEn: "Pharmacies",
            DescriptionAr: "تتبع التشغيلات وتواريخ الصلاحية والمادة الفعالة والبدائل ووحدات البيع.",
            Icon: "pill",
            RoutePrefix: "/pharmacy",
            IsAvailable: false,
            DefaultModules: ["Dashboard", "Sales", "Products", "Categories", "Inventory", "Purchases", "Suppliers", "Customers", "Settings"])
    ];

    public static ServiceDefinition? FindByKey(string? key) =>
        string.IsNullOrWhiteSpace(key)
            ? null
            : All.FirstOrDefault(s => s.Key.Equals(key.Trim(), StringComparison.OrdinalIgnoreCase));
}
