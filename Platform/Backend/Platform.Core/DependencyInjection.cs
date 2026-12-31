using System.Text;
using CashierPlatform.Core.Constants;
using CashierPlatform.Core.Options;
using CashierPlatform.Core.Persistence;
using CashierPlatform.Core.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;

namespace CashierPlatform.Core;

public static class DependencyInjection
{
    public static IServiceCollection AddPlatformCore(
        this IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment)
    {
        var platformOptions = configuration.GetSection(PlatformOptions.SectionName).Get<PlatformOptions>() ?? new PlatformOptions();
        var jwtOptions = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();

        var isOfflineMode = platformOptions.RunMode.Equals(RunModes.OfflineClient, StringComparison.OrdinalIgnoreCase);

        if (environment.IsProduction() && !isOfflineMode)
        {
            if (string.IsNullOrWhiteSpace(jwtOptions.SecretKey) ||
                jwtOptions.SecretKey.Contains("DefaultDevSecretKey", StringComparison.OrdinalIgnoreCase) ||
                jwtOptions.SecretKey.Length < 32)
            {
                throw new InvalidOperationException(
                    "Production JWT SecretKey is missing or weak. Configure 'Jwt__SecretKey' with at least 32 characters.");
            }
        }

        services.Configure<PlatformOptions>(configuration.GetSection(PlatformOptions.SectionName));
        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));

        services.AddHttpContextAccessor();
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddScoped<IPlatformJwtService, PlatformJwtService>();
        services.AddScoped<ICurrentTenantService, CurrentTenantService>();
        services.AddScoped<IPlatformAuthService, PlatformAuthService>();
        services.AddScoped<IPlatformAdminService, PlatformAdminService>();
        services.AddScoped<PlatformDbInitializer>();

        var provider = ResolveProvider(platformOptions, environment, isOfflineMode);
        var connectionString = configuration.GetConnectionString("PlatformConnection")
            ?? configuration.GetConnectionString("DefaultConnection");

        services.AddDbContext<PlatformDbContext>(options =>
        {
            if (provider.Equals("InMemory", StringComparison.OrdinalIgnoreCase))
            {
                options.UseInMemoryDatabase(configuration["Platform:InMemoryDbName"] ?? "CashierPlatformDb");
            }
            else if (provider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase))
            {
                if (string.IsNullOrWhiteSpace(connectionString))
                {
                    var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
                    var dataDir = Path.Combine(localAppData, "CashierPlatform", "data");
                    Directory.CreateDirectory(dataDir);
                    connectionString = $"Data Source={Path.Combine(dataDir, "cashier-platform.db")}";
                }

                options.UseSqlite(connectionString);
            }
            else
            {
                if (string.IsNullOrWhiteSpace(connectionString))
                {
                    throw new InvalidOperationException(
                        "SQL Server connection string 'ConnectionStrings:PlatformConnection' (or 'DefaultConnection') is required.");
                }

                options.UseSqlServer(connectionString);
            }
        });

        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        })
        .AddJwtBearer(options =>
        {
            options.RequireHttpsMetadata = false;
            options.SaveToken = true;
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = jwtOptions.Issuer,
                ValidAudience = jwtOptions.Audience,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.SecretKey)),
                ClockSkew = TimeSpan.Zero
            };
        });

        services.AddAuthorization();

        return services;
    }

    private static string ResolveProvider(PlatformOptions options, IHostEnvironment environment, bool isOfflineMode)
    {
        if (isOfflineMode)
        {
            // Offline desktop clients run on SQLite even when built in Production configuration.
            return "Sqlite";
        }

        if (!string.IsNullOrWhiteSpace(options.DatabaseProvider))
        {
            if (environment.IsProduction() && options.DatabaseProvider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase))
            {
                throw new InvalidOperationException(
                    "SQLite is only allowed in Cloud Development or OfflineClient RunMode.");
            }

            return options.DatabaseProvider;
        }

        return environment.IsProduction() ? "SqlServer" : "Sqlite";
    }
}
