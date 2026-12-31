using System.Reflection;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Domain.Entities;
using PosSystem.Infrastructure.Persistence.Interceptors;

namespace PosSystem.Infrastructure.Persistence;

public class ApplicationDbContext : DbContext, IApplicationDbContext
{
    private readonly AuditableEntitySaveChangesInterceptor _auditableInterceptor;
    private readonly ICurrentUserService? _currentUserService;

    /// <summary>
    /// Evaluated per-query by EF Core global query filters for multi-tenant isolation.
    /// Null when running in single-store legacy mode or unauthenticated system tasks.
    /// </summary>
    public Guid? CurrentTenantId => _currentUserService?.TenantId;

    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options,
        AuditableEntitySaveChangesInterceptor auditableInterceptor,
        ICurrentUserService? currentUserService = null)
        : base(options)
    {
        _auditableInterceptor = auditableInterceptor;
        _currentUserService = currentUserService;
    }

    public DbSet<AppUser> AppUsers => Set<AppUser>();
    public DbSet<UserSectionPermission> UserSectionPermissions => Set<UserSectionPermission>();
    public DbSet<SystemAuthSetting> SystemAuthSettings => Set<SystemAuthSetting>();
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<BarcodeReservation> BarcodeReservations => Set<BarcodeReservation>();
    public DbSet<Barcode> Barcodes => Set<Barcode>();
    public DbSet<BarcodeHistory> BarcodeHistories => Set<BarcodeHistory>();
    public DbSet<PurchaseInvoice> PurchaseInvoices => Set<PurchaseInvoice>();
    public DbSet<PurchaseInvoiceItem> PurchaseInvoiceItems => Set<PurchaseInvoiceItem>();
    public DbSet<InventoryItem> InventoryItems => Set<InventoryItem>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<CustomerBalanceAdjustment> CustomerBalanceAdjustments => Set<CustomerBalanceAdjustment>();
    public DbSet<SalesInvoice> SalesInvoices => Set<SalesInvoice>();
    public DbSet<SalesInvoiceItem> SalesInvoiceItems => Set<SalesInvoiceItem>();
    public DbSet<SalePayment> SalePayments => Set<SalePayment>();
    public DbSet<Return> Returns => Set<Return>();
    public DbSet<ReturnItem> ReturnItems => Set<ReturnItem>();

    public Task<Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        return Database.BeginTransactionAsync(cancellationToken);
    }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        optionsBuilder.AddInterceptors(_auditableInterceptor);
        base.OnConfiguring(optionsBuilder);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        if (Database.IsSqlServer())
        {
            modelBuilder.HasSequence<long>("BarcodeSequence")
                .StartsAt(100001)
                .IncrementsBy(1);

            modelBuilder.HasSequence<long>("SalesInvoiceSequence")
                .StartsAt(1)
                .IncrementsBy(1);

            modelBuilder.HasSequence<long>("ReturnInvoiceSequence")
                .StartsAt(1)
                .IncrementsBy(1);
        }

        modelBuilder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());

        // Override soft-delete query filters to combine soft-delete + tenant isolation on all auditable roots.
        modelBuilder.Entity<AppUser>().HasQueryFilter(e => !e.IsDeleted && (CurrentTenantId == null || e.TenantId == CurrentTenantId));
        modelBuilder.Entity<Category>().HasQueryFilter(e => !e.IsDeleted && (CurrentTenantId == null || e.TenantId == CurrentTenantId));
        modelBuilder.Entity<Customer>().HasQueryFilter(e => !e.IsDeleted && (CurrentTenantId == null || e.TenantId == CurrentTenantId));
        modelBuilder.Entity<Product>().HasQueryFilter(e => !e.IsDeleted && (CurrentTenantId == null || e.TenantId == CurrentTenantId));
        modelBuilder.Entity<PurchaseInvoice>().HasQueryFilter(e => !e.IsDeleted && (CurrentTenantId == null || e.TenantId == CurrentTenantId));
        modelBuilder.Entity<Return>().HasQueryFilter(e => !e.IsDeleted && (CurrentTenantId == null || e.TenantId == CurrentTenantId));
        modelBuilder.Entity<SalesInvoice>().HasQueryFilter(e => !e.IsDeleted && (CurrentTenantId == null || e.TenantId == CurrentTenantId));
        modelBuilder.Entity<Supplier>().HasQueryFilter(e => !e.IsDeleted && (CurrentTenantId == null || e.TenantId == CurrentTenantId));
        modelBuilder.Entity<SystemAuthSetting>().HasQueryFilter(e => !e.IsDeleted && (CurrentTenantId == null || e.TenantId == CurrentTenantId));

        // Keep child line-item filters aligned with parent soft-delete + tenant isolation.
        modelBuilder.Entity<PurchaseInvoiceItem>().HasQueryFilter(i => !i.PurchaseInvoice!.IsDeleted && (CurrentTenantId == null || i.PurchaseInvoice.TenantId == CurrentTenantId));
        modelBuilder.Entity<ReturnItem>().HasQueryFilter(i => !i.Return!.IsDeleted && (CurrentTenantId == null || i.Return.TenantId == CurrentTenantId));
        modelBuilder.Entity<SalePayment>().HasQueryFilter(p => !p.SalesInvoice!.IsDeleted && (CurrentTenantId == null || p.SalesInvoice.TenantId == CurrentTenantId));
        modelBuilder.Entity<SalesInvoiceItem>().HasQueryFilter(i => !i.SalesInvoice!.IsDeleted && (CurrentTenantId == null || i.SalesInvoice.TenantId == CurrentTenantId));

        base.OnModelCreating(modelBuilder);
    }
}
