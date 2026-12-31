using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Inventory.DTOs;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Application.Features.Inventory.Commands.AdjustStockQuantity;

/// <summary>
/// Adjusts physical stock quantity directly without modifying product purchase prices
/// or creating/updating any financial or purchase invoice records.
/// </summary>
public record AdjustStockQuantityCommand(
    int ProductId,
    int QuantityChange,
    string? Reason = null) : IRequest<ProductStockDto>;

public class AdjustStockQuantityCommandValidator : AbstractValidator<AdjustStockQuantityCommand>
{
    public AdjustStockQuantityCommandValidator()
    {
        RuleFor(x => x.ProductId)
            .GreaterThan(0).WithMessage("Valid product ID is required.");

        RuleFor(x => x.QuantityChange)
            .NotEqual(0).WithMessage("يجب إدخال كمية تعديل غير صفرية.");

        RuleFor(x => x.Reason)
            .MaximumLength(250).WithMessage("سبب التعديل لا يجب أن يتجاوز 250 حرفاً.")
            .When(x => x.Reason != null);
    }
}

public class AdjustStockQuantityCommandHandler : IRequestHandler<AdjustStockQuantityCommand, ProductStockDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserService _currentUserService;
    private readonly ILogger<AdjustStockQuantityCommandHandler> _logger;

    public AdjustStockQuantityCommandHandler(
        IApplicationDbContext context,
        ICurrentUserService currentUserService,
        ILogger<AdjustStockQuantityCommandHandler> logger)
    {
        _context = context;
        _currentUserService = currentUserService;
        _logger = logger;
    }

    public async Task<ProductStockDto> Handle(AdjustStockQuantityCommand request, CancellationToken cancellationToken)
    {
        var product = await _context.Products
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken);

        if (product == null)
        {
            throw new EntityNotFoundException(nameof(Product), request.ProductId);
        }

        var inventoryItem = await _context.InventoryItems
            .FirstOrDefaultAsync(i => i.ProductId == request.ProductId, cancellationToken);

        if (inventoryItem == null)
        {
            throw new EntityNotFoundException(nameof(InventoryItem), request.ProductId);
        }

        var previousQuantity = inventoryItem.AvailableQuantity;
        var now = DateTime.UtcNow;

        if (request.QuantityChange > 0)
        {
            inventoryItem.Increment(request.QuantityChange, now);
        }
        else
        {
            inventoryItem.Decrement(-request.QuantityChange, now);
        }

        await _context.SaveChangesAsync(cancellationToken);

        var trimmedReason = string.IsNullOrWhiteSpace(request.Reason) ? null : request.Reason.Trim();
        _logger.LogInformation(
            "Manual stock quantity adjustment (no financial impact): ProductId={ProductId}, ProductName={ProductName}, PreviousQty={PreviousQty}, Delta={Delta}, NewQty={NewQty}, UserId={UserId}, Reason={Reason}",
            product.Id,
            product.Name,
            previousQuantity,
            request.QuantityChange,
            inventoryItem.AvailableQuantity,
            _currentUserService.UserId,
            trimmedReason ?? "N/A");

        return new ProductStockDto(
            product.Id,
            product.Name,
            inventoryItem.AvailableQuantity,
            inventoryItem.LastUpdatedUtc,
            product.UnitsPerCarton);
    }
}
