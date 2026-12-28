using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TicketManagement.API.DTOs;
using TicketManagement.API.Extensions;
using TicketManagement.API.Services;

namespace TicketManagement.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TicketsController : ControllerBase
{
    private readonly ITicketService _ticketService;

    public TicketsController(ITicketService ticketService)
    {
        _ticketService = ticketService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<TicketListItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTickets([FromQuery] TicketQueryParams query)
    {
        var result = await _ticketService.GetTicketsAsync(query, User.GetUserId(), User.GetUserRole());
        return Ok(result);
    }

    [HttpGet("export")]
    [Produces("text/csv")]
    public async Task<IActionResult> ExportTickets([FromQuery] TicketQueryParams query)
    {
        var csvBytes = await _ticketService.ExportTicketsCsvAsync(query, User.GetUserId(), User.GetUserRole());
        var fileName = $"tickets-export-{DateTime.UtcNow:yyyyMMdd-HHmm}.csv";
        return File(csvBytes, "text/csv; charset=utf-8", fileName);
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTicketById(int id)
    {
        var ticket = await _ticketService.GetTicketByIdAsync(id, User.GetUserId(), User.GetUserRole());
        if (ticket == null)
        {
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = $"Ticket #{id} was not found."
            });
        }
        return Ok(ticket);
    }

    [HttpPost]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateTicket([FromBody] CreateTicketRequest request)
    {
        var created = await _ticketService.CreateTicketAsync(request, User.GetUserId(), User.GetUserRole());
        return CreatedAtAction(nameof(GetTicketById), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateTicket(int id, [FromBody] UpdateTicketRequest request)
    {
        var updated = await _ticketService.UpdateTicketAsync(id, request, User.GetUserId(), User.GetUserRole());
        if (updated == null)
        {
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = $"Ticket #{id} was not found."
            });
        }
        return Ok(updated);
    }

    [HttpPatch("{id:int}/assign")]
    [Authorize(Roles = "Admin,Agent")]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AssignTicket(int id, [FromBody] AssignTicketRequest request)
    {
        var updated = await _ticketService.AssignTicketAsync(id, request.AssignedToId, User.GetUserId());
        if (updated == null)
        {
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = $"Ticket #{id} was not found."
            });
        }
        return Ok(updated);
    }

    [HttpPatch("{id:int}/status")]
    [Authorize(Roles = "Admin,Agent")]
    [ProducesResponseType(typeof(TicketDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateTicketStatusRequest request)
    {
        var updated = await _ticketService.UpdateStatusAsync(id, request, User.GetUserId());
        if (updated == null)
        {
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = $"Ticket #{id} was not found."
            });
        }
        return Ok(updated);
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteTicket(int id)
    {
        var deleted = await _ticketService.DeleteTicketAsync(id, User.GetUserId(), User.GetUserRole());
        if (!deleted)
        {
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = $"Ticket #{id} was not found."
            });
        }
        return NoContent();
    }

    [HttpPost("{id:int}/comments")]
    [ProducesResponseType(typeof(TicketCommentDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddComment(int id, [FromBody] CreateCommentRequest request)
    {
        var comment = await _ticketService.AddCommentAsync(id, request, User.GetUserId(), User.GetUserRole());
        if (comment == null)
        {
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = $"Ticket #{id} was not found."
            });
        }
        return StatusCode(StatusCodes.Status201Created, comment);
    }
}
