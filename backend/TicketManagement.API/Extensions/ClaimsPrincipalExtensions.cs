using System.Security.Claims;
using TicketManagement.API.Models;

namespace TicketManagement.API.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static int GetUserId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(value) || !int.TryParse(value, out var userId))
        {
            throw new UnauthorizedAccessException("Invalid or missing user identifier claim.");
        }
        return userId;
    }

    public static UserRole GetUserRole(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirstValue(ClaimTypes.Role);
        if (string.IsNullOrEmpty(value) || !Enum.TryParse<UserRole>(value, true, out var role))
        {
            return UserRole.User;
        }
        return role;
    }
}
