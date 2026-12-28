using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TicketManagement.API.DTOs;
using TicketManagement.API.Extensions;
using TicketManagement.API.Services;

namespace TicketManagement.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly ITicketService _ticketService;

    public DashboardController(ITicketService ticketService)
    {
        _ticketService = ticketService;
    }

    [HttpGet("summary")]
    [ProducesResponseType(typeof(DashboardSummaryDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSummary()
    {
        var summary = await _ticketService.GetDashboardSummaryAsync(User.GetUserId(), User.GetUserRole());
        return Ok(summary);
    }
}
