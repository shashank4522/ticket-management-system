using System.ComponentModel.DataAnnotations;
using TicketManagement.API.Models;

namespace TicketManagement.API.DTOs;

public class TicketListItemDto
{
    public int Id { get; set; }
    public string TicketNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public TicketStatus Status { get; set; }
    public TicketPriority Priority { get; set; }
    public TicketCategory Category { get; set; }
    public UserSummaryDto CreatedBy { get; set; } = null!;
    public UserSummaryDto? AssignedTo { get; set; }
    public DateTime? DueDate { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int CommentCount { get; set; }
}

public class TicketDetailDto
{
    public int Id { get; set; }
    public string TicketNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public TicketStatus Status { get; set; }
    public TicketPriority Priority { get; set; }
    public TicketCategory Category { get; set; }
    public UserSummaryDto CreatedBy { get; set; } = null!;
    public UserSummaryDto? AssignedTo { get; set; }
    public string? ResolutionNotes { get; set; }
    public DateTime? DueDate { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public DateTime? ClosedAt { get; set; }
    public IReadOnlyList<TicketCommentDto> Comments { get; set; } = Array.Empty<TicketCommentDto>();
    public IReadOnlyList<TicketHistoryDto> History { get; set; } = Array.Empty<TicketHistoryDto>();
}

public class TicketCommentDto
{
    public int Id { get; set; }
    public string Content { get; set; } = string.Empty;
    public bool IsInternal { get; set; }
    public UserSummaryDto Author { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
}

public class TicketHistoryDto
{
    public int Id { get; set; }
    public string FieldName { get; set; } = string.Empty;
    public string? OldValue { get; set; }
    public string? NewValue { get; set; }
    public UserSummaryDto ChangedBy { get; set; } = null!;
    public DateTime ChangedAt { get; set; }
}

public class CreateTicketRequest
{
    [Required, MinLength(5), MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required, MinLength(10), MaxLength(5000)]
    public string Description { get; set; } = string.Empty;

    public TicketPriority Priority { get; set; } = TicketPriority.Medium;

    public TicketCategory Category { get; set; } = TicketCategory.Technical;

    public DateTime? DueDate { get; set; }

    public int? AssignedToId { get; set; }
}

public class UpdateTicketRequest
{
    [Required, MinLength(5), MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required, MinLength(10), MaxLength(5000)]
    public string Description { get; set; } = string.Empty;

    public TicketStatus? Status { get; set; }

    public TicketPriority? Priority { get; set; }

    public TicketCategory? Category { get; set; }

    public DateTime? DueDate { get; set; }

    public int? AssignedToId { get; set; }

    public bool UpdateAssignee { get; set; }

    [MaxLength(2000)]
    public string? ResolutionNotes { get; set; }
}

public class AssignTicketRequest
{
    public int? AssignedToId { get; set; }
}

public class UpdateTicketStatusRequest
{
    [Required]
    public TicketStatus Status { get; set; }

    [MaxLength(2000)]
    public string? ResolutionNotes { get; set; }
}

public class CreateCommentRequest
{
    [Required, MinLength(1), MaxLength(2000)]
    public string Content { get; set; } = string.Empty;

    public bool IsInternal { get; set; }
}

public class TicketQueryParams
{
    public string? Search { get; set; }
    public TicketStatus? Status { get; set; }
    public TicketPriority? Priority { get; set; }
    public TicketCategory? Category { get; set; }
    public int? AssignedToId { get; set; }
    public bool UnassignedOnly { get; set; }
    public bool MineOnly { get; set; }
    public string SortBy { get; set; } = "createdAt";
    public string SortDirection { get; set; } = "desc";
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
