using CashierPlatform.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace CashierPlatform.Core.Persistence;

/// <summary>
/// Provider-agnostic DbContext for the Cashier platform (supports SQL Server for Cloud and SQLite for OfflineClient).
/// Avoids SQL Server-only features such as sequences so migrations and runtime work identically across providers.
/// </summary>
public class PlatformDbContext : DbContext
{
    public PlatformDbContext(DbContextOptions<PlatformDbContext> options) : base(options)
    {
    }

    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<Branch> Branches => Set<Branch>();
    public DbSet<PlatformUser> PlatformUsers => Set<PlatformUser>();
    public DbSet<TenantModule> TenantModules => Set<TenantModule>();
    public DbSet<SyncDevice> SyncDevices => Set<SyncDevice>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Tenant>(entity =>
        {
            entity.ToTable("PlatformTenants");
            entity.HasKey(t => t.Id);
            entity.Property(t => t.StoreName).IsRequired().HasMaxLength(150);
            entity.Property(t => t.Slug).IsRequired().HasMaxLength(120);
            entity.HasIndex(t => t.Slug).IsUnique();
            entity.Property(t => t.BusinessType).IsRequired().HasMaxLength(60);
            entity.Property(t => t.StorePhone).HasMaxLength(30);
            entity.Property(t => t.Address).HasMaxLength(300);
            entity.Property(t => t.Currency).IsRequired().HasMaxLength(10);
            entity.Property(t => t.TimeZoneId).IsRequired().HasMaxLength(80);
            entity.Property(t => t.LogoUrl).HasMaxLength(500);
            entity.Property(t => t.ReceiptFooter).HasMaxLength(300);
            entity.Property(t => t.PlanCode).IsRequired().HasMaxLength(40);
            entity.HasQueryFilter(t => !t.IsDeleted);
        });

        modelBuilder.Entity<Branch>(entity =>
        {
            entity.ToTable("PlatformBranches");
            entity.HasKey(b => b.Id);
            entity.Property(b => b.Name).IsRequired().HasMaxLength(120);
            entity.Property(b => b.Code).IsRequired().HasMaxLength(20);
            entity.Property(b => b.Phone).HasMaxLength(30);
            entity.Property(b => b.Address).HasMaxLength(300);
            entity.HasIndex(b => new { b.TenantId, b.Code }).IsUnique();
            entity.HasOne(b => b.Tenant)
                .WithMany(t => t.Branches)
                .HasForeignKey(b => b.TenantId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasQueryFilter(b => !b.IsDeleted);
        });

        modelBuilder.Entity<PlatformUser>(entity =>
        {
            entity.ToTable("PlatformUsers");
            entity.HasKey(u => u.Id);
            entity.Property(u => u.FullName).IsRequired().HasMaxLength(150);
            entity.Property(u => u.PhoneNumber).IsRequired().HasMaxLength(30);
            entity.HasIndex(u => u.PhoneNumber).IsUnique();
            entity.Property(u => u.Email).HasMaxLength(180);
            entity.Property(u => u.PasswordHash).IsRequired().HasMaxLength(300);
            entity.Property(u => u.Role).IsRequired().HasMaxLength(40);
            entity.HasOne(u => u.Tenant)
                .WithMany(t => t.Users)
                .HasForeignKey(u => u.TenantId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(u => u.DefaultBranch)
                .WithMany()
                .HasForeignKey(u => u.DefaultBranchId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasQueryFilter(u => !u.IsDeleted);
        });

        modelBuilder.Entity<TenantModule>(entity =>
        {
            entity.ToTable("PlatformTenantModules");
            entity.HasKey(m => m.Id);
            entity.Property(m => m.ModuleKey).IsRequired().HasMaxLength(60);
            entity.HasIndex(m => new { m.TenantId, m.ModuleKey }).IsUnique();
            entity.HasOne(m => m.Tenant)
                .WithMany(t => t.Modules)
                .HasForeignKey(m => m.TenantId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasQueryFilter(m => !m.IsDeleted);
        });

        modelBuilder.Entity<SyncDevice>(entity =>
        {
            entity.ToTable("PlatformSyncDevices");
            entity.HasKey(d => d.Id);
            entity.Property(d => d.DeviceCode).IsRequired().HasMaxLength(20);
            entity.Property(d => d.DeviceName).IsRequired().HasMaxLength(120);
            entity.Property(d => d.Platform).IsRequired().HasMaxLength(40);
            entity.HasIndex(d => new { d.TenantId, d.DeviceCode }).IsUnique();
            entity.HasOne(d => d.Tenant)
                .WithMany(t => t.SyncDevices)
                .HasForeignKey(d => d.TenantId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(d => d.Branch)
                .WithMany()
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasQueryFilter(d => !d.IsDeleted);
        });
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;

        foreach (var entry in ChangeTracker.Entries<BasePlatformEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                if (entry.Entity.Id == Guid.Empty)
                {
                    entry.Entity.Id = Guid.NewGuid();
                }

                entry.Entity.CreatedAtUtc = now;
                entry.Entity.SyncVersion = Math.Max(1, entry.Entity.SyncVersion);
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.LastModifiedAtUtc = now;
                entry.Entity.SyncVersion += 1;
            }
            else if (entry.State == EntityState.Deleted)
            {
                // Soft-delete preserves records so offline devices can pull deletions during sync.
                entry.State = EntityState.Modified;
                entry.Entity.IsDeleted = true;
                entry.Entity.DeletedAtUtc = now;
                entry.Entity.LastModifiedAtUtc = now;
                entry.Entity.SyncVersion += 1;
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}
