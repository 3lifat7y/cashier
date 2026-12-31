using System.IO.Compression;
using CashierPlatform.Api.Middleware;
using CashierPlatform.Api.Modules;
using CashierPlatform.Core;
using CashierPlatform.Core.Persistence;
using CashierPlatform.Core.Services;
using CashierPlatform.Core.Sync;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;
using PosSystem.Application;
using PosSystem.Infrastructure;
using PosSystem.Infrastructure.Persistence;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((context, services, configuration) => configuration
    .ReadFrom.Configuration(context.Configuration)
    .ReadFrom.Services(services)
    .Enrich.FromLogContext());

// 1. Platform Core (Single unified JWT scheme, Tenants, Branches, Users, SyncDevices)
builder.Services.AddPlatformCore(builder.Configuration, builder.Environment);

// 2. GeneralCashier Vertical Module mounted inside Platform.Api (reuses Platform's JWT scheme)
builder.Services.AddApplicationServices();
builder.Services.AddInfrastructureServices(builder.Configuration, builder.Environment, registerAuthentication: false);
builder.Services.AddScoped<ITenantModuleProvisioner, GeneralCashierTenantProvisioner>();
builder.Services.AddScoped<ISyncEngine, GeneralCashierSyncService>();

builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
});
builder.Services.Configure<BrotliCompressionProviderOptions>(o => o.Level = CompressionLevel.Fastest);
builder.Services.Configure<GzipCompressionProviderOptions>(o => o.Level = CompressionLevel.Fastest);

builder.Services.AddRouting(options => options.LowercaseUrls = true);
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Cashier Platform API",
        Version = "v1",
        Description = "Modular multi-industry platform API (cashier) hosting GeneralCashier module in a single deployable server."
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter JWT Bearer token format: Bearer {your token}"
    });

    options.AddSecurityRequirement(_ => new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecuritySchemeReference("Bearer"),
            new List<string>()
        }
    });
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("PlatformCors", policy =>
    {
        var configuredOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
        var origins = (configuredOrigins is { Length: > 0 })
            ? configuredOrigins
            : ["http://localhost:4200", "https://localhost:4200", "http://localhost:4300"];

        policy.WithOrigins(origins.Select(o => o.TrimEnd('/')).Distinct().ToArray())
            .AllowAnyMethod()
            .AllowAnyHeader()
            .WithExposedHeaders("Content-Disposition")
            .AllowCredentials();
    });
});

var app = builder.Build();

app.UseResponseCompression();
app.UseSerilogRequestLogging();
app.UseMiddleware<PlatformExceptionMiddleware>();

var enableSwagger = builder.Configuration.GetValue<bool?>("Swagger:Enabled")
    ?? (app.Environment.IsDevelopment() || app.Environment.IsEnvironment("Testing"));

if (enableSwagger)
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Cashier Platform API v1");
        c.RoutePrefix = "swagger";
    });
}

var isOfflineClient = string.Equals(
    builder.Configuration["Platform:RunMode"],
    "OfflineClient",
    StringComparison.OrdinalIgnoreCase);

app.UseCors("PlatformCors");

if (!app.Environment.IsDevelopment() && !isOfflineClient)
{
    app.UseHttpsRedirection();
}

// Serve bundled Angular SPA when running as a packaged single-origin server or offline desktop app
var wwwrootPath = Path.Combine(app.Environment.ContentRootPath, "wwwroot");
var hasBundledSpa = Directory.Exists(wwwrootPath) && File.Exists(Path.Combine(wwwrootPath, "index.html"));
if (hasBundledSpa)
{
    app.UseDefaultFiles();
    app.UseStaticFiles();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/platform/info", () => Results.Ok(new
{
    name = builder.Configuration["Platform:Name"] ?? "cashier",
    status = "Online",
    runMode = builder.Configuration["Platform:RunMode"] ?? "Cloud",
    modules = new[] { "GeneralCashier" },
    timestampUtc = DateTime.UtcNow,
    documentation = "/swagger",
    health = "/api/platform/health",
    services = "/api/platform/services"
}));

if (!hasBundledSpa)
{
    app.MapGet("/", () => Results.Ok(new
    {
        name = builder.Configuration["Platform:Name"] ?? "cashier",
        status = "Online",
        runMode = builder.Configuration["Platform:RunMode"] ?? "Cloud",
        modules = new[] { "GeneralCashier" },
        timestampUtc = DateTime.UtcNow,
        documentation = "/swagger",
        health = "/api/platform/health",
        services = "/api/platform/services"
    }));
}

app.MapControllers();

if (hasBundledSpa)
{
    app.MapFallbackToFile("index.html");
}

using (var scope = app.Services.CreateScope())
{
    var platformInitializer = scope.ServiceProvider.GetRequiredService<PlatformDbInitializer>();
    await platformInitializer.InitializeAsync();

    var posDb = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    try
    {
        if (posDb.Database.IsSqlite() || posDb.Database.IsInMemory())
        {
            await posDb.Database.EnsureCreatedAsync();
        }
        else
        {
            await posDb.Database.MigrateAsync();
        }
    }
    catch (Exception ex)
    {
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
        logger.LogWarning(ex, "Could not initialize GeneralCashier database on startup.");
    }
}

app.Run();

public partial class Program { }
