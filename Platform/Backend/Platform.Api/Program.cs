using System.IO.Compression;
using CashierPlatform.Api.Middleware;
using CashierPlatform.Core;
using CashierPlatform.Core.Persistence;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.OpenApi;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((context, services, configuration) => configuration
    .ReadFrom.Configuration(context.Configuration)
    .ReadFrom.Services(services)
    .Enrich.FromLogContext());

builder.Services.AddPlatformCore(builder.Configuration, builder.Environment);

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
        Description = "Modular multi-industry platform API (cashier) supporting Cloud and Offline SQLite modes."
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
            .AllowCredentials();
    });
});

var app = builder.Build();

app.UseMiddleware<PlatformExceptionMiddleware>();
app.UseResponseCompression();
app.UseSerilogRequestLogging();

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

app.UseCors("PlatformCors");

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/", () => Results.Ok(new
{
    name = builder.Configuration["Platform:Name"] ?? "cashier",
    status = "Online",
    runMode = builder.Configuration["Platform:RunMode"] ?? "Cloud",
    timestampUtc = DateTime.UtcNow,
    documentation = "/swagger",
    health = "/api/platform/health",
    services = "/api/platform/services"
}));

app.MapControllers();

using (var scope = app.Services.CreateScope())
{
    var initializer = scope.ServiceProvider.GetRequiredService<PlatformDbInitializer>();
    await initializer.InitializeAsync();
}

app.Run();

public partial class Program { }
