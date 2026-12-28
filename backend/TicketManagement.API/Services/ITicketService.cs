using TicketManagement.API.DTOs;
using TicketManagement.API.Models;

namespace TicketManagement.API.Services;

public interface ITicketService
{
    Task<PagedResult<TicketListItemDto>> GetTicketsAsync(TicketQueryParams query, int currentUserId, UserRole currentRole);
    Task<TicketDetailDto?> GetTicketByIdAsync(int id, int currentUserId, UserRole currentRole);
    Task<TicketDetailDto> CreateTicketAsync(CreateTicketRequest request, int currentUserId, UserRole currentRole);
    Task<TicketDetailDto?> UpdateTicketAsync(int id, UpdateTicketRequest request, int currentUserId, UserRole currentRole);
    Task<TicketDetailDto?> AssignTicketAsync(int id, int? assignedToId, int currentUserId);
    Task<TicketDetailDto?> UpdateStatusAsync(int id, UpdateTicketStatusRequest request, int currentUserId);
    Task<bool> DeleteTicketAsync(int id, int currentUserId, UserRole currentRole);
    Task<TicketCommentDto?> AddCommentAsync(int ticketId, CreateCommentRequest request, int currentUserId, UserRole currentRole);
    Task<DashboardSummaryDto> GetDashboardSummaryAsync(int currentUserId, UserRole currentRole);
    Task<byte[]> ExportTicketsCsvAsync(TicketQueryParams query, int currentUserId, UserRole currentRole);
}
