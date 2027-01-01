using System.Text.Json;
using CashierPlatform.Core.Constants;
using CashierPlatform.Core.Entities;
using CashierPlatform.Core.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace CashierPlatform.Core.Persistence;

public class PlatformDbInitializer
{
    private readonly PlatformDbContext _db;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IConfiguration _configuration;
    private readonly ILogger<PlatformDbInitializer> _logger;

    public PlatformDbInitializer(
        PlatformDbContext db,
        IPasswordHasher passwordHasher,
        IConfiguration configuration,
        ILogger<PlatformDbInitializer> logger)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task InitializeAsync(CancellationToken cancellationToken = default)
    {
        if (_db.Database.IsSqlite() || _db.Database.IsInMemory())
        {
            await _db.Database.EnsureCreatedAsync(cancellationToken);
            _logger.LogInformation("Cashier Platform database initialized via EnsureCreated ({Provider}).", _db.Database.ProviderName);
        }
        else
        {
            var pending = await _db.Database.GetPendingMigrationsAsync(cancellationToken);
            if (pending.Any())
            {
                await _db.Database.MigrateAsync(cancellationToken);
                _logger.LogInformation("Applied pending Cashier Platform SQL Server migrations.");
            }
            else
            {
                await _db.Database.EnsureCreatedAsync(cancellationToken);
            }
        }

        await SeedDefaultsAsync(cancellationToken);
    }

    private async Task SeedDefaultsAsync(CancellationToken cancellationToken)
    {
        if (!await _db.PlatformSettings.AnyAsync(cancellationToken))
        {
            _db.PlatformSettings.Add(new PlatformGeneralSetting
            {
                Key = "default",
                PlatformName = "كاشير",
                DefaultTrialDays = 14,
                DefaultGracePeriodDays = 3,
                SupportPhone = "01000000000",
                WhatsappNumber = "201000000000",
                SupportEmail = "support@cashier.app",
                AddressAr = "القاهرة، جمهورية مصر العربية",
                FooterLinksJson = JsonSerializer.Serialize(new[]
                {
                    new { Label = "اختر مجالك", Url = "#services" },
                    new { Label = "من نحن", Url = "#about" },
                    new { Label = "الباقات والأسعار", Url = "#plans" },
                    new { Label = "تسجيل الدخول", Url = "/login" },
                    new { Label = "إنشاء حساب", Url = "/register" }
                }),
                CopyrightTextAr = "جميع الحقوق محفوظة لمنصة كاشير © 2027"
            });
        }

        if (!await _db.SubscriptionPlans.IgnoreQueryFilters().AnyAsync(cancellationToken))
        {
            _db.SubscriptionPlans.AddRange(
                new SubscriptionPlan
                {
                    Code = "Trial",
                    NameAr = "تجريبي مجاني",
                    DescriptionAr = "جرّب كل مميزات الكاشير العام مجاناً قبل الاشتراك.",
                    Price = 0m,
                    Currency = "EGP",
                    DurationDays = 14,
                    TermsAr = "متاح مرة واحدة لكل متجر جديد.",
                    FeaturesJson = JsonSerializer.Serialize(new[]
                    {
                        "نقطة بيع كاملة مع باركود",
                        "إدارة المنتجات والمخزون والمبيعات",
                        "تغيير اسم المتجر وهوية الفاتورة"
                    }),
                    MaxBranches = 1,
                    MaxUsers = 2,
                    MaxDevices = 1,
                    AllowOfflineSync = false,
                    IsActive = true,
                    IsHidden = false,
                    IsTrialPlan = true,
                    SortOrder = 1
                },
                new SubscriptionPlan
                {
                    Code = "Starter",
                    NameAr = "الأساسي",
                    DescriptionAr = "مثالي للمحلات الصغيرة والمتوسطة للعمل أونلاين بسهولة.",
                    Price = 299m,
                    Currency = "EGP",
                    DurationDays = 30,
                    TermsAr = "يُجدد شهرياً مع فترة سماح بعد الانتهاء.",
                    FeaturesJson = JsonSerializer.Serialize(new[]
                    {
                        "كل مميزات الكاشير والباركود",
                        "المشتريات والموردين والعملاء والآجل",
                        "المرتجعات وتقارير المبيعات اليومية",
                        "حتى 3 مستخدمين بصلاحيات مخصصة"
                    }),
                    MaxBranches = 1,
                    MaxUsers = 3,
                    MaxDevices = 2,
                    AllowOfflineSync = false,
                    IsActive = true,
                    IsHidden = false,
                    IsTrialPlan = false,
                    SortOrder = 2
                },
                new SubscriptionPlan
                {
                    Code = "Pro",
                    NameAr = "الاحترافي (أوفلاين + مزامنة)",
                    DescriptionAr = "للأنشطة الكبيرة التي تحتاج عملاً أوفلاين بـ SQLite ومزامنة وأجهزة متعددة.",
                    Price = 599m,
                    Currency = "EGP",
                    DurationDays = 30,
                    TermsAr = "يشمل نسخة سطح المكتب الأوفلاين والدعم الأولوي.",
                    FeaturesJson = JsonSerializer.Serialize(new[]
                    {
                        "كل مميزات الباقة الأساسية",
                        "نسخة أوفلاين SQLite + مزامنة سحابية",
                        "ترقيم فواتير متعدد الأجهزة بدون تضارب",
                        "حتى 3 فروع و10 مستخدمين و5 أجهزة"
                    }),
                    MaxBranches = 3,
                    MaxUsers = 10,
                    MaxDevices = 5,
                    AllowOfflineSync = true,
                    IsActive = true,
                    IsHidden = false,
                    IsTrialPlan = false,
                    SortOrder = 3
                });
        }

        if (!await _db.PaymentMethods.IgnoreQueryFilters().AnyAsync(cancellationToken))
        {
            _db.PaymentMethods.AddRange(
                new PaymentMethodConfig
                {
                    Code = "manual-transfer",
                    NameAr = "تحويل يدوي (إنستاباي / فودافون كاش)",
                    FlowType = PaymentFlowTypes.Manual,
                    InstructionsAr = "قم بالتحويل على الرقم أو الحساب الموضح ثم ارفع صورة إثبات التحويل ليتم التفعيل بعد مراجعة الأدمن.",
                    AccountInfo = "01000000000",
                    SortOrder = 1,
                    IsActive = true
                },
                new PaymentMethodConfig
                {
                    Code = "auto-gateway",
                    NameAr = "بوابة الدفع الإلكتروني (تلقائي)",
                    FlowType = PaymentFlowTypes.Automatic,
                    InstructionsAr = "سيتم تحويلك تلقائياً لبوابة الدفع لإتمام العملية وتفعيل الباقة فوراً.",
                    GatewayProvider = "Paymob",
                    SortOrder = 2,
                    IsActive = false
                });
        }

        if (!await _db.BusinessTypesConfig.IgnoreQueryFilters().AnyAsync(cancellationToken))
        {
            var order = 1;
            foreach (var svc in ServiceCatalog.All)
            {
                _db.BusinessTypesConfig.Add(new BusinessTypeConfig
                {
                    Key = svc.Key,
                    NameAr = svc.NameAr,
                    NameEn = svc.NameEn,
                    DescriptionAr = svc.DescriptionAr,
                    Icon = svc.Icon,
                    RoutePrefix = svc.RoutePrefix,
                    FeaturesJson = JsonSerializer.Serialize(svc.DefaultModules),
                    IsAvailable = svc.IsAvailable,
                    SortOrder = order++
                });
            }
        }

        await _db.SaveChangesAsync(cancellationToken);

        // Optional SuperAdmin seed configured via environment / appsettings (never hardcoded weak secret in prod).
        var adminPhone = _configuration["Platform:SuperAdminPhone"];
        var adminPassword = _configuration["Platform:SuperAdminPassword"];
        if (!string.IsNullOrWhiteSpace(adminPhone) && !string.IsNullOrWhiteSpace(adminPassword))
        {
            var exists = await _db.PlatformUsers
                .IgnoreQueryFilters()
                .AnyAsync(u => u.PhoneNumber == adminPhone.Trim(), cancellationToken);

            if (!exists)
            {
                var platformTenant = await _db.Tenants
                    .IgnoreQueryFilters()
                    .FirstOrDefaultAsync(t => t.Slug == "cashier-platform-admin", cancellationToken);

                if (platformTenant is null)
                {
                    platformTenant = new Tenant
                    {
                        StoreName = "إدارة منصة cashier",
                        Slug = "cashier-platform-admin",
                        BusinessType = BusinessTypes.GeneralCashier,
                        Currency = "EGP",
                        TimeZoneId = "Africa/Cairo",
                        PlanCode = "Pro",
                        IsActive = true
                    };
                    _db.Tenants.Add(platformTenant);
                }

                var branch = new Branch
                {
                    Tenant = platformTenant,
                    Name = "الإدارة الرئيسية",
                    Code = "HQ",
                    IsMainBranch = true,
                    IsActive = true
                };
                _db.Branches.Add(branch);

                _db.PlatformUsers.Add(new PlatformUser
                {
                    Tenant = platformTenant,
                    DefaultBranch = branch,
                    FullName = _configuration["Platform:SuperAdminName"] ?? "مدير المنصة",
                    PhoneNumber = adminPhone.Trim(),
                    PasswordHash = _passwordHasher.HashPassword(adminPassword),
                    Role = PlatformRoles.SuperAdmin,
                    IsActive = true
                });

                await _db.SaveChangesAsync(cancellationToken);
                _logger.LogInformation("Seeded SuperAdmin platform account for phone {Phone}.", adminPhone.Trim());
            }
        }
    }
}
