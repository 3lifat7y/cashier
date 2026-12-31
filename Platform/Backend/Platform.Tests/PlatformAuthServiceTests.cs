using System.IdentityModel.Tokens.Jwt;
using System.Net;
using CashierPlatform.Core.Constants;
using CashierPlatform.Core.Contracts;
using CashierPlatform.Core.Exceptions;
using CashierPlatform.Core.Options;
using CashierPlatform.Core.Persistence;
using CashierPlatform.Core.Services;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace CashierPlatform.Tests;

public class PlatformAuthServiceTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly PlatformDbContext _db;
    private readonly PlatformAuthService _service;

    public PlatformAuthServiceTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<PlatformDbContext>()
            .UseSqlite(_connection)
            .Options;

        _db = new PlatformDbContext(options);
        _db.Database.EnsureCreated();

        var jwtOptions = Options.Create(new JwtOptions
        {
            SecretKey = "CashierPlatformUnitTestSecretKeyMustBeAtLeast32Chars!",
            Issuer = "CashierPlatform.Tests",
            Audience = "CashierPlatform.Client",
            ExpiryHours = 12
        });

        _service = new PlatformAuthService(_db, new PasswordHasher(), new PlatformJwtService(jwtOptions));
    }

    [Fact]
    public async Task RegisterAsync_WithGeneralCashier_CreatesTenantBranchModulesAndReturnsValidJwt()
    {
        var request = new RegisterTenantRequest(
            FullName: "أحمد محمد",
            PhoneNumber: "01012345678",
            Password: "Password123!",
            Email: "ahmed@example.com",
            BusinessType: BusinessTypes.GeneralCashier,
            StoreName: "سوبر ماركت النور",
            StorePhone: "01099998888",
            Address: "مدينة نصر، القاهرة",
            Currency: "EGP",
            TimeZoneId: "Africa/Cairo",
            ReceiptFooter: "شكراً لزيارتكم");

        var response = await _service.RegisterAsync(request);

        response.RedirectRoute.Should().Be("/plans");
        response.HasActiveSubscription.Should().BeFalse();
        response.Tenant.StoreName.Should().Be("سوبر ماركت النور");
        response.Tenant.BusinessType.Should().Be(BusinessTypes.GeneralCashier);
        response.Tenant.EnabledModules.Should().Contain(["Dashboard", "Sales", "Products", "Inventory"]);
        response.Branch.IsMainBranch.Should().BeTrue();
        response.Branch.Code.Should().Be("MAIN");
        response.User.Role.Should().Be(PlatformRoles.TenantOwner);

        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(response.AccessToken);
        jwt.Claims.First(c => c.Type == "tenant_id").Value.Should().Be(response.Tenant.Id.ToString());
        jwt.Claims.First(c => c.Type == "store_name").Value.Should().Be("سوبر ماركت النور");
        jwt.Claims.First(c => c.Type == "business_type").Value.Should().Be(BusinessTypes.GeneralCashier);
        jwt.Claims.First(c => c.Type == "branch_id").Value.Should().Be(response.Branch.Id.ToString());
    }

    [Fact]
    public async Task RegisterAsync_WithComingSoonService_ThrowsBadRequest()
    {
        var request = new RegisterTenantRequest(
            FullName: "سارة علي",
            PhoneNumber: "01122334455",
            Password: "Password123!",
            Email: null,
            BusinessType: BusinessTypes.Perfumes,
            StoreName: "عطور الورد",
            StorePhone: null,
            Address: null,
            Currency: "EGP",
            TimeZoneId: "Africa/Cairo",
            ReceiptFooter: null);

        var act = () => _service.RegisterAsync(request);
        var ex = await act.Should().ThrowAsync<PlatformException>();
        ex.Which.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        ex.Which.ErrorCode.Should().Be("service_coming_soon");
    }

    [Fact]
    public async Task RegisterAsync_WithDuplicatePhone_ThrowsConflict()
    {
        var request = new RegisterTenantRequest(
            FullName: "خالد حسن",
            PhoneNumber: "01233445566",
            Password: "Password123!",
            Email: null,
            BusinessType: BusinessTypes.GeneralCashier,
            StoreName: "كاشير الأمل",
            StorePhone: null,
            Address: null,
            Currency: "EGP",
            TimeZoneId: "Africa/Cairo",
            ReceiptFooter: null);

        await _service.RegisterAsync(request);

        var act = () => _service.RegisterAsync(request with { StoreName = "كاشير تاني" });
        var ex = await act.Should().ThrowAsync<PlatformException>();
        ex.Which.StatusCode.Should().Be(HttpStatusCode.Conflict);
        ex.Which.ErrorCode.Should().Be("phone_already_exists");
    }

    [Fact]
    public async Task LoginAsync_ValidAndInvalidCredentials_BehavesProperly()
    {
        await _service.RegisterAsync(new RegisterTenantRequest(
            FullName: "منى سامي",
            PhoneNumber: "01555667788",
            Password: "StrongPassword1!",
            Email: null,
            BusinessType: BusinessTypes.GeneralCashier,
            StoreName: "ماركت السلام",
            StorePhone: null,
            Address: null,
            Currency: "EGP",
            TimeZoneId: "Africa/Cairo",
            ReceiptFooter: null));

        var ok = await _service.LoginAsync(new LoginRequest("01555667788", "StrongPassword1!"));
        ok.Tenant.StoreName.Should().Be("ماركت السلام");
        ok.RedirectRoute.Should().Be("/plans");
        ok.HasActiveSubscription.Should().BeFalse();

        var bad = () => _service.LoginAsync(new LoginRequest("01555667788", "WrongPassword!"));
        var ex = await bad.Should().ThrowAsync<PlatformException>();
        ex.Which.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task UpdateTenantProfile_AndSyncDevices_WorkAndIncrementSyncVersion()
    {
        var reg = await _service.RegisterAsync(new RegisterTenantRequest(
            FullName: "يوسف عادل",
            PhoneNumber: "01077776666",
            Password: "Password123!",
            Email: null,
            BusinessType: BusinessTypes.GeneralCashier,
            StoreName: "الاسم القديم",
            StorePhone: null,
            Address: null,
            Currency: "EGP",
            TimeZoneId: "Africa/Cairo",
            ReceiptFooter: null));

        var updated = await _service.UpdateTenantProfileAsync(reg.Tenant.Id, new UpdateTenantProfileRequest(
            StoreName: "كاشير الفتح",
            StorePhone: "01000001111",
            Address: "الجيزة",
            Currency: "EGP",
            TimeZoneId: "Africa/Cairo",
            LogoUrl: null,
            ReceiptFooter: "أهلاً بكم"));

        updated.StoreName.Should().Be("كاشير الفتح");

        var tenantEntity = await _db.Tenants.FirstAsync(t => t.Id == reg.Tenant.Id);
        tenantEntity.SyncVersion.Should().Be(2);

        var d1 = await _service.RegisterSyncDeviceAsync(reg.Tenant.Id, new RegisterSyncDeviceRequest("جهاز الكاشير 1", "Desktop", null));
        var d2 = await _service.RegisterSyncDeviceAsync(reg.Tenant.Id, new RegisterSyncDeviceRequest("جهاز الكاشير 2", "Desktop", null));

        d1.DeviceCode.Should().Be("D01");
        d2.DeviceCode.Should().Be("D02");

        var devices = await _service.GetSyncDevicesAsync(reg.Tenant.Id);
        devices.Should().HaveCount(2);

        // Soft delete check for sync safety
        var deviceEntity = await _db.SyncDevices.FirstAsync(d => d.Id == d2.Id);
        _db.SyncDevices.Remove(deviceEntity);
        await _db.SaveChangesAsync();

        (await _service.GetSyncDevicesAsync(reg.Tenant.Id)).Should().HaveCount(1);
        var deletedRaw = await _db.SyncDevices.IgnoreQueryFilters().FirstAsync(d => d.Id == d2.Id);
        deletedRaw.IsDeleted.Should().BeTrue();
        deletedRaw.DeletedAtUtc.Should().NotBeNull();
    }

    public void Dispose()
    {
        _db.Dispose();
        _connection.Dispose();
    }
}
