using System.Net;
using System.Text.RegularExpressions;
using CashierPlatform.Core.Constants;
using CashierPlatform.Core.Contracts;
using CashierPlatform.Core.Entities;
using CashierPlatform.Core.Exceptions;
using CashierPlatform.Core.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CashierPlatform.Core.Services;

public interface IPlatformAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterTenantRequest request, CancellationToken cancellationToken = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default);
    Task<TenantSummaryDto> GetTenantSummaryAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<TenantSummaryDto> UpdateTenantProfileAsync(Guid tenantId, UpdateTenantProfileRequest request, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<SyncDeviceDto>> GetSyncDevicesAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<SyncDeviceDto> RegisterSyncDeviceAsync(Guid tenantId, RegisterSyncDeviceRequest request, CancellationToken cancellationToken = default);
}

public class PlatformAuthService : IPlatformAuthService
{
    private readonly PlatformDbContext _db;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IPlatformJwtService _jwtService;
    private readonly IEnumerable<ITenantModuleProvisioner> _provisioners;

    public PlatformAuthService(
        PlatformDbContext db,
        IPasswordHasher passwordHasher,
        IPlatformJwtService jwtService,
        IEnumerable<ITenantModuleProvisioner>? provisioners = null)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _jwtService = jwtService;
        _provisioners = provisioners ?? [];
    }

    public async Task<AuthResponse> RegisterAsync(RegisterTenantRequest request, CancellationToken cancellationToken = default)
    {
        var phone = NormalizePhone(request.PhoneNumber);
        if (string.IsNullOrWhiteSpace(phone))
        {
            throw new PlatformException("رقم الهاتف غير صالح.", HttpStatusCode.BadRequest, "invalid_phone");
        }

        var service = ServiceCatalog.FindByKey(request.BusinessType);
        if (service is null)
        {
            throw new PlatformException("المجال المختار غير موجود.", HttpStatusCode.BadRequest, "invalid_business_type");
        }

        if (!service.IsAvailable)
        {
            throw new PlatformException(
                $"خدمة \"{service.NameAr}\" غير متاحة حالياً وسيتم إضافتها قريباً.",
                HttpStatusCode.BadRequest,
                "service_coming_soon");
        }

        var phoneExists = await _db.PlatformUsers
            .IgnoreQueryFilters()
            .AnyAsync(u => u.PhoneNumber == phone, cancellationToken);

        if (phoneExists)
        {
            throw new PlatformException("رقم الهاتف مسجّل بالفعل. يمكنك تسجيل الدخول.", HttpStatusCode.Conflict, "phone_already_exists");
        }

        var slug = await GenerateUniqueSlugAsync(request.StoreName, cancellationToken);

        var tenant = new Tenant
        {
            StoreName = request.StoreName.Trim(),
            Slug = slug,
            BusinessType = service.Key,
            StorePhone = string.IsNullOrWhiteSpace(request.StorePhone) ? phone : request.StorePhone.Trim(),
            Address = request.Address?.Trim(),
            Currency = string.IsNullOrWhiteSpace(request.Currency) ? "EGP" : request.Currency.Trim().ToUpperInvariant(),
            TimeZoneId = string.IsNullOrWhiteSpace(request.TimeZoneId) ? "Africa/Cairo" : request.TimeZoneId.Trim(),
            ReceiptFooter = request.ReceiptFooter?.Trim(),
            IsActive = true,
            PlanCode = "Starter"
        };

        var mainBranch = new Branch
        {
            Tenant = tenant,
            Name = "الفرع الرئيسي",
            Code = "MAIN",
            Phone = tenant.StorePhone,
            Address = tenant.Address,
            IsMainBranch = true,
            IsActive = true
        };

        var enabledModules = service.DefaultModules.ToList();
        foreach (var moduleKey in enabledModules)
        {
            tenant.Modules.Add(new TenantModule
            {
                Tenant = tenant,
                ModuleKey = moduleKey,
                IsEnabled = true
            });
        }

        var owner = new PlatformUser
        {
            Tenant = tenant,
            DefaultBranch = mainBranch,
            FullName = request.FullName.Trim(),
            PhoneNumber = phone,
            Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLowerInvariant(),
            PasswordHash = _passwordHasher.HashPassword(request.Password),
            Role = PlatformRoles.TenantOwner,
            IsActive = true,
            LastLoginAtUtc = DateTime.UtcNow
        };

        tenant.PlanCode = "None";

        _db.Tenants.Add(tenant);
        _db.Branches.Add(mainBranch);
        _db.PlatformUsers.Add(owner);

        await _db.SaveChangesAsync(cancellationToken);

        var extraClaims = await RunProvisionerAsync(service.Key, p => p.ProvisionTenantAsync(tenant, mainBranch, owner, cancellationToken));
        var (token, expiresAtUtc) = _jwtService.GenerateToken(owner, tenant, mainBranch, enabledModules, extraClaims);

        return new AuthResponse(
            AccessToken: token,
            ExpiresAtUtc: expiresAtUtc,
            User: new UserSummaryDto(owner.Id, owner.FullName, owner.PhoneNumber, owner.Email, owner.Role, mainBranch.Id),
            Tenant: MapTenant(tenant, service.RoutePrefix, enabledModules),
            Branch: new BranchSummaryDto(mainBranch.Id, mainBranch.Name, mainBranch.Code, mainBranch.IsMainBranch),
            RedirectRoute: "/plans",
            HasActiveSubscription: false);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var phone = NormalizePhone(request.PhoneNumber);
        if (string.IsNullOrWhiteSpace(phone))
        {
            throw new PlatformException("رقم الهاتف أو كلمة المرور غير صحيحة.", HttpStatusCode.Unauthorized, "invalid_credentials");
        }

        var user = await _db.PlatformUsers
            .Include(u => u.Tenant)
                .ThenInclude(t => t.Modules)
            .Include(u => u.DefaultBranch)
            .FirstOrDefaultAsync(u => u.PhoneNumber == phone, cancellationToken);

        if (user is null || !_passwordHasher.VerifyPassword(user.PasswordHash, request.Password))
        {
            throw new PlatformException("رقم الهاتف أو كلمة المرور غير صحيحة.", HttpStatusCode.Unauthorized, "invalid_credentials");
        }

        if (!user.IsActive)
        {
            throw new PlatformException("تم تعطيل هذا الحساب. يرجى التواصل مع إدارة المنصة.", HttpStatusCode.Forbidden, "account_disabled");
        }

        if (!user.Tenant.IsActive)
        {
            throw new PlatformException("تم إيقاف هذا المتجر مؤقتاً. يرجى التواصل مع إدارة المنصة.", HttpStatusCode.Forbidden, "tenant_disabled");
        }

        var branch = user.DefaultBranch ?? await _db.Branches
            .FirstOrDefaultAsync(b => b.TenantId == user.TenantId && b.IsMainBranch, cancellationToken);

        user.LastLoginAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);

        var enabledModules = user.Tenant.Modules
            .Where(m => m.IsEnabled)
            .Select(m => m.ModuleKey)
            .ToList();

        var service = ServiceCatalog.FindByKey(user.Tenant.BusinessType);
        var hasActiveSub = false;
        string routePrefix;
        string lastPaymentStatus = "None";
        string? lastPaymentNote = null;
        string? lastPaymentPlanName = null;

        if (user.Role == PlatformRoles.SuperAdmin)
        {
            hasActiveSub = true;
            routePrefix = "/admin";
        }
        else
        {
            var now = DateTime.UtcNow;
            var currentSub = await _db.TenantSubscriptions
                .AsNoTracking()
                .FirstOrDefaultAsync(s => s.TenantId == user.TenantId && s.IsCurrent, cancellationToken);

            var latestPayment = await _db.SubscriptionPayments
                .AsNoTracking()
                .Include(p => p.Plan)
                .Where(p => p.TenantId == user.TenantId)
                .OrderByDescending(p => p.CreatedAtUtc)
                .FirstOrDefaultAsync(cancellationToken);

            if (latestPayment is not null)
            {
                lastPaymentStatus = latestPayment.Status;
                lastPaymentNote = latestPayment.AdminNotes;
                lastPaymentPlanName = latestPayment.Plan.NameAr;
            }

            hasActiveSub = currentSub is not null && (
                (currentSub.Status == SubscriptionStatuses.Active && currentSub.ExpiresAtUtc > now) ||
                (currentSub.Status == SubscriptionStatuses.Trial && currentSub.ExpiresAtUtc > now) ||
                (currentSub.Status == SubscriptionStatuses.GracePeriod && (!currentSub.GraceEndsAtUtc.HasValue || currentSub.GraceEndsAtUtc.Value > now)));

            if (hasActiveSub)
            {
                routePrefix = service?.RoutePrefix ?? "/cashier";
            }
            else if (latestPayment?.Status == PaymentStatuses.Pending)
            {
                routePrefix = "/subscription-pending";
            }
            else if (latestPayment?.Status == PaymentStatuses.Rejected)
            {
                routePrefix = "/subscription-rejected";
            }
            else
            {
                routePrefix = "/plans";
            }
        }

        var extraClaims = await RunProvisionerAsync(user.Tenant.BusinessType, p => p.GetUserClaimsAsync(user.Tenant, user, cancellationToken));
        var (token, expiresAtUtc) = _jwtService.GenerateToken(user, user.Tenant, branch, enabledModules, extraClaims);

        return new AuthResponse(
            AccessToken: token,
            ExpiresAtUtc: expiresAtUtc,
            User: new UserSummaryDto(user.Id, user.FullName, user.PhoneNumber, user.Email, user.Role, branch?.Id),
            Tenant: MapTenant(user.Tenant, service?.RoutePrefix ?? "/cashier", enabledModules),
            Branch: branch is not null
                ? new BranchSummaryDto(branch.Id, branch.Name, branch.Code, branch.IsMainBranch)
                : new BranchSummaryDto(Guid.Empty, "الفرع الرئيسي", "MAIN", true),
            RedirectRoute: routePrefix,
            HasActiveSubscription: hasActiveSub,
            LastPaymentStatus: lastPaymentStatus,
            LastPaymentNote: lastPaymentNote,
            LastPaymentPlanName: lastPaymentPlanName);
    }

    public async Task<TenantSummaryDto> GetTenantSummaryAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        var tenant = await _db.Tenants
            .AsNoTracking()
            .Include(t => t.Modules)
            .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken)
            ?? throw new PlatformException("المتجر غير موجود.", HttpStatusCode.NotFound, "tenant_not_found");

        var routePrefix = ServiceCatalog.FindByKey(tenant.BusinessType)?.RoutePrefix ?? "/cashier";
        var enabledModules = tenant.Modules.Where(m => m.IsEnabled).Select(m => m.ModuleKey).ToList();
        return MapTenant(tenant, routePrefix, enabledModules);
    }

    public async Task<TenantSummaryDto> UpdateTenantProfileAsync(
        Guid tenantId,
        UpdateTenantProfileRequest request,
        CancellationToken cancellationToken = default)
    {
        var tenant = await _db.Tenants
            .Include(t => t.Modules)
            .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken)
            ?? throw new PlatformException("المتجر غير موجود.", HttpStatusCode.NotFound, "tenant_not_found");

        tenant.StoreName = request.StoreName.Trim();
        tenant.StorePhone = request.StorePhone?.Trim();
        tenant.Address = request.Address?.Trim();
        tenant.Currency = string.IsNullOrWhiteSpace(request.Currency) ? tenant.Currency : request.Currency.Trim().ToUpperInvariant();
        tenant.TimeZoneId = string.IsNullOrWhiteSpace(request.TimeZoneId) ? tenant.TimeZoneId : request.TimeZoneId.Trim();
        tenant.LogoUrl = request.LogoUrl?.Trim();
        tenant.ReceiptFooter = request.ReceiptFooter?.Trim();

        await _db.SaveChangesAsync(cancellationToken);

        var routePrefix = ServiceCatalog.FindByKey(tenant.BusinessType)?.RoutePrefix ?? "/cashier";
        var enabledModules = tenant.Modules.Where(m => m.IsEnabled).Select(m => m.ModuleKey).ToList();
        return MapTenant(tenant, routePrefix, enabledModules);
    }

    public async Task<IReadOnlyList<SyncDeviceDto>> GetSyncDevicesAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        return await _db.SyncDevices
            .AsNoTracking()
            .Where(d => d.TenantId == tenantId)
            .OrderBy(d => d.DeviceCode)
            .Select(d => new SyncDeviceDto(
                d.Id,
                d.DeviceCode,
                d.DeviceName,
                d.Platform,
                d.BranchId,
                d.LastSyncedAtUtc,
                d.LastPulledVersion,
                d.IsActive))
            .ToListAsync(cancellationToken);
    }

    public async Task<SyncDeviceDto> RegisterSyncDeviceAsync(
        Guid tenantId,
        RegisterSyncDeviceRequest request,
        CancellationToken cancellationToken = default)
    {
        var tenantExists = await _db.Tenants.AnyAsync(t => t.Id == tenantId, cancellationToken);
        if (!tenantExists)
        {
            throw new PlatformException("المتجر غير موجود.", HttpStatusCode.NotFound, "tenant_not_found");
        }

        Guid? branchId = request.BranchId;
        if (branchId.HasValue)
        {
            var validBranch = await _db.Branches.AnyAsync(b => b.Id == branchId.Value && b.TenantId == tenantId, cancellationToken);
            if (!validBranch)
            {
                throw new PlatformException("الفرع المحدد غير تابع لهذا المتجر.", HttpStatusCode.BadRequest, "invalid_branch");
            }
        }
        else
        {
            branchId = await _db.Branches
                .Where(b => b.TenantId == tenantId && b.IsMainBranch)
                .Select(b => (Guid?)b.Id)
                .FirstOrDefaultAsync(cancellationToken);
        }

        var existingCount = await _db.SyncDevices
            .IgnoreQueryFilters()
            .CountAsync(d => d.TenantId == tenantId, cancellationToken);

        var deviceCode = $"D{(existingCount + 1):D2}";

        var device = new SyncDevice
        {
            TenantId = tenantId,
            BranchId = branchId,
            DeviceCode = deviceCode,
            DeviceName = request.DeviceName.Trim(),
            Platform = string.IsNullOrWhiteSpace(request.Platform) ? "Desktop" : request.Platform.Trim(),
            IsActive = true
        };

        _db.SyncDevices.Add(device);
        await _db.SaveChangesAsync(cancellationToken);

        return new SyncDeviceDto(
            device.Id,
            device.DeviceCode,
            device.DeviceName,
            device.Platform,
            device.BranchId,
            device.LastSyncedAtUtc,
            device.LastPulledVersion,
            device.IsActive);
    }

    private async Task<IReadOnlyList<System.Security.Claims.Claim>> RunProvisionerAsync(
        string businessType,
        Func<ITenantModuleProvisioner, Task<IReadOnlyList<System.Security.Claims.Claim>>> action)
    {
        var provisioner = _provisioners.FirstOrDefault(p =>
            p.BusinessType.Equals(businessType, StringComparison.OrdinalIgnoreCase));

        return provisioner is null ? [] : await action(provisioner);
    }

    private static TenantSummaryDto MapTenant(Tenant tenant, string routePrefix, IReadOnlyList<string> enabledModules) =>
        new(
            tenant.Id,
            tenant.StoreName,
            tenant.Slug,
            tenant.BusinessType,
            routePrefix,
            tenant.StorePhone,
            tenant.Address,
            tenant.Currency,
            tenant.TimeZoneId,
            tenant.LogoUrl,
            tenant.ReceiptFooter,
            tenant.PlanCode,
            enabledModules);

    private static string NormalizePhone(string raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return string.Empty;
        }

        var digits = Regex.Replace(raw.Trim(), @"[^\d+]", string.Empty);
        return digits;
    }

    private async Task<string> GenerateUniqueSlugAsync(string storeName, CancellationToken cancellationToken)
    {
        var baseSlug = Regex.Replace(storeName.Trim().ToLowerInvariant(), @"[^a-z0-9]+", "-").Trim('-');
        if (string.IsNullOrWhiteSpace(baseSlug))
        {
            baseSlug = "store";
        }

        var candidate = baseSlug;
        var suffix = 1;
        while (await _db.Tenants.IgnoreQueryFilters().AnyAsync(t => t.Slug == candidate, cancellationToken))
        {
            suffix++;
            candidate = $"{baseSlug}-{suffix}";
        }

        return candidate;
    }
}
