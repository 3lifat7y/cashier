using CashierPlatform.Core.Constants;
using CashierPlatform.Core.Contracts;
using CashierPlatform.Core.Entities;
using CashierPlatform.Core.Options;
using CashierPlatform.Core.Persistence;
using CashierPlatform.Core.Services;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace CashierPlatform.Tests;

public class PlatformAdminTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly PlatformDbContext _db;
    private readonly PlatformAuthService _authService;
    private readonly PlatformAdminService _adminService;

    public PlatformAdminTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        _db = new PlatformDbContext(
            new DbContextOptionsBuilder<PlatformDbContext>().UseSqlite(_connection).Options);

        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Platform:Name"] = "cashier",
                ["Platform:SuperAdminPhone"] = "01000000000",
                ["Platform:SuperAdminPassword"] = "Admin123!"
            })
            .Build();

        var hasher = new PasswordHasher();
        var initializer = new PlatformDbInitializer(_db, hasher, config, NullLogger<PlatformDbInitializer>.Instance);
        initializer.InitializeAsync().GetAwaiter().GetResult();

        var jwt = new PlatformJwtService(Options.Create(new JwtOptions
        {
            SecretKey = "CashierPlatformAdminTestSecretKeyMustBe32CharsLong!",
            Issuer = "CashierPlatform.Tests",
            Audience = "CashierPlatform.Client",
            ExpiryHours = 12
        }));

        _authService = new PlatformAuthService(_db, hasher, jwt);
        _adminService = new PlatformAdminService(_db, hasher);
    }

    [Fact]
    public async Task FullAdminLifecycle_Plans_ManualPaymentApproval_GracePeriod_Settings_WorkEndToEnd()
    {
        // 1. Seeded SuperAdmin logs in and redirects to /admin
        var adminLogin = await _authService.LoginAsync(new LoginRequest("01000000000", "Admin123!"));
        adminLogin.RedirectRoute.Should().Be("/admin");
        adminLogin.User.Role.Should().Be(PlatformRoles.SuperAdmin);

        // 2. Public catalog seeded (3 plans, 2 payment methods, 5 business types)
        var plans = await _adminService.GetPublicPlansAsync();
        plans.Should().HaveCount(3);
        var proPlan = plans.First(p => p.Code == "Pro");

        var methods = await _adminService.GetPublicPaymentMethodsAsync();
        methods.Should().ContainSingle(m => m.FlowType == PaymentFlowTypes.Manual);
        var manualMethod = methods.First();

        // 3. Custom TrialDays setting applies to new registrations automatically
        var settings = await _adminService.GetGeneralSettingsAsync();
        await _adminService.UpdateGeneralSettingsAsync(settings with { DefaultTrialDays = 21, DefaultGracePeriodDays = 5 });

        var reg = await _authService.RegisterAsync(new RegisterTenantRequest(
            "كريم سعيد", "01011223344", "Pass1234!", null,
            BusinessTypes.GeneralCashier, "ماركت السعادة", null, "القاهرة", "EGP", "Africa/Cairo", null));

        // New accounts start unsubscribed and are routed to /plans
        reg.RedirectRoute.Should().Be("/plans");
        reg.HasActiveSubscription.Should().BeFalse();

        // Login before subscribing also routes to /plans
        var unsubscribedLogin = await _authService.LoginAsync(new LoginRequest("01011223344", "Pass1234!"));
        unsubscribedLogin.RedirectRoute.Should().Be("/plans");
        unsubscribedLogin.HasActiveSubscription.Should().BeFalse();

        // Activating Trial from /plans uses DefaultTrialDays (21) and then login routes to /cashier
        var sub = await _adminService.ActivateTrialAsync(reg.Tenant.Id, null);
        sub.Status.Should().Be(SubscriptionStatuses.Trial);
        sub.DaysRemaining.Should().BeInRange(20, 22);

        var trialLogin = await _authService.LoginAsync(new LoginRequest("01011223344", "Pass1234!"));
        trialLogin.RedirectRoute.Should().Be("/cashier");
        trialLogin.HasActiveSubscription.Should().BeTrue();

        // 4. Tenant submits manual payment -> pending review -> Admin approves -> Pro plan activated!
        var payment = await _adminService.SubmitManualPaymentAsync(
            reg.Tenant.Id,
            new SubmitManualPaymentDto(proPlan.Id, manualMethod.Id, "INSTA-9988", "تم التحويل", "receipt.png", null));
        payment.Status.Should().Be(PaymentStatuses.Pending);

        // Login while Pending (with no active sub) routes to /subscription-pending
        var expiredSub = await _db.TenantSubscriptions.FirstAsync(s => s.TenantId == reg.Tenant.Id && s.IsCurrent);
        expiredSub.Status = SubscriptionStatuses.Expired;
        expiredSub.ExpiresAtUtc = DateTime.UtcNow.AddDays(-1);
        await _db.SaveChangesAsync();

        var pendingLogin = await _authService.LoginAsync(new LoginRequest("01011223344", "Pass1234!"));
        pendingLogin.RedirectRoute.Should().Be("/subscription-pending");
        pendingLogin.LastPaymentStatus.Should().Be(PaymentStatuses.Pending);
        pendingLogin.HasActiveSubscription.Should().BeFalse();

        // Rejected receipt test
        var badPayment = await _adminService.SubmitManualPaymentAsync(
            reg.Tenant.Id,
            new SubmitManualPaymentDto(proPlan.Id, manualMethod.Id, "BAD-0001", null, "blurry.png", null));
        await _adminService.ReviewPaymentAsync(
            badPayment.Id, adminLogin.User.Id, new ReviewPaymentRequest(false, "صورة الإيصال غير واضحة"));

        var rejectedLogin = await _authService.LoginAsync(new LoginRequest("01011223344", "Pass1234!"));
        rejectedLogin.RedirectRoute.Should().Be("/subscription-rejected");
        rejectedLogin.LastPaymentStatus.Should().Be(PaymentStatuses.Rejected);
        rejectedLogin.LastPaymentNote.Should().Be("صورة الإيصال غير واضحة");

        var overviewBefore = await _adminService.GetOverviewAsync();
        overviewBefore.PendingPaymentsCount.Should().Be(1);
        overviewBefore.TotalRevenue.Should().Be(0m);

        var reviewed = await _adminService.ReviewPaymentAsync(
            payment.Id, adminLogin.User.Id, new ReviewPaymentRequest(true, "تم التحقق من التحويل"));
        reviewed.Status.Should().Be(PaymentStatuses.Approved);

        var approvedLogin = await _authService.LoginAsync(new LoginRequest("01011223344", "Pass1234!"));
        approvedLogin.RedirectRoute.Should().Be("/cashier");
        approvedLogin.HasActiveSubscription.Should().BeTrue();

        var overviewAfter = await _adminService.GetOverviewAsync();
        overviewAfter.ActiveSubscriptions.Should().Be(1);
        overviewAfter.PendingPaymentsCount.Should().Be(0);
        overviewAfter.TotalRevenue.Should().Be(proPlan.Price);

        // 5. User Card shows full info + payments + grace period action works
        var card = await _adminService.GetUserCardAsync(reg.User.Id);
        card.CurrentSubscription!.PlanCode.Should().Be("Pro");
        card.CurrentSubscription.AllowOfflineSync.Should().BeTrue();
        card.Payments.Should().ContainSingle(p => p.Status == PaymentStatuses.Approved);

        var graceSub = await _adminService.ManageSubscriptionAsync(
            reg.Tenant.Id,
            new ChangeSubscriptionRequest(proPlan.Id, "GracePeriod", null, null, null, "فترة سماح 5 أيام"));
        graceSub.Status.Should().Be(SubscriptionStatuses.GracePeriod);
        graceSub.GraceEndsAtUtc.Should().NotBeNull();
        graceSub.DaysRemaining.Should().BeInRange(4, 6);

        // 6. Soft delete user removes from active list
        await _adminService.DeleteUserAsync(reg.User.Id);
        var activeUsers = await _adminService.GetUsersAsync(null, null, null);
        activeUsers.Should().BeEmpty();
    }

    public void Dispose()
    {
        _db.Dispose();
        _connection.Dispose();
    }
}
