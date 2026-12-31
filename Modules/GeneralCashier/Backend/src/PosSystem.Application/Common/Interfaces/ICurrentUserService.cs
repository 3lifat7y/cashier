namespace PosSystem.Application.Common.Interfaces;

/// <summary>
/// Abstraction for accessing authenticated user context.
/// </summary>
public interface ICurrentUserService
{
    int? UserId { get; }
    string? Username { get; }
    string? Role { get; }
    bool IsAuthenticated { get; }
    Guid? TenantId => null;
    Guid? BranchId => null;
    string? StoreName => null;
    string? BusinessType => null;
}
