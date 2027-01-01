using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;
using CashierPlatform.Core.Constants;
using CashierPlatform.Core.Contracts;
using CashierPlatform.Core.Entities;
using CashierPlatform.Core.Exceptions;
using CashierPlatform.Core.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CashierPlatform.Core.Services;

public interface IPlatformAdminService
{
    // Public / Tenant
    Task<IReadOnlyList<SubscriptionPlanDto>> GetPublicPlansAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PaymentMethodDto>> GetPublicPaymentMethodsAsync(CancellationToken cancellationToken = default);
    Task<GeneralSettingsDto> GetGeneralSettingsAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<BusinessTypeConfigDto>> GetBusinessTypesAsync(CancellationToken cancellationToken = default);
    Task<TenantSubscriptionDto?> GetCurrentTenantSubscriptionAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<TenantAccessStateDto> GetTenantAccessStateAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<TenantSubscriptionDto> ActivateTrialAsync(Guid tenantId, Guid? planId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<SubscriptionPaymentDto>> GetTenantPaymentsAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<SubscriptionPaymentDto> SubmitManualPaymentAsync(Guid tenantId, SubmitManualPaymentDto dto, CancellationToken cancellationToken = default);

    // Super Admin
    Task<AdminDashboardOverviewDto> GetOverviewAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<AdminUserListItemDto>> GetUsersAsync(string? search, string? status, string? businessType, CancellationToken cancellationToken = default);
    Task<AdminUserCardDto> GetUserCardAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<AdminUserCardDto> CreateUserAsync(AdminCreateUserRequest request, CancellationToken cancellationToken = default);
    Task<AdminUserCardDto> UpdateUserAsync(Guid userId, AdminUpdateUserRequest request, CancellationToken cancellationToken = default);
    Task DeleteUserAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<TenantSubscriptionDto> ManageSubscriptionAsync(Guid tenantId, ChangeSubscriptionRequest request, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<SubscriptionPlanDto>> GetAllPlansAsync(CancellationToken cancellationToken = default);
    Task<SubscriptionPlanDto> CreatePlanAsync(UpsertPlanRequest request, CancellationToken cancellationToken = default);
    Task<SubscriptionPlanDto> UpdatePlanAsync(Guid planId, UpsertPlanRequest request, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<PaymentMethodDto>> GetAllPaymentMethodsAsync(CancellationToken cancellationToken = default);
    Task<PaymentMethodDto> CreatePaymentMethodAsync(UpsertPaymentMethodRequest request, CancellationToken cancellationToken = default);
    Task<PaymentMethodDto> UpdatePaymentMethodAsync(Guid methodId, UpsertPaymentMethodRequest request, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<SubscriptionPaymentDto>> GetPaymentsAsync(string? status, CancellationToken cancellationToken = default);
    Task<SubscriptionPaymentDto> ReviewPaymentAsync(Guid paymentId, Guid adminUserId, ReviewPaymentRequest request, CancellationToken cancellationToken = default);
    Task<(string Path, string FileName)?> GetPaymentProofFileAsync(Guid paymentId, CancellationToken cancellationToken = default);

    Task<GeneralSettingsDto> UpdateGeneralSettingsAsync(GeneralSettingsDto dto, CancellationToken cancellationToken = default);
    Task<BusinessTypeConfigDto> UpdateBusinessTypeAsync(Guid id, UpdateBusinessTypeRequest request, CancellationToken cancellationToken = default);
}

public class PlatformAdminService : IPlatformAdminService
{
    private readonly PlatformDbContext _db;
    private readonly IPasswordHasher _passwordHasher;

    public PlatformAdminService(PlatformDbContext db, IPasswordHasher passwordHasher)
    {
        _db = db;
        _passwordHasher = passwordHasher;
    }

    public async Task<IReadOnlyList<SubscriptionPlanDto>> GetPublicPlansAsync(CancellationToken cancellationToken = default)
    {
        var plans = await _db.SubscriptionPlans
            .AsNoTracking()
            .Where(p => p.IsActive && !p.IsHidden)
            .OrderBy(p => p.SortOrder)
            .ThenBy(p => p.Price)
            .ToListAsync(cancellationToken);

        return plans.Select(MapPlan).ToList();
    }

    public async Task<IReadOnlyList<PaymentMethodDto>> GetPublicPaymentMethodsAsync(CancellationToken cancellationToken = default)
    {
        var methods = await _db.PaymentMethods
            .AsNoTracking()
            .Where(m => m.IsActive)
            .OrderBy(m => m.SortOrder)
            .ToListAsync(cancellationToken);

        return methods.Select(MapPaymentMethod).ToList();
    }

    public async Task<GeneralSettingsDto> GetGeneralSettingsAsync(CancellationToken cancellationToken = default)
    {
        var s = await EnsureSettingsAsync(cancellationToken);
        List<FooterLinkDto> links;
        try
        {
            links = string.IsNullOrWhiteSpace(s.FooterLinksJson)
                ? []
                : JsonSerializer.Deserialize<List<FooterLinkDto>>(s.FooterLinksJson) ?? [];
        }
        catch
        {
            links = [];
        }

        return new GeneralSettingsDto(
            s.PlatformName,
            s.HeroHeadlineAr,
            s.HeroSubtitleAr,
            s.TermsAr,
            s.PrivacyPolicyAr,
            s.SupportPhone,
            s.SupportEmail,
            s.DefaultTrialDays,
            s.DefaultGracePeriodDays,
            s.AboutTitleAr,
            s.AboutBodyAr,
            s.WhatsappNumber,
            s.AddressAr,
            links,
            s.CopyrightTextAr);
    }

    public async Task<IReadOnlyList<BusinessTypeConfigDto>> GetBusinessTypesAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _db.BusinessTypesConfig
            .AsNoTracking()
            .OrderBy(b => b.SortOrder)
            .ToListAsync(cancellationToken);

        return rows.Select(MapBusinessType).ToList();
    }

    public async Task<TenantSubscriptionDto?> GetCurrentTenantSubscriptionAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        var sub = await _db.TenantSubscriptions
            .AsNoTracking()
            .Include(s => s.Plan)
            .Where(s => s.TenantId == tenantId && s.IsCurrent)
            .OrderByDescending(s => s.CreatedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

        return sub is null ? null : MapSubscription(sub);
    }

    public async Task<TenantAccessStateDto> GetTenantAccessStateAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var currentSub = await _db.TenantSubscriptions
            .AsNoTracking()
            .Include(s => s.Plan)
            .FirstOrDefaultAsync(s => s.TenantId == tenantId && s.IsCurrent, cancellationToken);

        var latestPayment = await _db.SubscriptionPayments
            .AsNoTracking()
            .Include(p => p.Plan)
            .Where(p => p.TenantId == tenantId)
            .OrderByDescending(p => p.CreatedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

        var hasActive = currentSub is not null && (
            (currentSub.Status == SubscriptionStatuses.Active && currentSub.ExpiresAtUtc > now) ||
            (currentSub.Status == SubscriptionStatuses.Trial && currentSub.ExpiresAtUtc > now) ||
            (currentSub.Status == SubscriptionStatuses.GracePeriod && (!currentSub.GraceEndsAtUtc.HasValue || currentSub.GraceEndsAtUtc.Value > now)));

        var lastStatus = latestPayment?.Status ?? "None";
        var redirect = hasActive
            ? "/dashboard"
            : lastStatus == PaymentStatuses.Pending
                ? "/subscription-pending"
                : lastStatus == PaymentStatuses.Rejected
                    ? "/subscription-rejected"
                    : "/plans";

        return new TenantAccessStateDto(
            HasActiveSubscription: hasActive,
            RedirectRoute: redirect,
            LastPaymentStatus: lastStatus,
            LastPaymentNote: latestPayment?.AdminNotes,
            LastPaymentPlanName: latestPayment?.Plan.NameAr,
            CurrentPlanName: currentSub?.Plan.NameAr,
            SubscriptionStatus: currentSub?.Status);
    }

    public async Task<TenantSubscriptionDto> ActivateTrialAsync(Guid tenantId, Guid? planId, CancellationToken cancellationToken = default)
    {
        var tenant = await _db.Tenants.FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken)
            ?? throw new PlatformException("المتجر غير موجود.", HttpStatusCode.NotFound, "tenant_not_found");

        var hadTrial = await _db.TenantSubscriptions
            .AnyAsync(s => s.TenantId == tenantId && s.Status == SubscriptionStatuses.Trial, cancellationToken);

        if (hadTrial)
        {
            throw new PlatformException("تم استخدام الفترة التجريبية لهذا المتجر من قبل. يرجى اختيار باقة مدفوعة.", HttpStatusCode.BadRequest, "trial_already_used");
        }

        var plan = planId.HasValue
            ? await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.Id == planId.Value && p.IsActive && p.IsTrialPlan, cancellationToken)
            : await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.IsActive && p.IsTrialPlan, cancellationToken);

        if (plan is null)
        {
            throw new PlatformException("الباقة التجريبية غير متاحة حالياً.", HttpStatusCode.NotFound, "trial_plan_not_found");
        }

        var settings = await EnsureSettingsAsync(cancellationToken);
        var current = await _db.TenantSubscriptions.FirstOrDefaultAsync(s => s.TenantId == tenantId && s.IsCurrent, cancellationToken);
        if (current is not null)
        {
            current.IsCurrent = false;
        }

        var now = DateTime.UtcNow;
        var days = settings.DefaultTrialDays > 0 ? settings.DefaultTrialDays : plan.DurationDays;
        var sub = new TenantSubscription
        {
            TenantId = tenant.Id,
            PlanId = plan.Id,
            Status = SubscriptionStatuses.Trial,
            StartsAtUtc = now,
            ExpiresAtUtc = now.AddDays(Math.Max(1, days)),
            IsCurrent = true,
            Notes = "تفعيل التجربة المجانية من صفحة الباقات"
        };

        tenant.PlanCode = plan.Code;
        tenant.IsActive = true;
        _db.TenantSubscriptions.Add(sub);
        await _db.SaveChangesAsync(cancellationToken);

        sub.Plan = plan;
        return MapSubscription(sub);
    }

    public async Task<IReadOnlyList<SubscriptionPaymentDto>> GetTenantPaymentsAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        var rows = await _db.SubscriptionPayments
            .AsNoTracking()
            .Include(p => p.Tenant)
            .Include(p => p.Plan)
            .Include(p => p.PaymentMethod)
            .Where(p => p.TenantId == tenantId)
            .OrderByDescending(p => p.CreatedAtUtc)
            .ToListAsync(cancellationToken);

        return rows.Select(MapPayment).ToList();
    }

    public async Task<SubscriptionPaymentDto> SubmitManualPaymentAsync(
        Guid tenantId,
        SubmitManualPaymentDto dto,
        CancellationToken cancellationToken = default)
    {
        var tenant = await _db.Tenants.FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken)
            ?? throw new PlatformException("المتجر غير موجود.", HttpStatusCode.NotFound, "tenant_not_found");

        var plan = await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.Id == dto.PlanId && p.IsActive, cancellationToken)
            ?? throw new PlatformException("الباقة المختارة غير متاحة.", HttpStatusCode.NotFound, "plan_not_found");

        var method = await _db.PaymentMethods.FirstOrDefaultAsync(m => m.Id == dto.PaymentMethodId && m.IsActive, cancellationToken)
            ?? throw new PlatformException("طريقة الدفع غير متاحة.", HttpStatusCode.NotFound, "payment_method_not_found");

        var currentSub = await _db.TenantSubscriptions
            .FirstOrDefaultAsync(s => s.TenantId == tenantId && s.IsCurrent, cancellationToken);

        var payment = new SubscriptionPayment
        {
            TenantId = tenant.Id,
            SubscriptionId = currentSub?.Id,
            PlanId = plan.Id,
            PaymentMethodId = method.Id,
            Amount = plan.Price,
            Currency = plan.Currency,
            FlowType = method.FlowType,
            Status = PaymentStatuses.Pending,
            ReferenceNumber = dto.ReferenceNumber?.Trim(),
            CustomerNotes = dto.CustomerNotes?.Trim(),
            ProofFileName = dto.ProofFileName,
            ProofStoragePath = dto.ProofStoragePath
        };

        _db.SubscriptionPayments.Add(payment);
        await _db.SaveChangesAsync(cancellationToken);

        payment.Tenant = tenant;
        payment.Plan = plan;
        payment.PaymentMethod = method;
        return MapPayment(payment);
    }

    public async Task<AdminDashboardOverviewDto> GetOverviewAsync(CancellationToken cancellationToken = default)
    {
        var totalUsers = await _db.PlatformUsers.CountAsync(u => u.Role != PlatformRoles.SuperAdmin, cancellationToken);
        var totalStores = await _db.Tenants.CountAsync(t => t.Slug != "cashier-platform-admin", cancellationToken);

        var subs = await _db.TenantSubscriptions
            .AsNoTracking()
            .Where(s => s.IsCurrent)
            .ToListAsync(cancellationToken);

        var now = DateTime.UtcNow;
        var active = subs.Count(s => s.Status == SubscriptionStatuses.Active && s.ExpiresAtUtc > now);
        var trial = subs.Count(s => s.Status == SubscriptionStatuses.Trial && s.ExpiresAtUtc > now);
        var grace = subs.Count(s => s.Status == SubscriptionStatuses.GracePeriod);
        var expired = subs.Count(s => s.Status == SubscriptionStatuses.Expired || (s.Status is SubscriptionStatuses.Active or SubscriptionStatuses.Trial && s.ExpiresAtUtc <= now));
        var suspended = subs.Count(s => s.Status == SubscriptionStatuses.Suspended);

        var approvedPayments = await _db.SubscriptionPayments
            .AsNoTracking()
            .Where(p => p.Status == PaymentStatuses.Approved)
            .ToListAsync(cancellationToken);

        var pendingCount = await _db.SubscriptionPayments.CountAsync(p => p.Status == PaymentStatuses.Pending, cancellationToken);
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        return new AdminDashboardOverviewDto(
            TotalUsers: totalUsers,
            TotalStores: totalStores,
            ActiveSubscriptions: active,
            TrialSubscriptions: trial,
            GracePeriodSubscriptions: grace,
            ExpiredSubscriptions: expired,
            SuspendedSubscriptions: suspended,
            PendingPaymentsCount: pendingCount,
            TotalRevenue: approvedPayments.Sum(p => p.Amount),
            MonthlyRevenue: approvedPayments.Where(p => (p.ReviewedAtUtc ?? p.CreatedAtUtc) >= monthStart).Sum(p => p.Amount),
            Currency: "EGP");
    }

    public async Task<IReadOnlyList<AdminUserListItemDto>> GetUsersAsync(
        string? search,
        string? status,
        string? businessType,
        CancellationToken cancellationToken = default)
    {
        var query = _db.PlatformUsers
            .AsNoTracking()
            .Include(u => u.Tenant)
            .Where(u => u.Role != PlatformRoles.SuperAdmin);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(u =>
                u.FullName.ToLower().Contains(term) ||
                u.PhoneNumber.Contains(term) ||
                u.Tenant.StoreName.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(businessType))
        {
            query = query.Where(u => u.Tenant.BusinessType == businessType.Trim());
        }

        var users = await query
            .OrderByDescending(u => u.CreatedAtUtc)
            .ToListAsync(cancellationToken);

        var tenantIds = users.Select(u => u.TenantId).Distinct().ToList();

        var subs = await _db.TenantSubscriptions
            .AsNoTracking()
            .Include(s => s.Plan)
            .Where(s => tenantIds.Contains(s.TenantId) && s.IsCurrent)
            .ToListAsync(cancellationToken);

        var deviceCounts = await _db.SyncDevices
            .AsNoTracking()
            .Where(d => tenantIds.Contains(d.TenantId))
            .GroupBy(d => d.TenantId)
            .Select(g => new { TenantId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.TenantId, x => x.Count, cancellationToken);

        var paidSums = await _db.SubscriptionPayments
            .AsNoTracking()
            .Where(p => tenantIds.Contains(p.TenantId) && p.Status == PaymentStatuses.Approved)
            .GroupBy(p => p.TenantId)
            .Select(g => new { TenantId = g.Key, Total = g.Sum(x => x.Amount) })
            .ToDictionaryAsync(x => x.TenantId, x => x.Total, cancellationToken);

        var items = users.Select(u =>
        {
            var sub = subs.FirstOrDefault(s => s.TenantId == u.TenantId);
            return new AdminUserListItemDto(
                u.Id,
                u.TenantId,
                u.FullName,
                u.PhoneNumber,
                u.Email,
                u.Role,
                u.IsActive,
                u.Tenant.StoreName,
                u.Tenant.BusinessType,
                u.Tenant.IsActive,
                sub?.Plan.NameAr ?? u.Tenant.PlanCode,
                sub?.Status,
                sub?.ExpiresAtUtc,
                deviceCounts.GetValueOrDefault(u.TenantId),
                paidSums.GetValueOrDefault(u.TenantId));
        });

        if (!string.IsNullOrWhiteSpace(status))
        {
            items = items.Where(i => string.Equals(i.SubscriptionStatus, status.Trim(), StringComparison.OrdinalIgnoreCase));
        }

        return items.ToList();
    }

    public async Task<AdminUserCardDto> GetUserCardAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var user = await _db.PlatformUsers
            .AsNoTracking()
            .Include(u => u.Tenant)
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken)
            ?? throw new PlatformException("المستخدم غير موجود.", HttpStatusCode.NotFound, "user_not_found");

        var currentSub = await GetCurrentTenantSubscriptionAsync(user.TenantId, cancellationToken);

        var devices = await _db.SyncDevices
            .AsNoTracking()
            .Where(d => d.TenantId == user.TenantId)
            .OrderBy(d => d.DeviceCode)
            .Select(d => new SyncDeviceDto(
                d.Id, d.DeviceCode, d.DeviceName, d.Platform, d.BranchId, d.LastSyncedAtUtc, d.LastPulledVersion, d.IsActive))
            .ToListAsync(cancellationToken);

        var payments = await GetTenantPaymentsAsync(user.TenantId, cancellationToken);

        return new AdminUserCardDto(
            user.Id,
            user.TenantId,
            user.FullName,
            user.PhoneNumber,
            user.Email,
            user.Role,
            user.IsActive,
            user.CreatedAtUtc,
            user.LastLoginAtUtc,
            user.Tenant.StoreName,
            user.Tenant.BusinessType,
            user.Tenant.StorePhone,
            user.Tenant.Address,
            user.Tenant.Currency,
            user.Tenant.IsActive,
            currentSub,
            devices,
            payments);
    }

    public async Task<AdminUserCardDto> CreateUserAsync(AdminCreateUserRequest request, CancellationToken cancellationToken = default)
    {
        var phone = NormalizePhone(request.PhoneNumber);
        if (await _db.PlatformUsers.IgnoreQueryFilters().AnyAsync(u => u.PhoneNumber == phone, cancellationToken))
        {
            throw new PlatformException("رقم الهاتف مسجل بالفعل.", HttpStatusCode.Conflict, "phone_already_exists");
        }

        var role = PlatformRoles.All.Contains(request.Role) ? request.Role : PlatformRoles.TenantOwner;
        var slug = await GenerateUniqueSlugAsync(request.StoreName, cancellationToken);
        var settings = await EnsureSettingsAsync(cancellationToken);

        var plan = request.PlanId.HasValue
            ? await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.Id == request.PlanId.Value, cancellationToken)
            : await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.IsTrialPlan && p.IsActive, cancellationToken)
              ?? await _db.SubscriptionPlans.OrderBy(p => p.SortOrder).FirstOrDefaultAsync(cancellationToken);

        var tenant = new Tenant
        {
            StoreName = request.StoreName.Trim(),
            Slug = slug,
            BusinessType = request.BusinessType.Trim(),
            StorePhone = request.StorePhone?.Trim() ?? phone,
            Address = request.Address?.Trim(),
            PlanCode = plan?.Code ?? "Trial",
            IsActive = true
        };

        var branch = new Branch
        {
            Tenant = tenant,
            Name = "الفرع الرئيسي",
            Code = "MAIN",
            Phone = tenant.StorePhone,
            Address = tenant.Address,
            IsMainBranch = true,
            IsActive = true
        };

        foreach (var module in ServiceCatalog.FindByKey(tenant.BusinessType)?.DefaultModules ?? ["Dashboard", "Sales", "Products", "Settings"])
        {
            tenant.Modules.Add(new TenantModule { Tenant = tenant, ModuleKey = module, IsEnabled = true });
        }

        var user = new PlatformUser
        {
            Tenant = tenant,
            DefaultBranch = branch,
            FullName = request.FullName.Trim(),
            PhoneNumber = phone,
            Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLowerInvariant(),
            PasswordHash = _passwordHasher.HashPassword(request.Password),
            Role = role,
            IsActive = true
        };

        _db.Tenants.Add(tenant);
        _db.Branches.Add(branch);
        _db.PlatformUsers.Add(user);

        if (plan is not null)
        {
            var isTrial = plan.IsTrialPlan;
            var duration = isTrial ? settings.DefaultTrialDays : plan.DurationDays;
            _db.TenantSubscriptions.Add(new TenantSubscription
            {
                Tenant = tenant,
                PlanId = plan.Id,
                Status = isTrial ? SubscriptionStatuses.Trial : SubscriptionStatuses.Active,
                StartsAtUtc = DateTime.UtcNow,
                ExpiresAtUtc = DateTime.UtcNow.AddDays(Math.Max(1, duration)),
                IsCurrent = true
            });
        }

        await _db.SaveChangesAsync(cancellationToken);
        return await GetUserCardAsync(user.Id, cancellationToken);
    }

    public async Task<AdminUserCardDto> UpdateUserAsync(Guid userId, AdminUpdateUserRequest request, CancellationToken cancellationToken = default)
    {
        var user = await _db.PlatformUsers
            .Include(u => u.Tenant)
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken)
            ?? throw new PlatformException("المستخدم غير موجود.", HttpStatusCode.NotFound, "user_not_found");

        var phone = NormalizePhone(request.PhoneNumber);
        var duplicatePhone = await _db.PlatformUsers
            .IgnoreQueryFilters()
            .AnyAsync(u => u.Id != userId && u.PhoneNumber == phone, cancellationToken);

        if (duplicatePhone)
        {
            throw new PlatformException("رقم الهاتف مستخدم لحساب آخر.", HttpStatusCode.Conflict, "phone_already_exists");
        }

        user.FullName = request.FullName.Trim();
        user.PhoneNumber = phone;
        user.Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLowerInvariant();
        if (PlatformRoles.All.Contains(request.Role))
        {
            user.Role = request.Role;
        }
        user.IsActive = request.IsActive;
        if (!string.IsNullOrWhiteSpace(request.NewPassword))
        {
            user.PasswordHash = _passwordHasher.HashPassword(request.NewPassword);
        }

        user.Tenant.StoreName = request.StoreName.Trim();
        user.Tenant.BusinessType = request.BusinessType.Trim();
        user.Tenant.StorePhone = request.StorePhone?.Trim();
        user.Tenant.Address = request.Address?.Trim();
        user.Tenant.IsActive = request.IsTenantActive;

        await _db.SaveChangesAsync(cancellationToken);
        return await GetUserCardAsync(user.Id, cancellationToken);
    }

    public async Task DeleteUserAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var user = await _db.PlatformUsers
            .Include(u => u.Tenant)
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken)
            ?? throw new PlatformException("المستخدم غير موجود.", HttpStatusCode.NotFound, "user_not_found");

        if (user.Role == PlatformRoles.SuperAdmin)
        {
            throw new PlatformException("لا يمكن حذف حساب مدير المنصة.", HttpStatusCode.BadRequest, "cannot_delete_superadmin");
        }

        _db.PlatformUsers.Remove(user);
        _db.Tenants.Remove(user.Tenant);
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task<TenantSubscriptionDto> ManageSubscriptionAsync(
        Guid tenantId,
        ChangeSubscriptionRequest request,
        CancellationToken cancellationToken = default)
    {
        var tenant = await _db.Tenants.FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken)
            ?? throw new PlatformException("المتجر غير موجود.", HttpStatusCode.NotFound, "tenant_not_found");

        var plan = await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.Id == request.PlanId, cancellationToken)
            ?? throw new PlatformException("الباقة غير موجودة.", HttpStatusCode.NotFound, "plan_not_found");

        var settings = await EnsureSettingsAsync(cancellationToken);
        var now = DateTime.UtcNow;

        var current = await _db.TenantSubscriptions
            .FirstOrDefaultAsync(s => s.TenantId == tenantId && s.IsCurrent, cancellationToken);

        var action = request.Action.Trim();
        TenantSubscription target;

        if (action.Equals("Renew", StringComparison.OrdinalIgnoreCase) && current is not null && current.PlanId == plan.Id)
        {
            var baseDate = current.ExpiresAtUtc > now ? current.ExpiresAtUtc : now;
            var days = request.DurationDays ?? plan.DurationDays;
            current.ExpiresAtUtc = baseDate.AddDays(Math.Max(1, days));
            current.Status = SubscriptionStatuses.Active;
            current.GraceEndsAtUtc = null;
            current.Notes = request.Notes?.Trim() ?? current.Notes;
            tenant.IsActive = true;
            target = current;
        }
        else
        {
            if (current is not null)
            {
                current.IsCurrent = false;
            }

            var status = action switch
            {
                "Trial" => SubscriptionStatuses.Trial,
                "GracePeriod" => SubscriptionStatuses.GracePeriod,
                "Suspend" => SubscriptionStatuses.Suspended,
                "Expire" => SubscriptionStatuses.Expired,
                _ => SubscriptionStatuses.Active
            };

            var days = request.DurationDays ?? (status == SubscriptionStatuses.Trial ? settings.DefaultTrialDays : plan.DurationDays);
            DateTime expiresAt = status switch
            {
                SubscriptionStatuses.Expired => now.AddSeconds(-1),
                SubscriptionStatuses.GracePeriod => now,
                _ => now.AddDays(Math.Max(1, days))
            };

            DateTime? graceEnds = status == SubscriptionStatuses.GracePeriod
                ? now.AddDays(Math.Max(1, request.DurationDays ?? settings.DefaultGracePeriodDays))
                : null;

            target = new TenantSubscription
            {
                TenantId = tenant.Id,
                PlanId = plan.Id,
                Status = status,
                StartsAtUtc = now,
                ExpiresAtUtc = expiresAt,
                GraceEndsAtUtc = graceEnds,
                Notes = request.Notes?.Trim(),
                IsCurrent = true
            };

            tenant.PlanCode = plan.Code;
            tenant.IsActive = status != SubscriptionStatuses.Suspended;
            _db.TenantSubscriptions.Add(target);
        }

        if (request.AmountPaid.HasValue && request.AmountPaid.Value > 0)
        {
            _db.SubscriptionPayments.Add(new SubscriptionPayment
            {
                TenantId = tenant.Id,
                Subscription = target,
                PlanId = plan.Id,
                Amount = request.AmountPaid.Value,
                Currency = plan.Currency,
                FlowType = PaymentFlowTypes.Manual,
                Status = PaymentStatuses.Approved,
                ReferenceNumber = request.ReferenceNumber?.Trim(),
                AdminNotes = request.Notes?.Trim() ?? "تسجيل دفعة من لوحة الأدمن",
                ReviewedAtUtc = now
            });
        }

        await _db.SaveChangesAsync(cancellationToken);
        target.Plan = plan;
        return MapSubscription(target);
    }

    public async Task<IReadOnlyList<SubscriptionPlanDto>> GetAllPlansAsync(CancellationToken cancellationToken = default)
    {
        var plans = await _db.SubscriptionPlans
            .AsNoTracking()
            .OrderBy(p => p.SortOrder)
            .ThenBy(p => p.Price)
            .ToListAsync(cancellationToken);

        return plans.Select(MapPlan).ToList();
    }

    public async Task<SubscriptionPlanDto> CreatePlanAsync(UpsertPlanRequest request, CancellationToken cancellationToken = default)
    {
        var code = request.Code.Trim();
        if (await _db.SubscriptionPlans.IgnoreQueryFilters().AnyAsync(p => p.Code == code, cancellationToken))
        {
            throw new PlatformException("كود الباقة مستخدم بالفعل.", HttpStatusCode.Conflict, "plan_code_exists");
        }

        var plan = new SubscriptionPlan
        {
            Code = code,
            NameAr = request.NameAr.Trim(),
            DescriptionAr = request.DescriptionAr?.Trim() ?? string.Empty,
            Price = request.Price,
            Currency = request.Currency.Trim().ToUpperInvariant(),
            DurationDays = request.DurationDays,
            TermsAr = request.TermsAr?.Trim(),
            FeaturesJson = JsonSerializer.Serialize(request.Features ?? []),
            MaxBranches = request.MaxBranches,
            MaxUsers = request.MaxUsers,
            MaxDevices = request.MaxDevices,
            AllowOfflineSync = request.AllowOfflineSync,
            IsActive = request.IsActive,
            IsHidden = request.IsHidden,
            IsTrialPlan = request.IsTrialPlan,
            SortOrder = request.SortOrder
        };

        _db.SubscriptionPlans.Add(plan);
        await _db.SaveChangesAsync(cancellationToken);
        return MapPlan(plan);
    }

    public async Task<SubscriptionPlanDto> UpdatePlanAsync(Guid planId, UpsertPlanRequest request, CancellationToken cancellationToken = default)
    {
        var plan = await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.Id == planId, cancellationToken)
            ?? throw new PlatformException("الباقة غير موجودة.", HttpStatusCode.NotFound, "plan_not_found");

        plan.Code = request.Code.Trim();
        plan.NameAr = request.NameAr.Trim();
        plan.DescriptionAr = request.DescriptionAr?.Trim() ?? string.Empty;
        plan.Price = request.Price;
        plan.Currency = request.Currency.Trim().ToUpperInvariant();
        plan.DurationDays = request.DurationDays;
        plan.TermsAr = request.TermsAr?.Trim();
        plan.FeaturesJson = JsonSerializer.Serialize(request.Features ?? []);
        plan.MaxBranches = request.MaxBranches;
        plan.MaxUsers = request.MaxUsers;
        plan.MaxDevices = request.MaxDevices;
        plan.AllowOfflineSync = request.AllowOfflineSync;
        plan.IsActive = request.IsActive;
        plan.IsHidden = request.IsHidden;
        plan.IsTrialPlan = request.IsTrialPlan;
        plan.SortOrder = request.SortOrder;

        await _db.SaveChangesAsync(cancellationToken);
        return MapPlan(plan);
    }

    public async Task<IReadOnlyList<PaymentMethodDto>> GetAllPaymentMethodsAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _db.PaymentMethods
            .AsNoTracking()
            .OrderBy(m => m.SortOrder)
            .ToListAsync(cancellationToken);

        return rows.Select(MapPaymentMethod).ToList();
    }

    public async Task<PaymentMethodDto> CreatePaymentMethodAsync(UpsertPaymentMethodRequest request, CancellationToken cancellationToken = default)
    {
        var code = request.Code.Trim().ToLowerInvariant();
        if (await _db.PaymentMethods.IgnoreQueryFilters().AnyAsync(m => m.Code == code, cancellationToken))
        {
            throw new PlatformException("كود طريقة الدفع موجود بالفعل.", HttpStatusCode.Conflict, "method_code_exists");
        }

        var method = new PaymentMethodConfig
        {
            Code = code,
            NameAr = request.NameAr.Trim(),
            FlowType = PaymentFlowTypes.All.Contains(request.FlowType) ? request.FlowType : PaymentFlowTypes.Manual,
            InstructionsAr = request.InstructionsAr?.Trim(),
            GatewayProvider = request.GatewayProvider?.Trim(),
            AccountInfo = request.AccountInfo?.Trim(),
            SortOrder = request.SortOrder,
            IsActive = request.IsActive
        };

        _db.PaymentMethods.Add(method);
        await _db.SaveChangesAsync(cancellationToken);
        return MapPaymentMethod(method);
    }

    public async Task<PaymentMethodDto> UpdatePaymentMethodAsync(Guid methodId, UpsertPaymentMethodRequest request, CancellationToken cancellationToken = default)
    {
        var method = await _db.PaymentMethods.FirstOrDefaultAsync(m => m.Id == methodId, cancellationToken)
            ?? throw new PlatformException("طريقة الدفع غير موجودة.", HttpStatusCode.NotFound, "method_not_found");

        method.Code = request.Code.Trim().ToLowerInvariant();
        method.NameAr = request.NameAr.Trim();
        method.FlowType = PaymentFlowTypes.All.Contains(request.FlowType) ? request.FlowType : method.FlowType;
        method.InstructionsAr = request.InstructionsAr?.Trim();
        method.GatewayProvider = request.GatewayProvider?.Trim();
        method.AccountInfo = request.AccountInfo?.Trim();
        method.SortOrder = request.SortOrder;
        method.IsActive = request.IsActive;

        await _db.SaveChangesAsync(cancellationToken);
        return MapPaymentMethod(method);
    }

    public async Task<IReadOnlyList<SubscriptionPaymentDto>> GetPaymentsAsync(string? status, CancellationToken cancellationToken = default)
    {
        var query = _db.SubscriptionPayments
            .AsNoTracking()
            .Include(p => p.Tenant)
            .Include(p => p.Plan)
            .Include(p => p.PaymentMethod)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(p => p.Status == status.Trim());
        }

        var rows = await query
            .OrderByDescending(p => p.CreatedAtUtc)
            .ToListAsync(cancellationToken);

        return rows.Select(MapPayment).ToList();
    }

    public async Task<SubscriptionPaymentDto> ReviewPaymentAsync(
        Guid paymentId,
        Guid adminUserId,
        ReviewPaymentRequest request,
        CancellationToken cancellationToken = default)
    {
        var payment = await _db.SubscriptionPayments
            .Include(p => p.Tenant)
            .Include(p => p.Plan)
            .Include(p => p.PaymentMethod)
            .FirstOrDefaultAsync(p => p.Id == paymentId, cancellationToken)
            ?? throw new PlatformException("الدفعة غير موجودة.", HttpStatusCode.NotFound, "payment_not_found");

        if (payment.Status != PaymentStatuses.Pending)
        {
            throw new PlatformException("تمت مراجعة هذه الدفعة بالفعل.", HttpStatusCode.BadRequest, "payment_already_reviewed");
        }

        payment.ReviewedAtUtc = DateTime.UtcNow;
        payment.ReviewedByUserId = adminUserId;
        payment.AdminNotes = request.AdminNotes?.Trim();

        if (request.Approve)
        {
            payment.Status = PaymentStatuses.Approved;

            // Automatically activate or renew the store subscription!
            var current = await _db.TenantSubscriptions
                .FirstOrDefaultAsync(s => s.TenantId == payment.TenantId && s.IsCurrent, cancellationToken);

            var now = DateTime.UtcNow;
            if (current is not null && current.PlanId == payment.PlanId)
            {
                var startFrom = current.ExpiresAtUtc > now ? current.ExpiresAtUtc : now;
                current.ExpiresAtUtc = startFrom.AddDays(Math.Max(1, payment.Plan.DurationDays));
                current.Status = SubscriptionStatuses.Active;
                current.GraceEndsAtUtc = null;
                payment.SubscriptionId = current.Id;
            }
            else
            {
                if (current is not null)
                {
                    current.IsCurrent = false;
                }

                var newSub = new TenantSubscription
                {
                    TenantId = payment.TenantId,
                    PlanId = payment.PlanId,
                    Status = SubscriptionStatuses.Active,
                    StartsAtUtc = now,
                    ExpiresAtUtc = now.AddDays(Math.Max(1, payment.Plan.DurationDays)),
                    IsCurrent = true
                };
                _db.TenantSubscriptions.Add(newSub);
                payment.Subscription = newSub;
            }

            payment.Tenant.PlanCode = payment.Plan.Code;
            payment.Tenant.IsActive = true;
        }
        else
        {
            payment.Status = PaymentStatuses.Rejected;
        }

        await _db.SaveChangesAsync(cancellationToken);
        return MapPayment(payment);
    }

    public async Task<(string Path, string FileName)?> GetPaymentProofFileAsync(Guid paymentId, CancellationToken cancellationToken = default)
    {
        var payment = await _db.SubscriptionPayments
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == paymentId, cancellationToken);

        if (payment is null || string.IsNullOrWhiteSpace(payment.ProofStoragePath) || !File.Exists(payment.ProofStoragePath))
        {
            return null;
        }

        return (payment.ProofStoragePath, payment.ProofFileName ?? Path.GetFileName(payment.ProofStoragePath));
    }

    public async Task<GeneralSettingsDto> UpdateGeneralSettingsAsync(GeneralSettingsDto dto, CancellationToken cancellationToken = default)
    {
        var s = await EnsureSettingsAsync(cancellationToken);
        s.PlatformName = string.IsNullOrWhiteSpace(dto.PlatformName) ? s.PlatformName : dto.PlatformName.Trim();
        s.HeroHeadlineAr = dto.HeroHeadlineAr?.Trim() ?? s.HeroHeadlineAr;
        s.HeroSubtitleAr = dto.HeroSubtitleAr?.Trim() ?? s.HeroSubtitleAr;
        s.AboutTitleAr = dto.AboutTitleAr?.Trim() ?? s.AboutTitleAr;
        s.AboutBodyAr = dto.AboutBodyAr?.Trim() ?? s.AboutBodyAr;
        s.TermsAr = dto.TermsAr?.Trim() ?? s.TermsAr;
        s.PrivacyPolicyAr = dto.PrivacyPolicyAr?.Trim() ?? s.PrivacyPolicyAr;
        s.SupportPhone = dto.SupportPhone?.Trim();
        s.WhatsappNumber = dto.WhatsappNumber?.Trim();
        s.SupportEmail = dto.SupportEmail?.Trim();
        s.AddressAr = dto.AddressAr?.Trim();
        s.FooterLinksJson = JsonSerializer.Serialize(dto.FooterLinks ?? []);
        s.CopyrightTextAr = string.IsNullOrWhiteSpace(dto.CopyrightTextAr) ? s.CopyrightTextAr : dto.CopyrightTextAr.Trim();
        s.DefaultTrialDays = Math.Clamp(dto.DefaultTrialDays, 1, 365);
        s.DefaultGracePeriodDays = Math.Clamp(dto.DefaultGracePeriodDays, 0, 90);

        await _db.SaveChangesAsync(cancellationToken);
        return await GetGeneralSettingsAsync(cancellationToken);
    }

    public async Task<BusinessTypeConfigDto> UpdateBusinessTypeAsync(Guid id, UpdateBusinessTypeRequest request, CancellationToken cancellationToken = default)
    {
        var row = await _db.BusinessTypesConfig.FirstOrDefaultAsync(b => b.Id == id, cancellationToken)
            ?? throw new PlatformException("نوع النشاط غير موجود.", HttpStatusCode.NotFound, "business_type_not_found");

        row.NameAr = request.NameAr.Trim();
        if (!string.IsNullOrWhiteSpace(request.NameEn)) row.NameEn = request.NameEn.Trim();
        row.DescriptionAr = request.DescriptionAr?.Trim() ?? string.Empty;
        row.FeaturesJson = JsonSerializer.Serialize(request.Features ?? []);
        row.IsAvailable = request.IsAvailable;
        row.SortOrder = request.SortOrder;

        await _db.SaveChangesAsync(cancellationToken);
        return MapBusinessType(row);
    }

    private async Task<PlatformGeneralSetting> EnsureSettingsAsync(CancellationToken cancellationToken)
    {
        var s = await _db.PlatformSettings.FirstOrDefaultAsync(x => x.Key == "default", cancellationToken);
        if (s is not null) return s;

        s = new PlatformGeneralSetting { Key = "default" };
        _db.PlatformSettings.Add(s);
        await _db.SaveChangesAsync(cancellationToken);
        return s;
    }

    private static SubscriptionPlanDto MapPlan(SubscriptionPlan p) =>
        new(
            p.Id,
            p.Code,
            p.NameAr,
            p.DescriptionAr,
            p.Price,
            p.Currency,
            p.DurationDays,
            p.TermsAr,
            DeserializeList(p.FeaturesJson),
            p.MaxBranches,
            p.MaxUsers,
            p.MaxDevices,
            p.AllowOfflineSync,
            p.IsActive,
            p.IsHidden,
            p.IsTrialPlan,
            p.SortOrder);

    private static PaymentMethodDto MapPaymentMethod(PaymentMethodConfig m) =>
        new(m.Id, m.Code, m.NameAr, m.FlowType, m.InstructionsAr, m.GatewayProvider, m.AccountInfo, m.SortOrder, m.IsActive);

    private static TenantSubscriptionDto MapSubscription(TenantSubscription s)
    {
        var effectiveEnd = s.Status == SubscriptionStatuses.GracePeriod && s.GraceEndsAtUtc.HasValue
            ? s.GraceEndsAtUtc.Value
            : s.ExpiresAtUtc;
        var daysLeft = Math.Max(0, (int)Math.Ceiling((effectiveEnd - DateTime.UtcNow).TotalDays));
        return new(
            s.Id,
            s.TenantId,
            s.PlanId,
            s.Plan.Code,
            s.Plan.NameAr,
            s.Status,
            s.StartsAtUtc,
            s.ExpiresAtUtc,
            s.GraceEndsAtUtc,
            daysLeft,
            s.Plan.MaxBranches,
            s.Plan.MaxUsers,
            s.Plan.MaxDevices,
            s.Plan.AllowOfflineSync,
            s.Notes);
    }

    private static SubscriptionPaymentDto MapPayment(SubscriptionPayment p) =>
        new(
            p.Id,
            p.TenantId,
            p.Tenant.StoreName,
            p.PlanId,
            p.Plan.NameAr,
            p.PaymentMethodId,
            p.PaymentMethod?.NameAr,
            p.Amount,
            p.Currency,
            p.FlowType,
            p.Status,
            p.ReferenceNumber,
            p.ProofFileName,
            !string.IsNullOrWhiteSpace(p.ProofStoragePath),
            p.CustomerNotes,
            p.AdminNotes,
            p.CreatedAtUtc,
            p.ReviewedAtUtc);

    private static BusinessTypeConfigDto MapBusinessType(BusinessTypeConfig b) =>
        new(b.Id, b.Key, b.NameAr, b.NameEn, b.DescriptionAr, b.Icon, b.RoutePrefix, DeserializeList(b.FeaturesJson), b.IsAvailable, b.SortOrder);

    private static IReadOnlyList<string> DeserializeList(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return [];
        try
        {
            return JsonSerializer.Deserialize<List<string>>(json) ?? [];
        }
        catch
        {
            return [];
        }
    }

    private static string NormalizePhone(string raw) =>
        string.IsNullOrWhiteSpace(raw) ? string.Empty : Regex.Replace(raw.Trim(), @"[^\d+]", string.Empty);

    private async Task<string> GenerateUniqueSlugAsync(string storeName, CancellationToken cancellationToken)
    {
        var baseSlug = Regex.Replace(storeName.Trim().ToLowerInvariant(), @"[^a-z0-9]+", "-").Trim('-');
        if (string.IsNullOrWhiteSpace(baseSlug)) baseSlug = "store";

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
