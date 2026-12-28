using TicketManagement.API.Models;

namespace TicketManagement.API.Services;

public interface ITokenService
{
    (string Token, DateTime ExpiresAt) GenerateToken(User user);
}
