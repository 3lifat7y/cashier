using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Inventory.Commands.AdjustStockQuantity;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;
using PosSystem.Infrastructure.Persistence;
using PosSystem.Infrastructure.Persistence.Interceptors;
using PosSystem.Infrastructure.Services;
using Xunit;

namespace PosSystem.UnitTests.Application;

public class AdjustStockQuantityCommandTests
{
    private static ApplicationDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase("AdjustStockTestDb_" + Guid.NewGuid())
            .Options;

        var currentUser = Substitute.For<ICurrentUserService>();
        currentUser.UserId.Returns(1);
        var interceptor = new AuditableEntitySaveChangesInterceptor(currentUser, new DateTimeProvider());

        return new ApplicationDbContext(options, interceptor);
    }

    [Fact]
    public async Task AdjustStockQuantity_Increase_UpdatesQuantityOnlyWithoutChangingPricesOrPurchases()
    {
        await using var context = CreateDbContext();
        var product = new Product("عطر زيادة مخزون", null, null, 120m, 250m, unitsPerCarton: 6, cartonSellingPrice: 1450m, cartonPurchasePrice: 700m);
        context.Products.Add(product);
        await context.SaveChangesAsync();

        context.InventoryItems.Add(new InventoryItem(product.Id, 10, DateTime.UtcNow.AddDays(-1)));
        await context.SaveChangesAsync();

        var currentUser = Substitute.For<ICurrentUserService>();
        currentUser.UserId.Returns(1);
        var handler = new AdjustStockQuantityCommandHandler(
            context,
            currentUser,
            NullLogger<AdjustStockQuantityCommandHandler>.Instance);

        var result = await handler.Handle(
            new AdjustStockQuantityCommand(product.Id, 6, "بضاعة زيادة مدفوعة ولم تُسجّل بالفاتورة"),
            CancellationToken.None);

        result.AvailableQuantity.Should().Be(16);
        result.UnitsPerCarton.Should().Be(6);

        var savedProduct = await context.Products.AsNoTracking().FirstAsync(p => p.Id == product.Id);
        savedProduct.DefaultPurchasePrice.Should().Be(120m);
        savedProduct.CartonPurchasePrice.Should().Be(700m);
        savedProduct.SellingPrice.Should().Be(250m);
        savedProduct.CartonSellingPrice.Should().Be(1450m);

        var purchaseCount = await context.PurchaseInvoices.CountAsync();
        purchaseCount.Should().Be(0);
    }

    [Fact]
    public async Task AdjustStockQuantity_IncreaseFromNegativeStock_WorksCorrectly()
    {
        await using var context = CreateDbContext();
        var product = new Product("عطر عجز", null, null, 50m, 100m);
        context.Products.Add(product);
        await context.SaveChangesAsync();

        context.InventoryItems.Add(new InventoryItem(product.Id, -2, DateTime.UtcNow));
        await context.SaveChangesAsync();

        var currentUser = Substitute.For<ICurrentUserService>();
        var handler = new AdjustStockQuantityCommandHandler(
            context,
            currentUser,
            NullLogger<AdjustStockQuantityCommandHandler>.Instance);

        var result = await handler.Handle(new AdjustStockQuantityCommand(product.Id, 5), CancellationToken.None);
        result.AvailableQuantity.Should().Be(3);
    }

    [Fact]
    public async Task AdjustStockQuantity_DecreaseBelowZero_ThrowsBusinessRuleException()
    {
        await using var context = CreateDbContext();
        var product = new Product("عطر محدود", null, null, 50m, 100m);
        context.Products.Add(product);
        await context.SaveChangesAsync();

        context.InventoryItems.Add(new InventoryItem(product.Id, 3, DateTime.UtcNow));
        await context.SaveChangesAsync();

        var currentUser = Substitute.For<ICurrentUserService>();
        var handler = new AdjustStockQuantityCommandHandler(
            context,
            currentUser,
            NullLogger<AdjustStockQuantityCommandHandler>.Instance);

        var act = () => handler.Handle(new AdjustStockQuantityCommand(product.Id, -4), CancellationToken.None);
        await act.Should().ThrowAsync<BusinessRuleValidationException>();
    }

    [Fact]
    public void AdjustStockQuantityValidator_ZeroChange_IsInvalid()
    {
        var validator = new AdjustStockQuantityCommandValidator();
        var res = validator.Validate(new AdjustStockQuantityCommand(1, 0));
        res.IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task AdjustStockQuantity_UnreceivedProduct_ThrowsEntityNotFound()
    {
        await using var context = CreateDbContext();
        var product = new Product("عطر غير مستلم", null, null, 50m, 100m);
        context.Products.Add(product);
        await context.SaveChangesAsync();

        var currentUser = Substitute.For<ICurrentUserService>();
        var handler = new AdjustStockQuantityCommandHandler(
            context,
            currentUser,
            NullLogger<AdjustStockQuantityCommandHandler>.Instance);

        var act = () => handler.Handle(new AdjustStockQuantityCommand(product.Id, 5), CancellationToken.None);
        await act.Should().ThrowAsync<EntityNotFoundException>();
    }
}
