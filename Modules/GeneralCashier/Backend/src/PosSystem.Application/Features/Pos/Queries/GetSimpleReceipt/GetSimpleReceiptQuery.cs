using System.Globalization;
using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Pos.DTOs;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Application.Features.Pos.Queries.GetSimpleReceipt;

public record GetSimpleReceiptQuery(int InvoiceId) : IRequest<SimpleSalesReceiptDto>;

public class GetSimpleReceiptQueryHandler : IRequestHandler<GetSimpleReceiptQuery, SimpleSalesReceiptDto>
{
    private const string DefaultStoreName = "cashier";
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserService? _currentUserService;

    public GetSimpleReceiptQueryHandler(IApplicationDbContext context, ICurrentUserService? currentUserService = null)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<SimpleSalesReceiptDto> Handle(GetSimpleReceiptQuery request, CancellationToken cancellationToken)
    {
        var invoice = await _context.SalesInvoices
            .AsNoTracking()
            .Include(i => i.Items)
            .Include(i => i.Customer)
            .FirstOrDefaultAsync(i => i.Id == request.InvoiceId, cancellationToken);

        if (invoice == null)
        {
            throw new EntityNotFoundException(nameof(SalesInvoice), request.InvoiceId);
        }

        if (invoice.Status != SalesInvoiceStatus.Completed)
        {
            throw new BusinessRuleValidationException("RECEIPT_FOR_COMPLETED_ONLY", "Receipt can only be generated for completed sales invoices.");
        }

        // Convert UTC timestamp to Cairo local time (Africa/Cairo / Egypt Standard Time)
        var cairoZone = GetCairoTimeZone();
        var utcTimestamp = invoice.CompletedAtUtc ?? invoice.InvoiceDate;
        var cairoDateTime = TimeZoneInfo.ConvertTimeFromUtc(utcTimestamp, cairoZone);
        var dateTimeLocal = cairoDateTime.ToString("yyyy-MM-dd hh:mm tt", CultureInfo.InvariantCulture);

        // Map strictly the 9 approved items (Decision 07)
        var receiptItems = invoice.Items
            .Select(i => new ReceiptItemDto(
                i.UnitType == SalesInvoiceItem.UnitCarton
                    ? $"{i.ProductNameSnapshot} (كرتونة ×{i.UnitsPerPack})"
                    : i.ProductNameSnapshot,
                i.QuantitySold,
                i.SellingPricePerUnit))
            .ToList();

        var storeName = string.IsNullOrWhiteSpace(_currentUserService?.StoreName)
            ? DefaultStoreName
            : _currentUserService!.StoreName!;

        return new SimpleSalesReceiptDto(
            storeName,
            invoice.InvoiceNumber,
            dateTimeLocal,
            receiptItems,
            invoice.TotalAmount,
            invoice.PaidAmount,
            invoice.RemainingAmount,
            invoice.Customer?.Name);
    }

    public static TimeZoneInfo GetCairoTimeZone()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Egypt Standard Time");
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo");
        }
    }
}
