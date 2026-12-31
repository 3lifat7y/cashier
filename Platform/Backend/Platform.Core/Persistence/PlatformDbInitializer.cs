using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace CashierPlatform.Core.Persistence;

public class PlatformDbInitializer
{
    private readonly PlatformDbContext _db;
    private readonly ILogger<PlatformDbInitializer> _logger;

    public PlatformDbInitializer(PlatformDbContext db, ILogger<PlatformDbInitializer> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task InitializeAsync(CancellationToken cancellationToken = default)
    {
        if (_db.Database.IsSqlite() || _db.Database.IsInMemory())
        {
            await _db.Database.EnsureCreatedAsync(cancellationToken);
            _logger.LogInformation("Cashier Platform database initialized via EnsureCreated ({Provider}).", _db.Database.ProviderName);
            return;
        }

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
}
