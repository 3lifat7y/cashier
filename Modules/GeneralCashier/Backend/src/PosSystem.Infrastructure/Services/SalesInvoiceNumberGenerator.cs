using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Configuration;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Pos.Queries.GetSimpleReceipt;
using PosSystem.Infrastructure.Persistence;

namespace PosSystem.Infrastructure.Services;

/// <summary>
/// Generates formatted, sequence-based sales invoice numbers (e.g. INV-20261105-0001,
/// or device-prefixed INV-D01-20261105-0001 when running offline sync clients).
/// Backed by SQL Server sequence in production, with safe fallback for SQLite/InMemory.
/// </summary>
public class SalesInvoiceNumberGenerator : ISalesInvoiceNumberGenerator
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration? _configuration;
    private readonly IHttpContextAccessor? _httpContextAccessor;
    private static readonly object _lock = new();

    public SalesInvoiceNumberGenerator(
        ApplicationDbContext context,
        IConfiguration? configuration = null,
        IHttpContextAccessor? httpContextAccessor = null)
    {
        _context = context;
        _configuration = configuration;
        _httpContextAccessor = httpContextAccessor;
    }

    public async Task<string> GenerateInvoiceNumberAsync(CancellationToken cancellationToken = default)
    {
        var cairoZone = GetSimpleReceiptQueryHandler.GetCairoTimeZone();
        var cairoNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, cairoZone);
        var datePrefix = cairoNow.ToString("yyyyMMdd");
        var deviceCode = ResolveDeviceCode();
        var prefix = string.IsNullOrWhiteSpace(deviceCode)
            ? $"INV-{datePrefix}-"
            : $"INV-{deviceCode}-{datePrefix}-";

        long seqValue;

        if (_context.Database.IsSqlServer())
        {
            var connection = _context.Database.GetDbConnection();
            if (connection.State != System.Data.ConnectionState.Open)
            {
                await connection.OpenAsync(cancellationToken);
            }

            using var cmd = connection.CreateCommand();
            var currentTx = _context.Database.CurrentTransaction?.GetDbTransaction();
            if (currentTx != null)
            {
                cmd.Transaction = currentTx;
            }
            cmd.CommandText = "SELECT NEXT VALUE FOR SalesInvoiceSequence";
            var result = await cmd.ExecuteScalarAsync(cancellationToken);
            seqValue = Convert.ToInt64(result);
        }
        else
        {
            // SQLite / InMemory fallback with device-code prefix for collision-free offline invoicing
            lock (_lock)
            {
                var existingInvoices = _context.SalesInvoices
                    .IgnoreQueryFilters()
                    .Where(i => i.InvoiceNumber.StartsWith(prefix))
                    .Select(i => i.InvoiceNumber)
                    .ToList();

                long maxSeq = 0;
                foreach (var invNum in existingInvoices)
                {
                    var lastSegment = invNum.Split('-').LastOrDefault();
                    if (long.TryParse(lastSegment, out var parsed) && parsed > maxSeq)
                    {
                        maxSeq = parsed;
                    }
                }

                seqValue = maxSeq + 1;
            }
        }

        return $"{prefix}{seqValue:D4}";
    }

    private string? ResolveDeviceCode()
    {
        var headerCode = _httpContextAccessor?.HttpContext?.Request.Headers["X-Device-Code"].FirstOrDefault();
        var raw = !string.IsNullOrWhiteSpace(headerCode)
            ? headerCode
            : _configuration?["Sync:DeviceCode"];

        if (string.IsNullOrWhiteSpace(raw))
        {
            return null;
        }

        var cleaned = new string(raw.Trim().ToUpperInvariant().Where(char.IsLetterOrDigit).ToArray());
        return string.IsNullOrWhiteSpace(cleaned) ? null : cleaned;
    }
}
