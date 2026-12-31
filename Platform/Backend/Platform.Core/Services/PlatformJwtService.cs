using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using CashierPlatform.Core.Entities;
using CashierPlatform.Core.Options;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace CashierPlatform.Core.Services;

public interface IPlatformJwtService
{
    (string Token, DateTime ExpiresAtUtc) GenerateToken(
        PlatformUser user,
        Tenant tenant,
        Branch? branch,
        IReadOnlyList<string> enabledModules,
        IEnumerable<Claim>? extraClaims = null);
}

public class PlatformJwtService : IPlatformJwtService
{
    private readonly JwtOptions _options;

    public PlatformJwtService(IOptions<JwtOptions> options)
    {
        _options = options.Value;
    }

    public (string Token, DateTime ExpiresAtUtc) GenerateToken(
        PlatformUser user,
        Tenant tenant,
        Branch? branch,
        IReadOnlyList<string> enabledModules,
        IEnumerable<Claim>? extraClaims = null)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.SecretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiresAtUtc = DateTime.UtcNow.AddHours(_options.ExpiryHours > 0 ? _options.ExpiryHours : 12);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.MobilePhone, user.PhoneNumber),
            new(ClaimTypes.Role, user.Role),
            new("tenant_id", tenant.Id.ToString()),
            new("tenant_slug", tenant.Slug),
            new("store_name", tenant.StoreName),
            new("business_type", tenant.BusinessType),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        if (branch is not null)
        {
            claims.Add(new Claim("branch_id", branch.Id.ToString()));
            claims.Add(new Claim("branch_code", branch.Code));
        }

        foreach (var module in enabledModules)
        {
            claims.Add(new Claim("module", module));
        }

        if (extraClaims is not null)
        {
            claims.AddRange(extraClaims);
        }

        var descriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Expires = expiresAtUtc,
            Issuer = _options.Issuer,
            Audience = _options.Audience,
            SigningCredentials = credentials
        };

        var handler = new JwtSecurityTokenHandler();
        var token = handler.CreateToken(descriptor);
        return (handler.WriteToken(token), expiresAtUtc);
    }
}
